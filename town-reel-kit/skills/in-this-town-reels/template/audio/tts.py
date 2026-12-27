"""Narration in the trend's voice (ElevenLabs "Adam" sped up 1.4x), made locally for free, plus the real chant clip.

python audio/tts.py <id...>
Each spoken line is read by Chatterbox at normal speed in the voice of assets/adam_ref.wav (public Adam samples),
checked word for word with wav2vec2 (re-read with a new seed until it comes out right), then played 1.4x faster
so the pitch rises with it, and word-aligned. "voice" in the story sets the defaults; a line may set its own
"exaggeration" / "cfg" / "temperature" to hit an emotional peak. A chant line drops in the real chant clip.
Takes are cached in out/<id>/takes. Writes out/<id>/voice.wav and src/data/<id>.json.
"""
import hashlib, json, os, re, subprocess, sys
import numpy as np, soundfile as sf, librosa, torch, torchaudio
from fractions import Fraction
from scipy.signal import resample_poly

os.environ["PATH"] = os.path.dirname(sys.executable) + os.pathsep + os.environ.get("PATH", "")  # a venv-local ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
REF = f"{ROOT}/assets/adam_ref.wav"
LEVEL = 0.1455  # the narrator's level in the reference reel (RMS of the voiced samples)
# the real chant clip: where each "huss" starts inside it, the pause the reel leaves before and after it,
# and its level relative to the narrator
CHANT = {"clip": "huss-huss-huss.mp3", "hits": [0.36, 0.58, 0.765, 1.33, 1.545, 1.735], "lead": 0.13, "tail": 0.22, "gain": 0.443}
# The approved voice: Adam at 1.4x, read with extra feeling. Raise "exaggeration" (up to about 0.95) on a peak line.
VOICE = {"speed": 1.4, "tempo": 1.0, "exaggeration": 0.8, "cfg": 0.3, "temperature": 0.7, "seed": 1}
torch.set_num_threads(4)
_models = {}


def models():
    if not _models:
        from chatterbox.tts import ChatterboxTTS
        _models["tts"] = ChatterboxTTS.from_pretrained(device="cpu")
        bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
        _models["asr"], _models["labels"] = bundle.get_model().eval(), bundle.get_labels()
        _models["ref"] = embed(librosa.load(REF, sr=16000)[0])
    return _models


def embed(w16):
    e = _models["tts"].ve.embeds_from_wavs([w16], sample_rate=16000).mean(0)
    return e / np.linalg.norm(e)


def letters(word):
    return re.sub(r"[^A-Z']", "", word.upper())


def log_probs(w16):
    with torch.inference_mode():
        em, _ = models()["asr"](torch.from_numpy(w16.astype(np.float32))[None])
    return torch.log_softmax(em, -1)


def cer(lp, want):
    """Character error rate of what the recogniser hears against what the line should say."""
    labels, got, last = models()["labels"], [], 0
    for i in lp[0].argmax(-1).tolist():
        if i != last and i != 0:
            got.append(labels[i])
        last = i
    a, b = "".join(got).replace("|", " ").strip(), " ".join(want)
    row = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, cb in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (ca != cb))
    return row[-1] / max(1, len(b))


def align(lp, want, seconds):
    """Forced alignment: (start, end) in seconds for every word of the line."""
    dictionary = {c: i for i, c in enumerate(models()["labels"])}
    ids = [dictionary[c] for c in "|".join(want)]
    path, scores = torchaudio.functional.forced_align(lp, torch.tensor([ids]), blank=0)
    spans = torchaudio.functional.merge_tokens(path[0], scores[0].exp())
    per = seconds / lp.shape[1]
    words, cur = [], []
    for s in spans:
        if s.token == dictionary["|"]:
            words.append(cur); cur = []
        else:
            cur.append(s)
    words.append(cur)
    return [(w[0].start * per, w[-1].end * per) for w in words]


