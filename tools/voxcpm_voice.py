"""How close every take sounds to voice A's narrator (1 = same), by Chatterbox's speaker encoder.
  venv-chatter python tools/voxcpm_voice.py     writes models/acting/voxcpm.voice.json, and voice A's own score per line"""
import json, os, sys
from pathlib import Path
here = Path(__file__).parent
os.environ["HF_HOME"] = str(here / "models/hf")
import numpy as np, soundfile as sf, librosa
sys.path.insert(0, str(here))
from act import NARRATOR, acting
from chatterbox.models.voice_encoder import VoiceEncoder
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file
ve = VoiceEncoder(); ve.load_state_dict(load_file(hf_hub_download("ResembleAI/chatterbox", "ve.safetensors"))); ve.eval()
def embed(a, sr):
    e = ve.embeds_from_wavs([librosa.resample(a, orig_sr=sr, target_sr=16000)], sample_rate=16000)[0]
    return e / np.linalg.norm(e)
ref = embed(librosa.load(NARRATOR, sr=16000)[0], 16000)
got = {f.stem: round(float(embed(*sf.read(f, dtype="float32")) @ ref), 3) for f in sorted((acting / "voxcpm").glob("*.wav"))}
a, sr = sf.read(acting / "joined/A_0-12.wav", dtype="float32")
for n, l in enumerate(json.loads((acting / "joined/A_0-12.json").read_text())["lines"]):
    got[f"A{n:02d}"] = round(float(embed(a[int(l["start"] * sr):int(l["end"] * sr)], sr) @ ref), 3)
(acting / "voxcpm.voice.json").write_text(json.dumps(got))
print({k: v for k, v in got.items() if k.startswith("A")})
