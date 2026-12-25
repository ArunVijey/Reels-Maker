"""Join the chosen parking story takes into one narration at 48 kHz: ends trimmed, long pauses inside a line cut short.
  venv         python tools/story_join.py              writes models/acting/joined/parking.wav and .json
  venv-chatter python tools/align.py parking           then refine the word times
  venv         python tools/story_join.py copy         and hand them to the video (src/story/timing.json)"""
import difflib, json, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
here = Path(__file__).parent; sys.path.insert(0, str(here))
from act import acting
from story_lines import HOME, LINES, STORY, TAKES, ends, norm
SR = 48000; HOP = SR // 100; GAP, MOST = .1, .2     # silence between lines, longest silence kept inside a line
CAP = 255      # words a minute: some short sentences come out far faster than the approved sample, and are eased back (never below 0.8x)
FFMPEG = here.parent / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"
def tempo(a, k):
    with tempfile.TemporaryDirectory() as d:
        sf.write(f"{d}/a.wav", a, SR); subprocess.run([str(FFMPEG), "-y", "-v", "error", "-i", f"{d}/a.wav", "-filter:a", f"atempo={k:.4f}", "-c:a", "pcm_s16le", f"{d}/b.wav"], check=True)
        return sf.read(f"{d}/b.wav")[0]
out = acting / "joined"
if sys.argv[1:] == ["copy"]:
    if STORY != "parking":      # what the video reads: the story and its word times together
        pub = here.parent / "public/stories" / STORY; pub.mkdir(parents=True, exist_ok=True)
        (pub / "data.json").write_text(json.dumps(dict(json.loads((HOME / "story.json").read_text(encoding="utf8")), timing=json.loads((out / f"{STORY}.json").read_text()))))
    shutil.copy(out / f"{STORY}.json", here.parent / "src/story/timing.json" if STORY == "parking" else HOME / "timing.json"); sys.exit()
cast = json.loads((here / "story_cast.json" if STORY == "parking" else HOME / "cast.json").read_text())["lines"]; heard = json.loads((acting / f"{TAKES}.heard.json").read_text())
def polish(take, n):
    a, sr = sf.read(acting / TAKES / f"{take}.wav"); assert sr == SR
    a = sosfiltfilt(butter(4, 70, "highpass", fs=sr, output="sos"), a)      # rumble under the voice
    lv = np.array([np.sqrt((a[i:i + HOP] ** 2).mean()) for i in range(0, len(a) - HOP + 1, HOP)]); quiet = lv < lv.max() * .05
    first, last = ends(lv)
    keep = np.ones(len(quiet), bool); keep[:first] = False; keep[last + 12:] = False; i = first
    while i < last:
        j = i
        while quiet[j] and j < last: j += 1
        if j - i > MOST * 100: c = (i + j) // 2; h = (j - i - int(MOST * 100)) // 2; keep[c - h:c + h] = False
        i = max(j, i + 1)
    new = np.r_[0, np.cumsum(keep)] / 100; T = lambda t: float(new[min(len(new) - 1, max(0, round(t * 100)))])
    parts, i = [], 0
    while i < len(keep):
        if keep[i]:
            j = i
            while j < len(keep) and keep[j]: j += 1
            p = a[i * HOP:j * HOP].copy(); f = min(HOP // 2, len(p) // 2); p[:f] *= np.linspace(0, 1, f); p[-f:] *= np.linspace(1, 0, f); parts.append(p); i = j
        else: i += 1
    # rough word times from the listener (align.py refines them)
    want = LINES[n][0].split(); got = heard[take]
    m = difflib.SequenceMatcher(None, [norm(w) for w in want], [norm(h[0]) for h in got], autojunk=False); at = [None] * len(want)
    for b in m.get_matching_blocks():
        for k in range(b.size): at[b.a + k] = got[b.b + k][1]
    for k in range(len(want)):
        if at[k] is None: at[k] = (at[k - 1] + .15) if k else first / 100
    ts = [T(x) for x in at]; ts[0] = T(first / 100)
    for k in range(1, len(ts)): ts[k] = max(ts[k], ts[k - 1] + .06)
    y = np.concatenate(parts); end = T(last / 100 + .01); k = max(.8, min(1, CAP / (60 * len(want) / (end - ts[0]))))
    if k < .995: y = tempo(y, k); ts = [t / k for t in ts]; end /= k; print(f"  line {n + 1} ({take}) eased to {k:.2f}x")
    return y, [dict(w=w, t=t) for w, t in zip(want, ts)], end
t, lines, voice = .08, [], np.zeros(SR * 80)
for n, (take, wait, gain) in enumerate(cast):
    y, words, end = polish(take, n); t += wait
    y = y * 10 ** ((-19 + gain - 20 * np.log10(np.sqrt((y ** 2).mean()))) / 20); i = int(t * SR); voice[i:i + len(y)] += y
    lines.append(dict(start=round(t + words[0]["t"], 3), end=round(t + end, 3), words=[dict(w=q["w"], t=round(t + q["t"], 3)) for q in words])); t += end + GAP
voice = voice[: int((t + .8) * SR)]; voice = np.tanh(voice * 1.5) / np.tanh(1.5) * .95
out.mkdir(exist_ok=True); sf.write(out / f"{STORY}.wav", voice.astype(np.float32), SR)
for l in lines:
    for a, b in zip(l["words"], l["words"][1:] + [dict(t=l["end"])]): a["e"] = b["t"]
(out / f"{STORY}.json").write_text(json.dumps(dict(dur=round(t, 3), lines=lines), indent=1))
words = sum(len(l["words"]) for l in lines); spoken = sum(l["end"] - l["start"] for l in lines)
print(f"{t:.1f}s, {words} words, {60 * words / spoken:.0f} words a minute within lines", [(l["start"], l["end"]) for l in lines])
