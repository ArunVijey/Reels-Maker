"""Sound effects for the niche reels, made from scratch so there is nothing to license. Writes ../public/sfx/"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).parent.parent / "public/sfx"; out.mkdir(exist_ok=True)
rng = np.random.default_rng(5); T = lambda s: np.arange(int(s * SR)) / SR; N = lambda t: rng.standard_normal(len(t))
def band(x, lo, hi):
    f = np.fft.rfft(x); q = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1)
    return np.fft.irfft(f * np.exp(-(np.log(q / np.sqrt(lo * hi)) / np.log(hi / lo)) ** 2 * 2), len(x))
def unit(x): return x / np.abs(x).max()
def room(x, s=1.2, g=.25):       # short dark reverb
    t = T(s); ir = band(N(t), 150, 2500) * np.exp(-t * 5 / s); n = len(x) + len(ir)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n); return np.pad(x, (0, len(ir))) + unit(y) * g
def save(n, x, p=.9): e = min(len(x), 600); x = unit(x) * p; x[-e:] *= np.linspace(1, 0, e); sf.write(out / f"{n}.wav", x, SR)
def drop(s, f0, f1, k): t = T(s); return np.sin(2 * np.pi * (f1 * t + (f0 - f1) / k * (1 - np.exp(-t * k))))

t = T(.34); m = t / t[-1]; save("swipe", (band(N(t), 400, 1500) * (1 - m) + band(N(t), 2000, 7000) * m) * np.sin(np.pi * m ** .7) ** 2)
t = T(.4); save("thud", drop(.4, 130, 46, 26) * np.exp(-t * 11) + .3 * band(N(t), 200, 1600) * np.exp(-t * 45))
t = T(2.2); save("boom", room(np.tanh(drop(2.2, 110, 34, 9) * np.exp(-t * 2.2) * 1.8) + .25 * band(N(t), 80, 700) * np.exp(-t * 14), 1.5, .2))
t = T(.12); save("pop", drop(.12, 420, 1100, 60) * np.exp(-t * 48) + .35 * band(N(t), 1500, 6000) * np.exp(-t * 160))
t = T(.5); save("bigpop", room(drop(.5, 700, 90, 34) * np.exp(-t * 13) + .9 * band(N(t), 900, 7000) * np.exp(-t * 60), .9, .3))
t = T(.05); save("click", band(N(t), 1800, 6000) * np.exp(-t * 190) + .5 * np.sin(2 * np.pi * 900 * t) * np.exp(-t * 120))
t = T(.3); m = t / t[-1]; save("paper", band(N(t), 1500, 9000) * np.sin(np.pi * m ** .6) ** 1.5 * (.6 + .4 * rng.random(len(t) // 400 + 1).repeat(400)[: len(t)]) + .5 * np.pad(drop(.1, 140, 70, 30) * np.exp(-T(.1) * 40), (int(.2 * SR), 0))[: len(t)])
t = T(.55); m = t / t[-1]; save("fall", np.sin(2 * np.pi * np.cumsum(620 * (1 - m) ** 1.3 + 90) / SR) * np.sin(np.pi * m) * .6 + .2 * band(N(t), 300, 1500) * m)
t = T(3); save("blast", room(np.tanh((band(N(t), 40, 500) * 3 * np.exp(-t * 2.6) + band(N(t), 600, 5000) * np.exp(-t * 9) + 1.2 * drop(3, 120, 28, 7) * np.exp(-t * 1.8)) * 1.6), 2, .35))
t = T(1.1); m = t / t[-1]; save("rise", band(N(t), 300, 3000) * m ** 2.2 + .4 * np.sin(2 * np.pi * np.cumsum(70 + 160 * m ** 2) / SR) * m ** 1.5)
t = T(.36); save("scratch", band(N(t), 2500, 8000) * (.25 + np.abs(np.sin(2 * np.pi * 8.5 * t)) ** 1.6) * np.minimum(1, (t[-1] - t) * 25))
print("ok", [p.name for p in sorted(out.glob("*.wav"))])
