"""Check a finished story reel as a viewer gets it: STORY=NAME venv python tools/story_check.py VIDEO SHEET.png
Length, shape, loudness, every word heard against the script, and a sheet of frames to look at."""
import difflib, re, sys
from pathlib import Path
import av, numpy as np
from PIL import Image
here = Path(__file__).parent; sys.path.insert(0, str(here))
from faster_whisper import WhisperModel
from score import SR, loudness
from story_lines import LINES, norm
src, out = sys.argv[1:3]
def sound(rate, layout):
    r = av.AudioResampler("flt", layout, rate)
    with av.open(src) as c: return np.concatenate([g.to_ndarray().reshape(-1, 1 if layout == "mono" else 2) for f in c.decode(audio=0) for g in r.resample(f)])
shots, dark, n = [], 0, 0
with av.open(src) as c:
    v = c.streams.video[0]; v.thread_type = "AUTO"; size = (v.width, v.height); fps = float(v.average_rate); dur = c.duration / 1e6; want = [i * dur / 22 + .02 for i in range(22)]
    for f in c.decode(v):
        n += 1
        if n % 15 == 0: dark += f.reformat(27, 48, "gray").to_ndarray().mean() < 6
        if len(shots) < 22 and f.time >= want[len(shots)]: shots.append(f.to_image().resize((150, 266)))
im = Image.new("RGB", (1650, 532)); [im.paste(s, (i % 11 * 150, i // 11 * 266)) for i, s in enumerate(shots)]; im.save(out)
m = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=8, download_root=str(here / "models/whisper"))
heard = " ".join(s.text for s in m.transcribe(sound(16000, "mono")[:, 0])[0]).replace("-", " ").split(); script = " ".join(l[0] for l in LINES).split()
a, b = [norm(w) for w in script], [norm(w) for w in heard]; joined = "".join(a) == "".join(b)
diff = [] if joined else [f'"{" ".join(script[i:j])}" heard as "{" ".join(heard[k:l])}"' for t, i, j, k, l in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if t != "equal" and "".join(a[i:j]) != "".join(b[k:l])]
ok = size == (1080, 1920) and 20 < dur < 60 and not dark and abs(loudness(sound(SR, "stereo")) + 14) < 1
print(f"{dur:.1f}s, {size[0]}x{size[1]}, {fps:.0f} fps, {loudness(sound(SR, 'stereo')):.1f} LUFS, {len(script)} words, {'no' if not dark else dark} dark frames: {'OK' if ok else 'PROBLEM'}")
print("words: " + ("all as written" if not diff else "; ".join(diff)))
