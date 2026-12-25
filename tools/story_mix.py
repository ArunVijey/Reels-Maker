"""Sound for the parking story: the voice, Sneaky Snitch well under it, three small effects, mastered as in score.py.
  venv python tools/story_mix.py        writes public/story/mix.wav
Music: models/story-music/sneaky.mp3 (see README). Every cue is timed from the spoken words."""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
here = Path(__file__).parent; sys.path.insert(0, str(here))
from score import SR, loudness, master
from story_lines import HOME, STORY
if STORY == "parking": TIMES, MUSIC, SKIP, HUSH, OUT, TAIL = here.parent / "src/story/timing.json", "sneaky.mp3", 0, (12, 12), here.parent / "public/story/mix.wav", 1
else:       # HUSH: first and last line told without music
    spec = json.loads((HOME / "story.json").read_text(encoding="utf8")); TIMES, MUSIC, SKIP, HUSH, OUT, TAIL = HOME / "timing.json", spec["music"], spec.get("musicFrom", 0), spec["hush"], here.parent / "public/stories" / STORY / "mix.wav", .4     # TAIL as in Story.tsx
UNDER = 20      # music this many dB below the voice while it speaks
T = json.loads(TIMES.read_text()); L = T["lines"]; N = int(np.ceil((T["dur"] + TAIL) * 60)) * SR // 60; t = np.arange(N) / SR
rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-12; db = lambda x: 20 * np.log10(rms(x))
def at_sr(a, r): return np.stack([np.interp(np.arange(int(len(a) * SR / r)) / SR, np.arange(len(a)) / r, a[:, c]) for c in range(a.shape[1])], 1)

v, r = sf.read(here / f"models/acting/joined/{STORY}.wav"); v = np.interp(t, np.arange(len(v)) / r, v, right=0)
v *= 10 ** (-17 / 20) / rms(v[np.abs(v) > .02])
speaking = np.zeros(N, bool)
for l in L: speaking[int(l["start"] * SR):int(l["end"] * SR)] = True

m, r = sf.read(here / "models/story-music" / MUSIC, always_2d=True); m = at_sr(m[int(SKIP * r): int((SKIP + N / SR + 1) * r)], r)[:N]
k = int(2.5 * SR); power = np.cumsum(np.r_[0, np.pad((m ** 2).mean(1), (k // 2, k - k // 2), mode="reflect")])     # even out the track's own swells
m *= (rms(m) / (np.sqrt((power[k:] - power[:-k])[:N] / k) + 1e-6))[:, None] ** .6
# under every line by the same amount, quiet lines included, with a little lift in the pauses
span = [slice(int(l["start"] * SR), int(l["end"] * SR)) for l in L]
level = [rms(v[s]) / rms(m[s]) * 10 ** (-UNDER / 20) for s in span]
m *= np.interp(t, [x for l in L for x in (l["start"], l["end"])], np.repeat(level, 2))[:, None]
talk = fftconvolve(speaking.astype(float), np.ones(int(.3 * SR)) / int(.3 * SR), "same"); gain = 10 ** (3 * (1 - talk) / 20)
# out of the way for the punchline; a clean ending
a, c, end = L[HUSH[0]]["start"], L[HUSH[1]]["end"], L[-1]["end"]
gain *= np.interp(t, [0, a - .65, a - .35, c + .05, c + .3, end + .15, N / SR - .08], [1, 1, 0, 0, 1, 1, 0])
M = m * gain[:, None]

E = np.zeros((N, 2))
def put(name, moment, key, level):      # the sound's own key moment (seconds in) lands on `moment`
    x, r = sf.read(here.parent / f"public/sfx/{name}.wav", always_2d=True); x = at_sr(x if x.shape[1] == 2 else np.repeat(x, 2, 1), r)
    i = int((moment - key) * SR); x = x[max(0, -i):]; i = max(0, i); x = x[: N - i]; E[i:i + len(x)] += x / np.abs(x).max() * 10 ** (level / 20)
put("pop", .02, 0, -17)                                  # the post card
put("whoosh-slow-soft", L[2]["start"] - .12, .45, -19)   # it leaves
put("thud", a + .02, 0, -13)                             # "A towing company."

mix = master(v[:, None] + M + E)
sf.write(OUT, mix.astype(np.float32), SR, subtype="PCM_16")
gap = [db(v[x]) - db(M[x]) for i, x in enumerate(span) if not HUSH[0] <= i <= HUSH[1]]     # not the punchline, which has no music
print(f"{N / SR:.2f}s, music under voice while speaking: {np.median(gap):.1f} dB (line by line {min(gap):.1f} to {max(gap):.1f}), "
      f"music during punchline {db(M[int((a - .3) * SR):int(c * SR)]):.0f} dB, {loudness(mix):.2f} LUFS, peak {np.abs(mix).max():.3f}")
