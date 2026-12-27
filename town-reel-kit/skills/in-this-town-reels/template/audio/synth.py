"""Instruments and sound effects, synthesized with numpy. Nothing is sampled from anyone."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
NAMES = "C C# D D# E F F# G G# A A# B".split()
RNG = np.random.default_rng(4)


def hz(note):
    name, octave = note[:-1], int(note[-1])
    return 440.0 * 2 ** ((NAMES.index(name) + 12 * (octave + 1) - 69) / 12)


def T(dur):
    return np.arange(int(dur * SR)) / SR


def noise(dur):
    return RNG.uniform(-1, 1, int(dur * SR))


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output="sos"), x)


def env(n, attack=0.005, release=0.05, curve=0.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(attack, 1e-4))
    e *= np.clip((n / SR - t) / max(release, 1e-4), 0, 1)
    return e * (np.exp(-t * curve) if curve else 1)


def sweep(f0, f1, dur, shape=1.0):
    t = T(dur)
    f = f0 + (f1 - f0) * (t / dur) ** shape
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def saw(f, t, partials=14):
    out = np.zeros_like(t)
    for k in range(1, partials + 1):
        if f * k > 12000:
            break
        out += np.sin(2 * np.pi * f * k * t) / k
    return out * 0.6


_ir = {}


def reverb(x, size=1.6, wet=0.25):
    """Stereo reverb from decaying noise."""
    if size not in _ir:
        t = T(size)
        d = np.exp(-t * (5.0 / size))
        _ir[size] = [filt(noise(size) * d, "low", 5200) for _ in range(2)]
    st = x if x.ndim == 2 else np.stack([x, x], axis=1)
    out = np.zeros((len(st) + int(size * SR), 2))
    out[:len(st)] = st
    for c in range(2):
        w = fftconvolve(st[:, c], _ir[size][c])[:len(st) + int(size * SR) - 1]
        w /= np.sqrt(np.sum(_ir[size][c] ** 2)) + 1e-9
        out[:len(w), c] += w * wet
    return out


class Track:
    def __init__(self, dur):
        self.a = np.zeros((int(dur * SR) + SR * 3, 2))

    def add(self, sig, at, gain=1.0, pan=0.0):
        i = int(at * SR)
        if i >= len(self.a):
            return
        if i < 0:
            sig, i = sig[-i:], 0
        st = sig if sig.ndim == 2 else np.stack([sig * np.sqrt((1 - pan) / 2), sig * np.sqrt((1 + pan) / 2)], axis=1) * 1.414
        n = min(len(st), len(self.a) - i)
        self.a[i:i + n] += st[:n] * gain


# ---------------- instruments ----------------
def piano(note, dur=2.0, vel=1.0):
    f, t = hz(note), T(dur)
    out = np.zeros_like(t)
    for k, amp in enumerate([1, 0.45, 0.22, 0.12, 0.07, 0.04], 1):
        out += amp * np.sin(2 * np.pi * f * k * (1 + 0.0003 * k * k) * t) * np.exp(-t * (1.4 + 0.9 * k))
    hammer = filt(noise(0.012), "low", 2500) * np.linspace(1, 0, int(0.012 * SR))
    out[:len(hammer)] += hammer * 0.12
    return out * env(len(t), 0.004, 0.25) * vel * 0.5


def pad(notes, dur, bright=1400, attack=0.5, release=0.8):
    t = T(dur)
    out = np.zeros((len(t), 2))
    for n in notes:
        f = hz(n)
        for c, det in enumerate([0.997, 1.003]):
            out[:, c] += saw(f * det, t, 10) + 0.5 * np.sin(2 * np.pi * f * t)
    for c in range(2):
        out[:, c] = filt(out[:, c], "low", bright)
    return out * env(len(t), attack, release)[:, None] * (0.11 / max(1, len(notes) ** 0.5))


def bell(note, dur=1.6, vel=1.0):
    f, t = hz(note), T(dur)
    out = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 2.6), (2.76, 0.42, 5), (5.4, 0.2, 9), (8.9, 0.08, 15)])
    return out * env(len(t), 0.002, 0.2) * vel * 0.3


def kick(vel=1.0):
    t = T(0.32)
    f = 48 + 120 * np.exp(-t * 32)
    return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 9) * vel * 0.75


def clap(vel=1.0):
    out = np.zeros(int(0.25 * SR))
    for d in (0.0, 0.011, 0.022):
        i = int(d * SR)
        b = noise(0.18) * np.exp(-T(0.18) * (34 if d < 0.02 else 20))
        out[i:i + len(b)] += b
    return filt(out, "band", [900, 4200]) * vel * 0.55


def hat(vel=1.0, dur=0.05):
    return filt(noise(dur), "high", 7500) * np.exp(-T(dur) * 90) * vel * 0.3


def cowbell(note, vel=1.0, dur=0.3):
    f, t = hz(note), T(dur)
    x = np.sign(np.sin(2 * np.pi * f * t)) + np.sign(np.sin(2 * np.pi * f * 1.483 * t))
    x = filt(x, "band", [f * 0.9, min(f * 4.5, 9000)])
    return x * np.exp(-t * 12) * env(len(t), 0.001, 0.03) * vel * 0.22


def bass808(note, dur=0.6, vel=1.0, slide=None):
    f, t = hz(note), T(dur)
    ff = np.full_like(t, f) * (1 + 0.5 * np.exp(-t * 45))
    if slide:
        k = np.clip((t - dur * 0.5) / (dur * 0.5), 0, 1)
        ff = ff * (hz(slide) / f) ** k
    x = np.sin(2 * np.pi * np.cumsum(ff) / SR)
    return np.tanh(3.2 * x) * env(len(t), 0.004, 0.09) * np.exp(-t * 1.6) * vel * 0.42


def choir(notes, dur, attack=0.25):
    t = T(dur)
    out = np.zeros(len(t))
    for n in notes:
        f = hz(n)
        for det in (0.994, 1.0, 1.007):
            vib = np.sin(2 * np.pi * 5.3 * t + det * 20) * 0.006
            ph = 2 * np.pi * f * det * (t + vib / (2 * np.pi * 5.3))
            out += sum(np.sin(ph * k) / k for k in range(1, 12))
    x = filt(out, "band", [500, 1150]) * 1.0 + filt(out, "band", [2300, 3200]) * 0.45 + filt(out, "low", 500) * 0.3
    return x * env(len(t), attack, 0.6) * (0.09 / len(notes) ** 0.5)


def brass(notes, dur, vel=1.0):
    t = T(dur)
    x = sum(saw(hz(n) * d, t, 16) for n in notes for d in (0.996, 1.004))
    cutoff = filt(x, "low", 900) + filt(x, "band", [900, 3200]) * np.clip(t * 5, 0, 1)
    return cutoff * env(len(t), 0.04, 0.3, 0.7) * vel * 0.14


# ---------------- sound effects ----------------
def fx_whoosh():
    x = noise(0.45)
    lo = filt(x, "band", [200, 900]) * np.linspace(1, 0.2, len(x))
    hi = filt(x, "band", [1200, 5000]) * np.linspace(0.1, 1, len(x))
    return (lo + hi) * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 2 * 0.5


def fx_sub():
    return sweep(90, 36, 1.0, 0.5) * np.exp(-T(1.0) * 3.2) * env(SR, 0.005, 0.2) * 0.8


def fx_shout_hit():
    k = kick(1.0)
    n = filt(noise(0.2), "low", 1800) * np.exp(-T(0.2) * 22) * 0.4
    k[:len(n)] += n
    return k


def fx_rim():
    t = T(0.6)
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(523, 1), (1187, 0.7), (1871, 0.45), (2903, 0.3)]) * np.exp(-t * 11)
    x[:600] += noise(600 / SR) * np.linspace(1, 0, 600)
    return x * 0.25


def fx_swish_air():
    return fx_whoosh()[:int(0.3 * SR)] * 0.7


def fx_swish():
    x = filt(noise(0.5), "band", [2200, 8000])
    t = T(0.5)
    return x * (np.exp(-((t - 0.09) / 0.07) ** 2) + 0.35 * np.exp(-((t - 0.24) / 0.09) ** 2)) * 0.9


def fx_shimmer():
    tr = Track(1.6)
    for i, n in enumerate(["D6", "F#6", "A6", "D7", "A6", "F#6"]):
        tr.add(bell(n, 1.0, 0.45), i * 0.07)
    return reverb(tr.a[:int(1.6 * SR)], 1.4, 0.4)


def fx_sparkle():
    tr = Track(1.2)
    for i, n in enumerate(["E6", "B6", "E7"]):
        tr.add(bell(n, 0.8, 0.6), i * 0.06)
    return tr.a[:int(1.2 * SR)]


def fx_bounce():
    t = T(0.22)
    x = np.sin(2 * np.pi * np.cumsum(70 + 130 * np.exp(-t * 40)) / SR) * np.exp(-t * 22)
    x[:500] += filt(noise(500 / SR), "band", [700, 3500]) * np.linspace(0.8, 0, 500)
    return x * 0.8


def fx_ding():
    return bell("E6", 1.2, 1.0) + bell("B6", 1.2, 0.5)


def fx_tick():
    x = filt(noise(0.03), "band", [2000, 6000]) * np.exp(-T(0.03) * 220)
    return x * 1.6


def fx_tock():
    x = filt(noise(0.05), "band", [700, 2200]) * np.exp(-T(0.05) * 130)
    return x * 2.0


def fx_radio():
    out = np.zeros(int(0.75 * SR))
    for at in (0.0, 0.26):
        t = T(0.17)
        b = (np.sign(np.sin(2 * np.pi * 988 * t)) * 0.5 + np.sin(2 * np.pi * 1319 * t)) * env(len(t), 0.003, 0.01)
        out[int(at * SR):int(at * SR) + len(b)] += b * 0.28
    s = filt(noise(0.22), "band", [600, 3200]) * env(int(0.22 * SR), 0.01, 0.06) * 0.25
    out[int(0.5 * SR):int(0.5 * SR) + len(s)] += s
    return out


def fx_siren_away():
    dur = 2.6
    t = T(dur)
    f = np.where((t * 1.7) % 1 < 0.5, 740, 554) * (1 - 0.07 * np.clip(t / dur, 0, 1))
    x = saw_var(f)
    return filt(x, "low", 2200) * np.linspace(1, 0, len(t)) ** 1.6 * env(len(t), 0.1, 0.3) * 0.28


def saw_var(f):
    ph = np.cumsum(f) / SR
    return sum(np.sin(2 * np.pi * ph * k) / k for k in range(1, 8))


def fx_engine_pass():
    dur = 2.4
    t = T(dur)
    x = saw_var(np.full_like(t, 62) * (1 + 0.03 * np.sin(t * 40))) * 0.5 + filt(noise(dur), "low", 400) * 2
    e = np.exp(-((t - dur * 0.5) / (dur * 0.24)) ** 2)
    return filt(x, "low", 900) * e * 0.3


def fx_brakes():
    dur = 0.8
    t = T(dur)
    x = (np.sin(2 * np.pi * 2350 * t) + 0.6 * np.sin(2 * np.pi * 3110 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t))
    return (x * 0.09 + filt(noise(dur), "low", 600) * 0.9) * env(len(t), 0.05, 0.2) * np.linspace(1, 0.3, len(t))


def fx_airhiss():
    return filt(noise(0.5), "high", 2500) * np.exp(-T(0.5) * 9) * 0.35


def fx_steps():
    out = np.zeros(int(0.45 * SR))
    for at in (0.0, 0.22):
        s = filt(noise(0.09), "low", 900) * np.exp(-T(0.09) * 55) * 1.6
        out[int(at * SR):int(at * SR) + len(s)] += s
    return out


def fx_heartbeat():
    out = np.zeros(int(0.7 * SR))
    for at, g in ((0.0, 1.0), (0.2, 0.7)):
        b = sweep(75, 42, 0.18) * np.exp(-T(0.18) * 18) * g
        out[int(at * SR):int(at * SR) + len(b)] += b
    return out * 0.9


def fx_crowd():
    """A burst of clapping."""
    out = np.zeros(int(2.0 * SR))
    for _ in range(110):
        at = RNG.random() ** 1.4 * 1.6
        c = clap(0.25 + RNG.random() * 0.25)[:int(0.08 * SR)]
        i = int(at * SR)
        out[i:i + len(c)] += c
    return out * env(len(out), 0.05, 0.6) * 0.8


def fx_pop():
    return sweep(350, 900, 0.09) * env(int(0.09 * SR), 0.003, 0.04) * 0.55


def fx_coin():
    a, b = bell("B5", 0.25, 1.1), bell("E6", 0.8, 1.2)
    out = np.zeros(int(0.9 * SR))
    out[:len(a)] += a
    out[int(0.09 * SR):int(0.09 * SR) + len(b)] += b
    return out


def fx_buzz():
    t = T(0.5)
    x = np.sign(np.sin(2 * np.pi * 110 * t)) + np.sign(np.sin(2 * np.pi * 116.5 * t))
    return filt(x, "low", 1500) * env(len(t), 0.005, 0.12) * 0.17


def fx_boom():
    t = T(1.1)
    f = 42 + 90 * np.exp(-t * 18)
    x = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 3.4)
    x[:int(0.04 * SR)] += filt(noise(0.04), "low", 3000) * np.linspace(1, 0, int(0.04 * SR))
    return x * 0.6


def fx_scratch():
    dur = 0.34
    t = T(dur)
    f = 500 + 900 * np.sin(2 * np.pi * 5.5 * t)
    x = saw_var(np.abs(f)) * 0.3 + filt(noise(dur), "band", [800, 4000])
    return x * env(len(t), 0.005, 0.05) * 0.4


def fx_shing():
    t = T(0.55)
    x = sum(np.sin(2 * np.pi * f * t) for f in (3520, 5274, 7040)) * np.exp(-t * 9) * 0.07
    s = filt(noise(0.2), "high", 5000) * np.linspace(0, 1, int(0.2 * SR)) ** 3 * 0.3
    x[:len(s)] += s
    return x


def fx_gasp():
    x = filt(noise(0.55), "band", [500, 2600])
    return x * np.linspace(0, 1, len(x)) ** 1.6 * env(len(x), 0.05, 0.04) * 0.45


def fx_riser():
    dur = 1.1
    t = T(dur)
    x = filt(noise(dur), "high", 900) * (t / dur) ** 2 * 0.3
    return x + sweep(200, 1500, dur, 2.0) * (t / dur) ** 2 * 0.2


def fx_thunder():
    dur = 1.8
    x = filt(noise(dur), "low", 500) * 3.0 * np.exp(-T(dur) * 2.2)
    c = filt(noise(0.2), "high", 1500) * np.exp(-T(0.2) * 16)
    x[:len(c)] += c * 0.9
    return x * 0.55


def fx_thud():
    t = T(0.3)
    return (np.sin(2 * np.pi * 95 * t) * np.exp(-t * 20) + filt(noise(0.3), "low", 800) * np.exp(-t * 40)) * 0.8


def fx_cheer():
    dur = 1.8
    x = filt(noise(dur), "band", [500, 2400]) * 0.5
    for f in (392, 494, 587, 659, 784):
        t = T(dur)
        x += saw_var(f * (1 + 0.02 * np.sin(2 * np.pi * 6 * t + f)) * np.clip(0.8 + t, 0, 1)) * 0.05
    out = x * env(len(x), 0.15, 0.8) * 0.45
    c = fx_crowd()
    out[:len(c)] += c[:len(out)] * 0.6
    return out


def fx_bell_chime():
    return bell("E5", 2.2, 1.3) + bell("B4", 2.2, 0.7)


def fx_click():
    return filt(noise(0.02), "band", [1500, 5000]) * np.exp(-T(0.02) * 300) * 1.8


def fx_powerdown():
    t = T(0.6)
    return (sweep(900, 80, 0.6, 0.6) * 0.3 + filt(noise(0.6), "low", 1200) * 0.3) * np.exp(-t * 4) * env(len(t), 0.005, 0.1)


def fx_sting():
    tr = Track(2.4)
    tr.add(brass(["E2", "B2", "F3"], 2.0, 1.4), 0)
    tr.add(fx_boom(), 0, 0.8)
    tr.add(bell("F6", 1.8, 0.7), 0.02)
    return reverb(tr.a[:int(2.4 * SR)], 1.8, 0.3)


def fx_beam():
    dur = 1.6
    t = T(dur)
    x = sum(np.sin(2 * np.pi * f * t * (1 + 0.004 * np.sin(2 * np.pi * 7 * t))) for f in (220, 331, 443, 889))
    return x * env(len(t), 0.4, 0.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * 0.07


def fx_splash():
    x = filt(noise(0.6), "band", [700, 5000]) * np.exp(-T(0.6) * 8)
    for at in (0.12, 0.2, 0.31):
        d = sweep(900, 1800, 0.05) * env(int(0.05 * SR), 0.003, 0.03) * 0.4
        x[int(at * SR):int(at * SR) + len(d)] += d
    return x * 0.6


def fx_wind():
    dur = 2.5
    x = filt(noise(dur), "band", [250, 900])
    t = T(dur)
    return x * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * env(len(x), 0.8, 0.9) * 0.3


def fx_swell():
    tr = Track(3.0)
    tr.add(choir(["E4", "G#4", "B4", "E5"], 2.8, 1.0), 0, 1.2)
    tr.add(pad(["E3", "B3", "G#4"], 2.8, 2200, 1.0, 1.0), 0, 1.4)
    return reverb(tr.a[:int(3.0 * SR)], 2.0, 0.4)


SFX = {k[3:]: v for k, v in globals().items() if k.startswith("fx_")}