def take(vid, text, want, v, seed):
    """One reading of a line at normal speed (cached). Returns the 24 kHz audio, its error rate and likeness to Adam."""
    ref = hashlib.sha1(open(REF, "rb").read()).hexdigest()[:8]
    key = hashlib.sha1(json.dumps([ref, text, v["exaggeration"], v["cfg"], v["temperature"], seed]).encode()).hexdigest()[:16]
    d = f"{ROOT}/out/{vid}/takes"
    os.makedirs(d, exist_ok=True)
    if os.path.exists(f"{d}/{key}.json"):
        return sf.read(f"{d}/{key}.wav", dtype="float32")[0], json.load(open(f"{d}/{key}.json"))
    m = models()
    torch.manual_seed(seed)
    wav = m["tts"].generate(text, exaggeration=v["exaggeration"], cfg_weight=v["cfg"], temperature=v["temperature"]).squeeze().numpy()
    w16 = librosa.resample(wav, orig_sr=m["tts"].sr, target_sr=16000)
    meta = {"cer": round(cer(log_probs(w16), want), 3), "like": round(float(embed(w16) @ m["ref"]), 3), "text": text, "seed": seed}
    sf.write(f"{d}/{key}.wav", wav, m["tts"].sr, subtype="FLOAT")
    json.dump(meta, open(f"{d}/{key}.json", "w"))
    return wav, meta


def best_take(vid, li, text, want, v, extra_seed=0):
    tries = []
    for attempt in range(5):
        wav, meta = take(vid, text, want, v, v["seed"] + extra_seed + li + 1000 * attempt)
        tries.append((wav, meta))
        if meta["cer"] <= 0.08 and meta["like"] >= 0.77:
            break
    wav, meta = min(tries, key=lambda t: (t[1]["cer"] > 0.1, round(t[1]["cer"], 2) - 0.5 * t[1]["like"]))
    flag = "" if meta["cer"] <= 0.1 else "   <-- check this line"
    print(f"  line {li:>2}: {len(tries)} take(s), error {meta['cer']:.2f}, likeness {meta['like']:.2f}  {text}{flag}", flush=True)
    return wav


def atempo(a, sr, tempo):
    f = f"atempo={tempo:.4f}"
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0", "-af", f, "-f", "f32le", "-ar", str(sr), "pipe:1"],
                       input=a.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def varispeed(a, sr, speed):
    """Play faster like a tape, so the pitch rises with the speed. Returns audio at SR."""
    r = Fraction(SR, round(sr * speed))
    return resample_poly(a, r.numerator, r.denominator).astype(np.float32)


def tighten(a, sr, times, max_gap=0.26):
    """Cut the middle out of long pauses between words, keeping the reel's quick pace."""
    out, times = a.copy(), [list(t) for t in times]
    for i in range(len(times) - 1, 0, -1):
        gap = times[i][0] - times[i - 1][1]
        if gap <= max_gap:
            continue
        cut = gap - max_gap
        mid = int((times[i - 1][1] + gap / 2) * sr)
        half = int(cut * sr / 2)
        head, tail = out[:mid - half].copy(), out[mid + half:].copy()
        n = min(int(0.008 * sr), len(head), len(tail))
        head[-n:] *= np.linspace(1, 0, n); tail[:n] *= np.linspace(0, 1, n)
        out = np.concatenate([head, tail])
        for t in times[i:]:
            t[0] -= cut; t[1] -= cut
    return out, times


def level(a):
    a = a * (LEVEL / (np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)) + 1e-9))
    over = np.abs(a) > 0.85
    a[over] = np.sign(a[over]) * (0.85 + 0.14 * np.tanh((np.abs(a[over]) - 0.85) / 0.14))
    return a


def shown(word, override):
    if override:
        return override
    w = word.lower().strip(".,!?;:\"")
    return "i" if w == "i" else w


def captions(line, li, parsed, times):
    """One caption per group. A line's "captions" list fixes the grouping (shot code counts on it)."""
    words = [{"l": li, "w": shown(t, o), "s": s, "e": max(e, s + 0.06)} for (t, o), (s, e) in zip(parsed, times)]
    if "captions" in line:
        out, i = [], 0
        for label in line["captions"]:
            n = len(label.split())
            out.append({"l": li, "w": label, "s": words[i]["s"], "e": words[i + n - 1]["e"]})
            i += n
        assert i == len(words), f"line {li}: captions cover {i} words, the line has {len(words)}"
        return out
    merged = []
    for w in words:  # fold blink-and-miss words ("a", "i") into the next one
        if merged and merged[-1]["e"] - merged[-1]["s"] < 0.13 and len(merged[-1]["w"]) <= 3:
            prev = merged.pop()
            w = {**w, "w": prev["w"] + " " + w["w"], "s": prev["s"]}
        merged.append(w)
    return merged


