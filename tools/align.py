"""Find exactly when each word is said, by matching letters to sound (wav2vec2, Apache 2.0).
  venv-chatter python tools/align.py NAME...     refines models/acting/joined/NAME.json"""
import json, os, re, sys
from pathlib import Path
here = Path(__file__).parent; os.environ["HF_HOME"] = str(here / "models/hf")
import numpy as np, soundfile as sf, torch, torchaudio
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
repo = "facebook/wav2vec2-base-960h"; proc = Wav2Vec2Processor.from_pretrained(repo); net = Wav2Vec2ForCTC.from_pretrained(repo).eval(); vocab = proc.tokenizer.get_vocab()
SAY = {"1962": "NINETEEN SIXTY TWO", "1": "ONE", "2": "TWO"}
for name in sys.argv[1:]:
    f = here / f"models/acting/joined/{name}.json"; T = json.loads(f.read_text()); a, sr = sf.read(f.with_suffix(".wav"), dtype="float32"); a = torchaudio.functional.resample(torch.from_numpy(a), sr, 16000)
    for l in T["lines"]:
        s = max(0, l["start"] - .12); x = a[int(s * 16000):int((l["end"] + .1) * 16000)]; x = (x - x.mean()) / (x.std() + 1e-6)
        with torch.inference_mode(): lp = net(x[None]).logits.log_softmax(-1)[0].numpy()
        toks, own = [], []
        for i, w in enumerate(l["words"]):
            k = re.sub(r"[^\w']", "", w["w"]); k = SAY.get(k, k.upper())
            for c in k.replace(" ", "|"): toks.append(vocab[c]); own.append(i)
            toks.append(vocab["|"]); own.append(-1)
        toks, own = toks[:-1], own[:-1]; blank = 0; N, F = len(toks), len(lp); st = [blank]; who = [-1]
        for t, o in zip(toks, own): st += [t, blank]; who += [o, -1]
        S = len(st); D = np.full((F, S), -1e9); B = np.zeros((F, S), int); D[0, 0], D[0, 1] = lp[0, blank], lp[0, st[1]]     # best path through the letters
        for t in range(1, F):
            for j in range(S):
                c = [(D[t - 1, j], j)] + ([(D[t - 1, j - 1], j - 1)] if j else []) + ([(D[t - 1, j - 2], j - 2)] if j > 1 and st[j] != blank and st[j] != st[j - 2] else []); v, B[t, j] = max(c); D[t, j] = v + lp[t, st[j]]
        j = S - 1 if D[-1, -1] > D[-1, -2] else S - 2; path = [j]
        for t in range(F - 1, 0, -1): j = B[t, j]; path.append(j)
        path = path[::-1]; hop = len(x) / 16000 / F
        for i, w in enumerate(l["words"]):
            at = [t for t, j in enumerate(path) if who[j] == i]
            if at: w["t"] = round(s + at[0] * hop - .02, 3) if i else l["start"]
        for p, q in zip(l["words"], l["words"][1:] + [dict(t=l["end"])]): p["e"] = q["t"]
    f.write_text(json.dumps(T, indent=1)); print(name, [(w["w"], w["t"]) for l in T["lines"] for w in l["words"]])
