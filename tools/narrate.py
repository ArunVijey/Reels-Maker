"""Narrate the niche reels in the chosen voice and time every word to the music.
Reads ../src/niche/script.json, writes ../public/reels/ID.wav and ../src/niche/timing.json
  python tools/narrate.py draft            guess the timing without a voice, for layout work
  venv-qwen python tools/narrate.py speak [ID...]   speak each script in one take (raw audio in models/takes)
  venv python tools/narrate.py listen ID            transcribe takes ahead of time (one per ID, side by side)
  venv python tools/narrate.py time [ID...]         find each word, then set every scene on a beat"""
import difflib, json, os, re, sys
from pathlib import Path
here = Path(__file__).parent; root = here.parent
os.environ.setdefault("HF_HOME", str(here / "models/hf"))
takes = here / "models/takes"; takes.mkdir(parents=True, exist_ok=True)
script = json.loads((root / "src/niche/script.json").read_text(encoding="utf8"))
timing_file = root / "src/niche/timing.json"
timing = json.loads(timing_file.read_text()) if timing_file.exists() else {}
grid = json.loads((root / "src/niche/music.json").read_text()) if (root / "src/niche/music.json").exists() else {}
mode = sys.argv[1]; ids = [a for a in sys.argv[2:] if a in script] or list(script)
LEAD = 0.10   # a cut lands on the beat, its first word just after
HOLD = {("history", 13): 0.95}   # extra silence before a word, for the final pop
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())

if mode == "draft":
    for i in ids:
        t, scenes = 0.0, []
        for say in script[i]:
            words, w = [], t + HOLD.get((i, len(scenes)), LEAD)
            for x in say.split(): words.append({"w": x, "t": round(w, 3)}); w += .16 + .035 * len(x) + (.35 if x[-1] in ".?!" else .15 if x[-1] == "," else 0)
            scenes.append({"start": round(t, 3), "words": words}); t = w
        timing[i] = {"dur": round(t + .8, 3), "scenes": scenes}

if mode == "speak":
    import torch, soundfile as sf
    from qwen_tts import Qwen3TTSModel
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cuda:0", dtype=torch.bfloat16)
    ref = "Why can't you stop scrolling? In 2006, a designer removed one thing. The bottom of the page. No end... so no reason to leave. Today, he regrets it."
    prompt = m.create_voice_clone_prompt(ref_audio=str(root / "out/voices/round2/qwen_documentary.mp3"), ref_text=ref)
    for i in ids:
        for seed in range(3):
            torch.manual_seed(seed)
            w, sr = m.generate_voice_clone(text=" ".join(script[i]), language="English", voice_clone_prompt=prompt)
            sf.write(takes / f"{i}_{seed}.wav", w[0], sr); print(i, seed, f"{len(w[0])/sr:.1f}s", flush=True)

