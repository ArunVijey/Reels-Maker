"""Measure the voice clips so the editor's timeline can draw their real waveform. Writes ../src/peaks.json."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
root = Path(__file__).parent.parent
out = []
for i in range(len(json.loads((root / "script.json").read_text(encoding="utf8")))):
    a, sr = sf.read(root / f"public/voice_{i}.wav"); h = sr // 60
    out.append([round(float(np.abs(a[j:j + h]).max()), 2) for j in range(0, len(a), h)])
(root / "src/peaks.json").write_text(json.dumps(out), encoding="utf8")
