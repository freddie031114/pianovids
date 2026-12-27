"""The reference reel's own audio: narrator + the trend's song ("numbers") + the real chant clip,
with the levels measured in that reel, a few quiet effects, mastered to -14 LUFS.

Usage: python audio/mix.py <id> [--no-music]     (--no-music leaves the song out, to add it in the app)
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import SR, SFX, Track

os.environ["PATH"] = os.path.dirname(sys.executable) + os.pathsep + os.environ.get("PATH", "")  # a venv-local ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# "start" and "gain" were fitted against the reference: its audio begins 1.03 s into the song file
SONG = {"file": "numbers-bgm.mp3", "start": 1.0284, "gain": 0.28, "vocals_at": 20.7}  # seconds into the file
FX_GAIN = 0.3  # the reference has no effects at all, so ours stay well under


def load(name):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{ROOT}/assets/{name}", "-f", "f32le", "-ar", str(SR), "-ac", "2", "pipe:1"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def envelope(x, attack=0.02, release=0.25):
    hop = 480
    rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
    out, v = np.zeros_like(rms), 0.0
    up, down = np.exp(-hop / SR / attack), np.exp(-hop / SR / release)
    for i, r in enumerate(rms):
        k = up if r > v else down
        v = k * v + (1 - k) * r
        out[i] = v
    return np.repeat(out, hop)[:len(x)]


def song_bed(n, voice):
    x = load(SONG["file"])[int(SONG["start"] * SR):]
    x = np.tile(x, (n // len(x) + 1, 1))[:n]
    # the song builds; hold it at the level the reference plays it at (its opening seconds)
    hop = SR // 10
    power = np.array([np.mean(x[i:i + hop] ** 2) for i in range(0, n, hop)])
    rms = np.sqrt(np.convolve(power, np.ones(15) / 15, mode="same"))  # over ~1.5 s
    g = np.minimum(1.0, np.sqrt(np.mean(x[:4 * SR] ** 2)) / (rms + 1e-9))
    g = np.interp(np.arange(n), np.arange(len(g)) * hop + hop / 2, g)
    # once the lyrics start, step back a little while the narrator is talking
    sung = np.clip((np.arange(n) / SR - (SONG["vocals_at"] - SONG["start"])) / 0.8, 0, 1)
    talking = np.clip(envelope(voice) / 0.06, 0, 1)
    return x * (g * (1 - 0.45 * sung * talking) * SONG["gain"])[:, None]


def soft(x, knee=0.7):
    over = np.abs(x) > knee
    x[over] = np.sign(x[over]) * (knee + (1 - knee) * np.tanh((np.abs(x[over]) - knee) / (1 - knee)))
    return x


def main(vid, music_on=True):
    out = f"{ROOT}/out/{vid}"
    data = json.load(open(f"{ROOT}/src/data/{vid}.json"))
    cues = json.load(open(f"{out}/cues.json"))
    voice, sr = sf.read(f"{out}/voice.wav", dtype="float32")
    assert sr == SR
    n = int(data["dur"] * SR)
    voice = np.pad(voice, (0, max(0, n - len(voice))))[:n].astype(np.float64)

    chant = np.zeros((n, 2))
    for c in data.get("clips", []):
        a, i = load(c["file"]) * c["gain"], int(c["at"] * SR)
        chant[i:i + len(a)] += a[:n - i]

    fx = Track(data["dur"])
    cache, used = {}, 0
    for name, at, gain in cues["sfx"]:
        if name not in SFX:
            raise SystemExit(f"unknown sound effect '{name}'")
        if any(c["from"] - 0.05 <= at <= c["to"] for c in data.get("clips", [])):
            continue  # the chant clip plays clean
        cache.setdefault(name, SFX[name]())
        fx.add(cache[name], at, gain * FX_GAIN)
        used += 1

    mix = voice[:, None] + chant + fx.a[:n]
    if music_on:
        mix = mix + song_bed(n, voice)
    mix = soft(mix)
    fade = int(0.3 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)[:, None]

    name = "mix" if music_on else "mix_nomusic"
    pre = f"{out}/{name}_pre.wav"
    sf.write(pre, mix, SR, subtype="FLOAT")
    target = "I=-14:TP=-1.5:LRA=11"
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", pre, "-af", f"loudnorm={target}:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(probe[probe.rindex("{"):probe.rindex("}") + 1])
    two = (f"loudnorm={target}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
           f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", pre, "-af", two, "-ar", str(SR), f"{out}/{name}.wav"], check=True)
    os.remove(pre)
    print(f"{out}/{name}.wav  {data['dur']:.1f}s  {used} effects, {len(data.get('clips', []))} chant(s)")


if __name__ == "__main__":
    main(sys.argv[1], "--no-music" not in sys.argv)
