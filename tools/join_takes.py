"""Join chosen takes into one narration and write the time of every word.
  venv python tools/join_takes.py listen METHOD...              write down what is heard in each take (first time only)
  venv python tools/join_takes.py join NAME [LINES] [PACE]      e.g. join A 0-12 1.04, from tools/casts.json
A cast lists, for each line: take, extra silence before it (seconds), loudness change (dB)."""
import json, re, sys, difflib
from pathlib import Path
import numpy as np, soundfile as sf
here = Path(__file__).parent; root = here.parent; sys.path.insert(0, str(here))
from act import LINES, acting
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
SR = 24000; GAP, MOST = .22, .34     # silence between lines, longest silence kept inside a line

if sys.argv[1] == "listen":
    from faster_whisper import WhisperModel
    from concurrent.futures import ThreadPoolExecutor
    m = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4, num_workers=4, download_root=str(here / "models/whisper"))
    def hear(f):
        a, sr = sf.read(f, dtype="float32"); a = np.interp(np.arange(int(len(a) * 16000 / sr)) * sr / 16000, np.arange(len(a)), a).astype(np.float32)
        s, _ = m.transcribe(a / (np.abs(a).max() + 1e-6), word_timestamps=True, condition_on_previous_text=False)
        return f.stem, [(w.word.strip(), round(float(w.start), 2), round(float(w.end), 2)) for q in s for w in q.words]
    for name in [x for x in sys.argv[2:] if x != "--new"]:
        done = acting / f"{name}.heard.json"; old = json.loads(done.read_text()) if "--new" in sys.argv and done.exists() else {}     # --new: only takes made since last time
        files = [f for f in sorted((acting / name).glob("*.wav")) if f.stem not in old or f.stat().st_mtime > done.stat().st_mtime]
        with ThreadPoolExecutor(4) as p: got = {**old, **dict(p.map(hear, files))}
        done.write_text(json.dumps(got)); print("heard", name, len(got), flush=True)
    sys.exit()

def level(a, hop=240): return np.array([np.sqrt((a[i:i + hop] ** 2).mean()) for i in range(0, len(a) - hop + 1, hop)])
def stretch(a, k):      # change the pace, keep the pitch: overlap-add with a best-fit search
    if abs(k - 1) < .005: return a
    n, hop, look = 1024, 512, 256; win = np.hanning(n); out = np.zeros(int(len(a) / k) + 2 * n); w = np.zeros_like(out); pos = 0; prev = None; a = np.pad(a, (0, 2 * n))
    for i in range(0, int(len(a) / k) - n, hop):
        c = int(i * k)
        if prev is not None and c + n + look < len(a): lo = max(0, c - look); seg = a[lo:c + look + hop]; corr = np.correlate(seg, prev, "valid"); en = np.sqrt(np.convolve(seg ** 2, np.ones(hop), "valid")) + 1e-6; c = lo + int(np.argmax(corr / en))
        if c + n + hop > len(a): break
        out[i:i + n] += a[c:c + n] * win; w[i:i + n] += win; prev = a[c + hop:c + hop + hop]
    return (out / np.maximum(w, .05))[: int((len(a) - 2 * n) / k)]
def polish(folder, take, n, pace):
    """One clean line: trimmed, long pauses shortened, with word times."""
    a, sr = sf.read(acting / folder / f"{take}.wav", dtype="float32"); a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    heard = json.loads((acting / f"{folder}.heard.json").read_text())[take]; want = LINES[n][0].split(); lv = level(a); quiet = lv < max(.006, lv.max() * .035)
    m = difflib.SequenceMatcher(None, [norm(x) for x in want], [norm(h[0]) for h in heard], autojunk=False); at = [None] * len(want)
    for b in m.get_matching_blocks():
        for k in range(b.size): at[b.a + k] = heard[b.b + k][1:]
    first = int(np.argmax(~quiet)); last = len(quiet) - int(np.argmax(~quiet[::-1]))
    for k in range(len(want)):
        if at[k] is None: l = next((at[j][1] for j in range(k - 1, -1, -1) if at[j]), first / 100); r, d = next(((at[j][0], j - k + 1) for j in range(k + 1, len(want)) if at[j]), (last / 100, 1)); at[k] = (l + .02, l + .02 + max(.08, (r - l) / d))
    keep = np.ones(len(quiet), bool); keep[:max(0, first - 4)] = False; keep[last + 14:] = False; i = first
    while i < last:
        if quiet[i]:
            j = i
            while j < last and quiet[j]: j += 1
            if j - i > MOST * 100: c = (i + j) // 2; h = (j - i - int(MOST * 100)) // 2; keep[c - h:c + h] = False
            i = j
        else: i += 1
    new = np.concatenate([[0], np.cumsum(keep)]) / 100; parts, i = [], 0
    while i < len(keep):
        if keep[i]:
            j = i
            while j < len(keep) and keep[j]: j += 1
            p = a[i * 240:j * 240].copy(); f = min(120, len(p) // 2); p[:f] *= np.linspace(0, 1, f); p[-f:] *= np.linspace(1, 0, f); parts.append(p); i = j
        else: i += 1
    y = stretch(np.concatenate(parts), pace); T = lambda t: float(new[min(len(new) - 1, max(0, round(t * 100)))]) / pace
    ts = [T(x[0]) for x in at]; ts[0] = T(first / 100); l2 = level(y) + .004
    for k in range(1, len(ts)):       # the listener marks words a little early; move to the jump in loudness
        s = max(3, round(ts[k] * 100) - 4); js = {j: l2[j:j + 3].mean() / l2[j - 3:j].mean() for j in range(s, min(s + 18, len(l2) - 3)) if l2[j - 3:j].max() < l2.max() * .12}
        if js: b = max(js, key=js.get); ts[k] = b / 100 if js[b] > 1.8 else ts[k]
        ts[k] = max(ts[k], ts[k - 1] + .07)
    return y, [dict(w=w, t=t) for w, t in zip(want, ts)], T(last / 100)

if __name__ == "__main__":
    name, span, pace = sys.argv[2], (sys.argv[3:] or ["0-12"])[0], float((sys.argv[4:] or ["1.0"])[0])
    cast = json.loads((here / "casts.json").read_text())[name]; lo, hi = map(int, span.split("-")); t, lines, voice = .12, [], np.zeros(SR * 70)
    for n in range(lo, hi + 1):
        take, wait, gain = cast["lines"][n]; y, words, end = polish(cast["from"], take, n, pace); t += wait if n > lo else 0
        rms = np.sqrt((y[level(y).repeat(240)[:len(y)].size * 0:] ** 2).mean()); y = y * 10 ** ((-19 + gain - 20 * np.log10(rms)) / 20)      # even footing, then each line's own loudness
        i = int(t * SR); voice[i:i + len(y)] += y; lines.append(dict(start=round(t + words[0]["t"], 3), end=round(t + end, 3), words=[dict(w=q["w"], t=round(t + q["t"], 3)) for q in words])); t += end + GAP
    voice = voice[: int((t + .8) * SR)]; voice = np.tanh(voice * 1.5) / np.tanh(1.5) * .95
    out = acting / "joined"; out.mkdir(exist_ok=True); sf.write(out / f"{name}_{span}.wav", voice.astype(np.float32), SR)
    for l in lines:
        for a, b in zip(l["words"], l["words"][1:] + [dict(t=l["end"])]): a["e"] = b["t"]
    (out / f"{name}_{span}.json").write_text(json.dumps(dict(dur=round(t, 3), lines=lines), indent=1)); print(name, span, f"{t:.1f}s", [(l["start"], l["end"]) for l in lines])