if mode in ("listen", "time"):
    import numpy as np, soundfile as sf
    from faster_whisper import WhisperModel
    import functools
    listener = functools.cache(lambda: WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=5, download_root=str(here / "models/whisper")))
    (root / "public/reels").mkdir(exist_ok=True)
    for i in ids:
        best = None
        for f in sorted(takes.glob(f"{i}_*.wav")):
            a, sr = sf.read(f, dtype="float32"); a = a / np.abs(a).max()
            n = int(len(a) * 16000 / sr); a16 = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
            cache = f.with_suffix(".json")
            if not cache.exists() or cache.stat().st_mtime < f.stat().st_mtime:
                segs, _ = listener().transcribe(a16, word_timestamps=True)
                cache.write_text(json.dumps([(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in s.words]))
            if mode == "listen": continue
            heard = json.loads(cache.read_text())
            want = [x for say in script[i] for x in say.split()]
            m = difflib.SequenceMatcher(None, [norm(x) for x in want], [norm(h[0]) for h in heard], autojunk=False)
            at = [None] * len(want)
            for b in m.get_matching_blocks():
                for k in range(b.size): at[b.a + k] = heard[b.b + k][1:]
            miss = [want[k] for k in range(len(want)) if at[k] is None]
            print(f.name, f"{len(a)/sr:.1f}s", "not matched:", miss, flush=True)
            score = (len(miss), len(a))
            if best is None or score < best[0]: best = (score, f.name, a, sr, at, want)
        if mode == "listen": continue
        _, name, a, sr, at, want = best
        for k in range(len(want)):    # a word written differently by the listener: share out the gap
            if at[k] is None:
                l = next((at[j][1] for j in range(k - 1, -1, -1) if at[j]), 0.0); r, n = next(((at[j][0], j - k + 1) for j in range(k + 1, len(want)) if at[j]), (len(a) / sr, 1))
                at[k] = (l + .03, l + .03 + (r - l) / n)
        hop = sr // 100
        lev = np.array([np.sqrt((a[j:j + hop] ** 2).mean()) for j in range(0, len(a) - hop, hop)])
        def onset(t):               # the listener marks words early; move to the jump in loudness if there is one
            l = lev + .01; s = max(3, round(t * 100) - 3)
            js = {j: l[j:j + 3].mean() / l[j - 3:j].mean() for j in range(s, min(s + 20, len(l) - 3))}
            if not js: return t
            b = max(js, key=js.get); return b / 100 if js[b] > 1.8 else t
        ts = [onset(x[0]) for x in at]
        for k in range(1, len(ts)):
            if ts[k] <= ts[k - 1] + .05: ts[k] = max(at[k][0], ts[k - 1] + .06)
        # cut the take between scenes at the quietest moment, trim, and lay each piece on the next beat
        beat = 60 / grid.get(i, {}).get("bpm", 100)
        first, bounds = [], []
        k = 0
        for say in script[i]: first.append(k); k += len(say.split())
        for s in first[1:]:
            lo, hi = int(max(at[s - 1][0] + .1, ts[s] - .9) * 100), max(int(ts[s] * 100), 1)
            bounds.append((lo + int(np.argmin(np.convolve(lev[lo:hi], np.ones(5) / 5, "same")))) / 100 if hi > lo + 5 else ts[s] - .03)
        cuts = [0.0] + bounds + [len(a) / sr]
        for n, s in enumerate(first):   # a scene's first word follows silence, so its true start is where sound begins
            lo, hi = int(cuts[n] * 100), int(ts[s + 1] * 100) if s + 1 < len(ts) and ts[s + 1] < cuts[n + 1] else int(cuts[n + 1] * 100)
            j = next((j for j in range(lo, hi) if lev[j:j + 6].min() > .02), None)
            if j is not None: ts[s] = j / 100
        voice, scenes, t = np.zeros(int(sr * 70), np.float32), [], 0.0
        for n, say in enumerate(script[i]):
            seg0, seg1 = cuts[n], cuts[n + 1]
            words = say.split(); w0 = ts[first[n]]
            loud = np.where(lev[int(seg0 * 100):int(seg1 * 100)] > .012)[0]
            seg1 = min(seg1, seg0 + (loud[-1] + 12) / 100) if len(loud) else seg1
            s0 = max(seg0, w0 - .12)
            piece = a[int(s0 * sr):int(seg1 * sr)].copy(); fade = int(.012 * sr)
            piece[:fade] *= np.linspace(0, 1, fade); piece[-fade * 3:] *= np.linspace(1, 0, fade * 3)
            shift = t + HOLD.get((i, n), LEAD) - w0; j = int((s0 + shift) * sr)
            if j < 0: piece = piece[-j:]; j = 0
            voice[j:j + len(piece)] += piece
            scenes.append({"start": round(t, 3), "words": [{"w": w, "t": round(ts[first[n] + q] + shift, 3)} for q, w in enumerate(words)]})
            end = seg1 + shift
            t = np.ceil((end + .02 - LEAD) / beat) * beat      # next scene on the next beat
        dur = t + 2 * beat
        v = voice[:int(dur * sr)]; v = np.tanh(v / np.abs(v).max() * 1.6) * .92
        sf.write(root / f"public/reels/{i}.wav", v, sr)
        timing[i] = {"dur": round(float(dur), 3), "scenes": scenes}
        print("->", i, "take", name, f"reel {dur:.1f}s", flush=True)
if mode in ("draft", "time"): timing_file.write_text(json.dumps(timing, indent=1), encoding="utf8")
