"""Make the music and sound effects from scratch, so there is nothing to license.
120 BPM: one beat = 0.5 s. Writes wav files to ../public/."""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000
out = Path(__file__).parent.parent / "public"
rng = np.random.default_rng(7)
T = lambda s: np.arange(int(s * SR)) / SR

def band(x, lo, hi):
    f = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f * np.exp(-(np.log(np.maximum(q, 1) / np.sqrt(lo * hi)) / np.log(hi / lo)) ** 2 * 2), len(x))
def norm(x, p): return x / np.abs(x).max() * p
def save(n, x, p=0.9): sf.write(out / f"{n}.wav", norm(x, p), SR)

def kick(s=0.35):
    t = T(s); return np.sin(2 * np.pi * (48 * t + 14 * (1 - np.exp(-t * 28)))) * np.exp(-t * 9)
def hat(s=0.06):
    t = T(s); return band(rng.standard_normal(len(t)), 7000, 14000) * np.exp(-t * 70)
def snap(s=0.18):
    t = T(s); return band(rng.standard_normal(len(t)), 1200, 4500) * np.exp(-t * 26)

# effects
t = T(0.45); n = rng.standard_normal(len(t)); m = t / t[-1]
save("whoosh", (band(n, 300, 1200) * (1 - m) + band(n, 1500, 6000) * m) * np.sin(np.pi * m ** 1.6) ** 2)
t = T(0.5); save("thud", kick(0.5) + 0.25 * band(rng.standard_normal(len(t)), 200, 1500) * np.exp(-t * 40))
t = T(0.05); save("tick", (np.sin(2 * np.pi * 2600 * t) + band(rng.standard_normal(len(t)), 3000, 8000)) * np.exp(-t * 130), 0.6)

# music, 6 s = 12 beats plus a tail
L = 6.5; mix = np.zeros(int(L * SR))
def add(x, at, g):
    i = int(at * SR); e = min(len(mix), i + len(x)); mix[i:e] += x[: e - i] * g
for b in range(12):
    add(norm(kick(), 1), b * .5, .75 if b % 2 == 0 else .45)
    if b % 2: add(norm(snap(), 1), b * .5, .3)
    for h in range(2): add(norm(hat(), 1), b * .5 + h * .25, .16 if h else .08)
chords = [[110, 220, 261.6, 329.6], [87.3, 174.6, 220, 261.6], [82.4, 164.8, 207.7, 246.9]]  # Am, F, E
for i, c in enumerate(chords):
    for s in (0, .75, 1.5):
        t = T(.7); env = np.minimum(t * 200, 1) * np.exp(-t * 5)
        for f in c: add(sum(np.sin(2 * np.pi * f * k * t) / k ** 2 for k in (1, 2, 3)) * env, i * 2 + s, .11)
t = T(.5); mix[-len(t):] *= np.linspace(1, 0, len(t))
save("music", np.tanh(mix * 1.1), .8)
print("ok")
