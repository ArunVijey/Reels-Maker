"""Sound for the 3D rocket reel: original effects, music cut to the story, and the final balance.
  venv python tools/score.py VOICE MUSIC OUT.wav      VOICE = a name in models/acting/joined, MUSIC = a name below
Music comes from models/music/TITLE.wav (48 kHz). Every cut is timed from the spoken words."""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
here = Path(__file__).parent; SR = 48000; rng = np.random.default_rng(7)
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
# [line, seconds early, where in the track, level in dB]. None = silence. "blow" and "gone" are moments, not lines.
SCORES = {
    "strings": dict(title="Juggernaut, then Wildflowers", cuts=[(0, .2, "juggernaut", 3.0, -3), (1, .1, "juggernaut", 30.0, 0), (2, .1, "juggernaut", 11.0, -3), (4, .3, "juggernaut", 14.9, -5), (5, .1, "juggernaut", 48.0, -1), (6, .1, "juggernaut", 201.2, 4), ("blow", 0, None, 0, 0), (10, .5, "wildflowers", 21.0, -3), (11, .1, "wildflowers", 75.0, 3)]),
    "uprising": dict(title="Uprising", cuts=[(0, .2, "uprising", 6.0, -3), (1, .1, "uprising", 74.0, 0), (2, .1, "uprising", 36.0, -3), (4, .3, "uprising", 44.0, -5), (5, .1, "uprising", 84.0, -1), (6, .1, "uprising", 112.0, 4), ("blow", 0, None, 0, 0), (10, .5, "uprising", 24.0, -3), (11, .35, "uprising", 125.9, 3)]),
    "none": dict(title="no music, like the target", cuts=[]),
}
# sfx-kit sounds (CC0) in public/sfx
KIT = {"digital-breach": 0, "digital-glitch-clear": 0.018, "digital-glitch-subtle": 0.02, "bass-sub-drop-short": 0.021, "whoosh-slow-hard": 0.403, "whoosh-slow-soft": 0.452, "time-clock-fast": 0, "riser-2s-strong": 1.978, "mechanical-switch-heavy": 0.021, "impact-heavy-hard": 0.01, "cinematic-thunder-massive": 0.012, "boom-drop-strong": 0.095, "digital-power-down": 0, "impact-light-firm": 0.011, "mechanical-latch-light": 0.052, "shimmer-medium-soft": 0.011, "shimmer-long-soft": 0.01, "boom-hit-medium": 0.038}      # each sound's own moment, in seconds from its start
LIFT = {"A": [(7, 2, 4.5)]}      # per voice: line, how many of its first words, dB
def band(x, lo, hi):
    f = np.fft.rfft(x); q = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1); return np.fft.irfft(f / np.sqrt(1 + (lo / q) ** 6) / np.sqrt(1 + (q / hi) ** 6), len(x))
S = lambda s: np.arange(int(s * SR)) / SR
noise = lambda t: rng.standard_normal(len(t))
unit = lambda x: x / (np.abs(x).max() + 1e-9)
def room(x, s=1.4, g=.3, bright=3500):
    t = S(s * 1.4); out = [];
    for _ in range(2): ir = band(rng.standard_normal(len(t)), 120, bright) * np.exp(-t * 6 / s); n = len(x) + len(ir); y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n); out.append(np.pad(x, (0, len(ir))) + unit(y) * np.abs(x).max() * g)
    return np.stack(out, 1)
def ring(f, s, k, parts=((1, 1), (2.76, .6), (5.4, .35), (8.9, .2))): t = S(s); return unit(sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t * k * (1 + .4 * p)) for p, a in parts))
def drop(s, a, b, k): t = S(s); return np.sin(2 * np.pi * (b * t + (a - b) / k * (1 - np.exp(-t * k))))