def main(vid):
    story = json.load(open(f"{ROOT}/stories/{vid}.json"))
    v = {**VOICE, **story.get("voice", {})}
    print(vid)
    models()["tts"].prepare_conditionals(REF, exaggeration=v["exaggeration"])
    out = np.zeros(SR * 180, dtype=np.float32)
    words, clips, cursor, spoken_end, spoken_count = [], [], 0.1, 0.0, 0
    todo = list(enumerate(story["lines"]))
    while todo:
        li, line = todo.pop(0)
        if "chant" in line:
            c = {**CHANT, **(line["chant"] if isinstance(line["chant"], dict) else {})}
            at = max(0.0, spoken_end + c["lead"] - c["hits"][0])
            clips.append({"file": c["clip"], "at": round(at, 3), "gain": c["gain"], "from": round(at + c["hits"][0], 3), "to": round(at + c["hits"][-1] + 0.25, 3)})
            for k, h in enumerate(c["hits"]):
                nxt = c["hits"][k + 1] if k + 1 < len(c["hits"]) else h + 0.2
                words.append({"l": li, "w": "HUSS!", "s": round(at + h, 3), "e": round(at + min(nxt, h + 0.3), 3), "chant": True, "beat": True})
            cursor = at + c["hits"][-1] + c["tail"]
            spoken_end = cursor - c["lead"]
            continue

        # a very short line is read in one breath with the line before it (a two-word read alone drifts off the voice)
        group = [(li, line)]
        while todo and "chant" not in todo[0][1] and todo[0][1].get("join", len(todo[0][1]["t"].split()) <= 3):
            group.append(todo.pop(0))
        parsed = [[re.match(r"^([^{}]+)(?:\{([^}]*)\})?$", w).groups() for w in ln["t"].split()] for _, ln in group]
        flat = [p for g in parsed for p in g]
        text = " ".join(p[0] for p in flat)
        want = [letters(p[0]) for p in flat]
        mood = {k: line[k] for k in ("exaggeration", "cfg", "temperature") if k in line}
        wav = best_take(vid, li, text, want, {**v, **mood}, line.get("seed", 0))
        sr = models()["tts"].sr
        w16 = librosa.resample(wav, orig_sr=sr, target_sr=16000)
        times = align(log_probs(w16), want, len(w16) / 16000)
        k = 0
        for (lj, ln), words_in in zip(group, parsed):
            n = len(words_in)
            mine = times[k:k + n]
            # cut this line out of the take: never past the middle of the pause to its neighbours
            lo = max(0.0, mine[0][0] - 0.05, (times[k - 1][1] + mine[0][0]) / 2 if k else 0.0)
            hi = min(mine[-1][1] + 0.14, (mine[-1][1] + times[k + n][0]) / 2 if k + n < len(times) else 1e9)
            a = wav[int(lo * sr):int(hi * sr)].copy()
            a, mine = tighten(a, sr, [(s - lo, e - lo) for s, e in mine])
            fade = int(0.01 * sr)
            a[:fade] *= np.linspace(0, 1, fade); a[-fade:] *= np.linspace(1, 0, fade)
            up = varispeed(a, sr, v["speed"])
            tempo = v["tempo"] * ln.get("tempo", 1.0)  # extra pace without touching the pitch
            if abs(tempo - 1) > 0.005:
                up = atempo(up, SR, tempo)
            scale = (len(up) / SR) / (len(a) / sr)
            up = level(up)
            i = int(cursor * SR)
            out[i:i + len(up)] += up
            placed = [(round(cursor + s * scale, 3), round(cursor + e * scale, 3)) for s, e in mine]
            words += captions(ln, lj, words_in, placed)
            spoken_end = placed[-1][1]
            spoken_count += n
            cursor += len(up) / SR + max(0.0, ln.get("gap", 0.2) - 0.08)
            k += n

    dur = round(cursor + 0.9, 3)
    os.makedirs(f"{ROOT}/out/{vid}", exist_ok=True)
    sf.write(f"{ROOT}/out/{vid}/voice.wav", out[:int(dur * SR)], SR)
    json.dump({"dur": dur, "words": words, "clips": clips}, open(f"{ROOT}/src/data/{vid}.json", "w"), indent=0)
    talk = sum(w["e"] - w["s"] for w in words if not w.get("chant"))
    print(f"{vid}: {dur:.1f}s, {spoken_count} spoken words, {spoken_count / max(talk, 1):.1f} words/s while speaking")


if __name__ == "__main__":
    for vid in sys.argv[1:]:
        main(vid)
