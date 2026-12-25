"""Pitch, movement, speed and loudness of every take, in parallel on the processor. venv-chatter python tools/measure.py METHOD... | flat"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np, soundfile as sf, librosa
sys.path.insert(0, str(Path(__file__).parent))
from act import LINES, acting, root
def measure(job):
    key, f, s, e = job; a, sr = sf.read(f, dtype="float32"); a = a[int(s * sr):int(e * sr)] if e else a
    a = librosa.resample(a, orig_sr=sr, target_sr=16000); a, _ = librosa.effects.trim(a, top_db=38)
    f0, ok, _ = librosa.pyin(a, fmin=60, fmax=420, sr=16000, frame_length=1024, hop_length=256); f = f0[ok & ~np.isnan(f0)]
    if len(f) < 4: f = np.ones(2)
    return key, dict(sec=round(len(a) / 16000, 2), pitch=round(float(np.median(f))), top=round(float(np.percentile(f, 95))), range=round(float(12 * np.log2(np.percentile(f, 95) / np.percentile(f, 5))), 1), db=round(float(20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-6)), 1))
if __name__ == "__main__":
    for name in sys.argv[1:]:
        if name == "flat":
            T = json.loads((root / "src/niche/timing.json").read_text())["mistake"]["scenes"]; f = str(root / "public/reels/mistake.wav"); ends = [s["start"] for s in T[1:]] + [37]
            jobs = [(str(n), f, s["start"], e) for n, (s, e) in enumerate(zip(T, ends))]
        else: jobs = [(p.stem, str(p), 0, 0) for p in sorted((acting / name).glob("*.wav"))]
        with ProcessPoolExecutor(8) as pool: res = dict(pool.map(measure, jobs))
        (acting / f"{name}.pitch.json").write_text(json.dumps(res)); print("==", name)
        for k, r in res.items(): print(k, *[f"{q}={v}" for q, v in r.items()])
