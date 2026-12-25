"""Join the chosen VoxCPM takes the way voice A is joined, and cut the same lines out of voice A, both at one loudness.
  venv python tools/voxcpm_join.py     writes out/voices/voxcpm/*.mp3 (takes: tools/voxcpm_act.py, then join_takes.py listen voxcpm)"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
here = Path(__file__).parent; root = here.parent; sys.path.insert(0, str(here))
sys.argv = [sys.argv[0], "build"]      # join_takes reads its command line when imported
from join_takes import polish, level, SR, GAP
from score import master, loudness, SR as OUT
from act import acting
PACE = 1.07      # the same tightening voice A was given
LINES = range(5, 13)
PICKS = {      # take per line, 5 to 12
    "voxcpm": ["05_3", "06_3", "07_1", "08_4", "09_2", "10_6", "11_5", "12_4"],
    "voxcpm-bolder": ["05_4", "06_0", "07_6", "08_4", "09_2", "10_4", "11_6", "12_4"],
}
CAST = json.loads((here / "casts.json").read_text())["A"]["lines"]      # voice A's pauses and line loudness

def join(takes):
    t, voice = .12, np.zeros(SR * 70)
    for n, take in zip(LINES, takes):
        _, wait, gain = CAST[n]; y, words, end = polish("voxcpm", take, n, PACE); t += wait if n > LINES[0] else 0
        y = y * 10 ** ((-19 + gain - 20 * np.log10(np.sqrt((y ** 2).mean()))) / 20)
        i = int(t * SR); voice[i:i + len(y)] += y; t += end + GAP
    voice = voice[: int((t + .4) * SR)]; return np.tanh(voice * 1.5) / np.tanh(1.5) * .95

def save(name, a, sr):
    a = np.interp(np.arange(int(len(a) * OUT / sr)) * sr / OUT, np.arange(len(a)), a)
    a = master(np.stack([a, a], 1), want=-16)
    sf.write(root / f"out/voices/voxcpm/{name}.mp3", a[:, 0].astype(np.float32), OUT)
    print(name, f"{len(a) / OUT:.1f}s {loudness(a):.1f} LUFS")

(root / "out/voices/voxcpm").mkdir(parents=True, exist_ok=True)
T = json.loads((acting / "joined/A_0-12.json").read_text())["lines"]; a, sr = sf.read(acting / "joined/A_0-12.wav")
save("voice-A-current", a[int((T[5]["start"] - .12) * sr):int((T[12]["end"] + .4) * sr)], sr)
for name, takes in PICKS.items(): save(name, join(takes), SR)
