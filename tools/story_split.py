"""Cut the two-line takes (story_act.py pairs) at the silence between the two sentences.
  venv python tools/story_split.py       each half becomes another take of its line: models/acting/story/LINE_(20+k or 40+k).wav"""
import sys
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
here = Path(__file__).parent; sys.path.insert(0, str(here))
from story_lines import LINES, PAIRS, TAKES, half, norm
acting = here / "models/acting"; m = WhisperModel("small.en", device="cpu", compute_type="int8", download_root=str(here / "models/whisper"))
kept = 0
for p, (a, b) in enumerate(PAIRS):
    for f in sorted((acting / f"{TAKES}_pairs").glob(f"{a:02d}_*.wav")):
        x, sr = sf.read(f, dtype="float32"); k = int(f.stem.split("_")[1]); h = sr // 100
        y = np.interp(np.arange(int(len(x) * 16000 / sr)) * sr / 16000, np.arange(len(x)), x).astype(np.float32)
        words = [w for s in m.transcribe(y / (np.abs(y).max() + 1e-6), word_timestamps=True, condition_on_previous_text=False)[0] for w in s.words]
        want = "".join(norm(w) for w in f"{LINES[a][0]} {LINES[b][0]}".split()); head = "".join(norm(w) for w in LINES[a][0].split()); got = ""
        if "".join(norm(w.word) for w in words) != want: continue
        for i, w in enumerate(words):
            got += norm(w.word)
            if got == head: break
        else: continue
        lv = np.array([np.sqrt((x[j:j + h] ** 2).mean()) for j in range(0, len(x) - h + 1, h)]); quiet = lv < lv.max() * .06
        lo, hi = int(words[i].start * 100) + 8, min(len(lv), int(words[i + 1].start * 100) + 30); best = (0, 0); j = lo
        while j < hi:
            if quiet[j]:
                e = j
                while e < len(lv) and quiet[e]: e += 1
                if e - j > best[0]: best = (e - j, (j + e) // 2)
                j = e
            j += 1
        if best[0] < 4: continue
        c = best[1] * h; sf.write(acting / TAKES / f"{a:02d}_{half(p, k)}.wav", x[:c], sr); sf.write(acting / TAKES / f"{b:02d}_{half(p, k)}.wav", x[c:], sr); kept += 1
print("split", kept, "of", len(list((acting / f"{TAKES}_pairs").glob("*.wav"))))