def effects(T, music):
    L = T["lines"]; dur = T["dur"] + 1; out = np.zeros((int((dur + 4) * SR), 2)); last = len(L) - 1
    def w(n, s, k=0): return [q["t"] for q in L[n]["words"] if norm(q["w"]) == norm(s)][k]
    def put(x, at, db, pan=0.0):
        x = x if x.ndim == 2 else np.stack([x, x], 1); i = int(at * SR); x = x * 10 ** (db / 20) * np.array([min(1, 1 - pan), min(1, 1 + pan)])
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), len(out) - i); out[i:i + n] += x[:n]
    def fade(x, a, b): n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
    def hum(a, b, db): t = S(b - a); put(fade(unit(np.sin(2 * np.pi * 60 * t) + .5 * np.sin(2 * np.pi * 120.3 * t) + .5 * band(noise(t), 90, 500)), .15, .25), a, db)
    def whoosh(at, s, db): t = S(s); m = t / t[-1]; put(room(unit((band(noise(t), 150, 900) * (1 - m) + band(noise(t), 600, 4000) * m * .7) * np.sin(np.pi * m ** 1.3) ** 2), .8, .2), at, db)
    def rumble(a, b, db, rise=.8): t = S(b - a); m = np.minimum(1, t / rise) ** 1.6; x = band(noise(t), 28, 170) * 2.2 + band(noise(t), 200, 1600) * .35 * (1 + .5 * band(noise(t), 6, 22) * 20); put(fade(unit(np.tanh(unit(x) * 2.4)) * m, .05, .3), a, db)
    def kit(name, at, db, pan=0.0, stop=None):     # its key moment lands on `at`
        a, _ = sf.read(here.parent / f"public/sfx/{name}.wav"); a = a if a.ndim == 2 else np.stack([a, a], 1); at -= KIT[name]
        if stop and stop > at: a = a[: int((stop - at) * SR)]; k = min(len(a), int(.05 * SR)); a = a.copy(); a[-k:] *= np.linspace(1, 0, k)[:, None]
        put(a, at, db, pan)
    # 1. the bar flickers, falls, lands; the pull back
    symbol = w(0, "symbol") + .12; l1 = L[1]["start"] - .1; hum(0, l1, -39)
    for i in range(5): t = S(.03); put(band(noise(t), 1500, 7000) * np.exp(-t * 90), w(0, "missing") + .02 + i * .11 + rng.random() * .04, -44)
    for dt, db in ((.4, -23), (.64, -30), (.77, -36)): put(room(ring(1850 + 90 * dt, .7, 9), 1.0, .22, 6000), symbol + dt, db)
    whoosh(w(0, "helped") - .3, 1.3, -30); put(room(drop(1.6, 92, 38, 8) * np.exp(-S(1.6) * 2.4), 1.4, .2), w(0, "destroy"), -19)
    # 2. countdown and launch
    burn, go = w(1, "Mariner") - .18, w(1, "lifts") - .02; l2 = L[2]["start"] - .12
    for k in range(5): t = S(.07); tick = l1 + (go - l1) * k / 5; put(np.sin(2 * np.pi * 1150 * t) * np.exp(-t * 34), tick, -31) if tick < burn else None
    put(room(np.tanh(drop(1.2, 120, 40, 9) * np.exp(-S(1.2) * 3) * 2), 1.6, .3), burn, -16); rumble(burn, l2 + .02, -18.5, .9)
    # 3. the radio link: steady pings that break up into static
    if last >= 3:
        lose, hush = w(2, "loses"), w(2, "signal") - .1; t = S(hush - l2); put(fade(unit(band(noise(t), 60, 260)), .05, .05), l2, -37); at = l2 + .1
        while at < hush - .1: t = S(.5); ok = at < lose; x = np.sin(2 * np.pi * 1480 * t) * np.exp(-t * 9) * (1 if ok else (np.sin(2 * np.pi * 23 * t) > .2)); put(room(x, 1.2, .3, 6000), at, -29 if ok else -33, .2); at += .42 if ok else .21
        l3 = L[3]["start"] - .1; t = S(max(.4, l3 - hush + .3)); put(fade(unit(band(noise(t), 700, 6500) * (.5 + .5 * (rng.random(len(t) // 1800 + 1).repeat(1800)[:len(t)] > .35))), .005, .3), hush, -30)
        hum(l3 - .1, L[3]["end"] + .4, -39); comp = w(3, "computer") - .1
        for i in range(10): t = S(.035); put(np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 80), comp + i / 16, -38)
        for i in range(3): put(drop(.16, 190, 95, 30) * np.exp(-S(.16) * 24), comp + .42 + i * .35, -25, -.2)
    if last >= 12:
        # 4. dread, then a heart that speeds up
        l4, l6, blow = L[4]["start"], L[6]["start"], w(7, "blow"); t = S(blow - l4 + .3); m = t / t[-1]; bed = -31 if music == "none" else -38
        put(fade(unit(np.sin(2 * np.pi * (43 * t + 4 * t * m)) + .6 * np.sin(2 * np.pi * (64.7 * t + 9 * t * m)) + .8 * band(noise(t), 50, 220)) * (.45 + .55 * m), .6, .02), l4 - .3, bed)
        put(room(ring(620, 1.4, 4) * .8, 1.8, .5), w(4, "missing") + .1, -31); at = l4 + .2
        while at < blow - .25: p = (at - l4) / (blow - l4); gap = 1.12 - .68 * p ** 1.2; b = lambda a: drop(.22, 88, 42, 22) * np.exp(-S(.22) * 15); put(b(0), at, -25 + 7 * p); put(b(0), at + gap * .3, -29 + 7 * p); at += gap
        for i in range(22): t = S(.05); a = L[5]["start"] + (l6 - L[5]["start"]) * (i / 22) ** .7; put(np.sin(2 * np.pi * (1300 + 500 * rng.random()) * t) * np.exp(-t * 60), a, -37 + i * .25, rng.random() - .5)
        kit("bass-sub-drop-short", w(4, "missing") + .05, -8); kit("digital-breach", L[5]["start"] + .02, -13)
        ghost, gone1 = w(5, "problems") - .1, w(5, "aren't")
        for i, late in enumerate((0, .15, .32, .47)): kit("digital-glitch-clear", ghost + .06 + late, -9, (-.4, .4, -.5, .4)[i])
        for i in range(3): kit("digital-glitch-subtle", gone1 + .1 + i * .09, -8, (-.4, .4, 0)[i])
        kit("whoosh-slow-hard", w(6, "steers") + .1, -4, -.2); kit("whoosh-slow-hard", w(6, "steers", 1) + .08, -2, .2); kit("whoosh-slow-hard", w(6, "swerves") + .02, 1, stop=L[7]["start"] - .06); whoosh(w(6, "swerves") - .25, .95, -24); rumble(l6, L[7]["start"] - .12, -25, 1.5)
        press = w(7, "launch") + .42; kit("time-clock-fast", w(7, "five"), -5, stop=press); kit("riser-2s-strong", blow - .1, -7, stop=blow - .06); kit("mechanical-switch-heavy", blow - .09, 0); kit("impact-heavy-hard", blow - .09, -3)
        # 5. the blast, a ringing ear, then nothing
        t = S(3.2); x = np.tanh((unit(band(noise(t), 30, 420)) * 3 * np.exp(-t * 2.3) + unit(band(noise(t), 500, 5000)) * np.exp(-t * 8) + 1.3 * drop(3.2, 125, 27, 6) * np.exp(-t * 1.7)) * 1.7); gone = w(9, "Gone")
        put(room(unit(x), 2.4, .3), blow + .02, -10); kit("cinematic-thunder-massive", blow + .01, -1); kit("boom-drop-strong", blow + .02, -2); kit("digital-power-down", L[8]["end"] + .2, -7); q = int((gone - .7) * SR); f = int(.6 * SR); out[q:q + f] *= np.linspace(1, 0, f)[:, None]; out[q + f:] = 0
        # 6. hope: the bar is picked up and put back, and the screen comes on
        kit("impact-light-firm", L[10]["start"] + .14, -9, -.1); put_back = w(10, "they") - .12; kit("mechanical-latch-light", put_back, -5); kit("shimmer-medium-soft", put_back + .02, -8); kit("boom-hit-medium", w(10, "try") + .02, -9); kit("shimmer-long-soft", L[11]["start"] - .1, -12); kit("whoosh-slow-soft", w(11, "fly") + .35, -7)
        go2 = w(10, "try") - .1; t = S(L[11]["start"] - go2 + .8); put(fade(unit(band(noise(t), 30, 200) + .25 * band(noise(t), 200, 1200)) * np.minimum(1, t / 1.2), .1, .8), go2, -29)
        if music == "none":
            for i, f0 in enumerate((146.8, 220, 293.7, 370, 440)): t = S(6.5); put(room(unit(sum(np.sin(2 * np.pi * f0 * h * t * (1 + .0007 * (i % 3 - 1))) / h ** 2 for h in (1, 2, 3))) * np.minimum(1, t / 1.8) * np.exp(-np.maximum(0, t - 3) * .7), 2.4, .5), L[11]["start"] - .2, -36, (i - 2) * .2)
        put(room(ring(1850, .8, 7), 1.2, .3, 6000), w(12, "again") + .1, -25); hum(L[12]["start"] - .2, T["dur"] + .6, -41)
    return out[: int((T["dur"] + .8) * SR)]

def music(T, name):
    n = int((T["dur"] + .8) * SR); out = np.zeros((n, 2)); L = T["lines"]; cuts = []
    for at, early, track, pos, db in SCORES[name]["cuts"]:
        if at == "blow": t = [q["t"] for q in L[7]["words"] if norm(q["w"]) == "blow"][0] if len(L) > 7 else None
        else: t = L[at]["start"] - early if at < len(L) else None
        if t is not None: cuts.append((max(0, t), track, pos, db))
    beat = {"juggernaut": 60 / 125, "uprising": .5, "wildflowers": 60 / 77.5}
    for i, (t, track, pos, db) in enumerate(cuts):
        if not track: continue
        if i and cuts[i - 1][1] == track:      # join on the beat, so the pulse never stumbles
            _, _, p0, _ = cuts[i - 1]; now = (p0 + t - t0) / beat[track] % 1; want = (pos / beat[track]) % 1; pos += ((now - want + .5) % 1 - .5) * beat[track]
        t0 = t; cuts[i] = (t, track, pos, db); end = cuts[i + 1][0] if i + 1 < len(cuts) else n / SR; stop = i + 1 < len(cuts) and not cuts[i + 1][1]; x = .02 if stop else .14
        info = sf.info(here / f"models/music/{track}.wav"); a, _ = sf.read(here / f"models/music/{track}.wav", start=int(max(0, pos - .07) * SR), frames=int((end - t + .07 + x) * SR)); a = a * 10 ** (db / 20) / (np.sqrt((a ** 2).mean()) + 1e-6) * .06
        f, g = int((.14 if i else .02) * SR), int((x if i + 1 < len(cuts) else 1.4) * SR); a[:f] *= np.sin(np.linspace(0, np.pi / 2, f))[:, None]; a[-g:] *= np.cos(np.linspace(0, np.pi / 2, g))[:, None]; j = int((t - .07) * SR); a = a[max(0, -j):]; j = max(0, j); a = a[: n - j]; out[j:j + len(a)] += a
    return out

def loudness(x):      # LUFS, the way phones and Instagram measure it (ITU-R BS.1770)
    f = np.exp(-2j * np.pi * np.fft.rfftfreq(len(x), 1 / SR) / SR); H = (1.53512485958697 - 2.69169618940638 * f + 1.19839281085285 * f ** 2) / (1 - 1.69065929318241 * f + .73248077421585 * f ** 2) * (1 - 2 * f + f ** 2) / (1 - 1.99004745483398 * f + .99007225036621 * f ** 2)
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * H[:, None], len(x), axis=0); n, h = int(.4 * SR), int(.1 * SR); c = np.vstack([np.zeros((1, 2)), np.cumsum(y ** 2, 0)]); p = ((c[n::h] - c[:-n:h][: len(c[n::h])]) / n).sum(1) + 1e-12; L = lambda q: -.691 + 10 * np.log10(q)
    p = p[L(p) > -70]; p = p[L(p) > L(p.mean()) - 10]; return L(p.mean())
def master(x, want=-14, top=.82):      # one volume for the whole reel, so quiet stays quiet; only the highest peaks are held down
    for _ in range(3):
        x = x * 10 ** ((want - loudness(x)) / 20); k = 240; peak = np.abs(x).max(1); peak = np.pad(peak, (0, -len(peak) % k)).reshape(-1, k).max(1); g = np.minimum(1, top / np.maximum(peak, 1e-6)); g = np.lib.stride_tricks.sliding_window_view(np.pad(g, 6, mode="edge"), 13).min(1); w = np.hanning(9); g = np.minimum(g, np.convolve(np.pad(g, 4, mode="edge"), w / w.sum(), "valid"))
        x = x * np.interp(np.arange(len(x)) / k, np.arange(len(g)) + .5, g)[:, None]
    return np.clip(x, -.89, .89)

if __name__ == "__main__":
    voice, name, dest = sys.argv[1:4]; T = json.loads((here / f"models/acting/joined/{voice}.json").read_text()); v, r = sf.read(here / f"models/acting/joined/{voice}.wav"); n = int((T["dur"] + .8) * SR)
    v = np.interp(np.arange(n) / SR, np.arange(len(v)) / r, v, right=0); spoken = np.sqrt((v[np.abs(v) > .02] ** 2).mean()); v = v * 10 ** (-17 / 20) / spoken * 1.0
    for at, words, lift in LIFT.get(voice.split("_")[0], []):      # soft words that must be understood
        if at < len(T["lines"]): q = T["lines"][at]["words"][:words]; k = np.zeros(len(v)); k[int((q[0]["t"] - .05) * SR):int(q[-1]["e"] * SR)] = 1; k = np.convolve(k, np.ones(1920) / 1920, "same"); v = v * 10 ** (lift * k / 20)
    env = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, "same")); k = int(.18 * SR); env = np.convolve(env, np.ones(k) / k, "same"); duck = 1 - .52 * np.clip(env / .07, 0, 1)
    M = music(T, name) * duck[:, None]; E = effects(T, name)[:n] * (1 - .25 * np.clip(env / .07, 0, 1))[:, None]; mix = v[:, None] + M + E
    db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); peak = np.abs(mix).max(); mix = master(mix)
    sf.write(dest, mix.astype(np.float32), SR); print(voice, name, f"{n/SR:.1f}s  voice {db(v):.1f}  music {db(M):.1f}  effects {db(E):.1f} dB, peak before mastering {peak:.2f}, now {np.abs(mix).max():.2f} at {loudness(mix):.1f} LUFS")
