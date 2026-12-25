"""Test VoxCPM2 as the narrator: several takes of each line, voice A's timbre cloned, the direction from act.py as style control.
  venv-voxcpm python tools/voxcpm_act.py [LINE...]     takes land in models/acting/voxcpm/LINE_TAKE.wav (default: lines 5-12)
Time and graphics memory per take are written to models/acting/voxcpm.cost.json."""
import json, os, sys, time
from pathlib import Path
here = Path(__file__).parent
os.environ["HF_HOME"] = str(here / "models/hf")
import librosa, numpy as np, soundfile as sf, torch
sys.path.insert(0, str(here))
from act import LINES, NARRATOR, acting
from voxcpm import VoxCPM
TAKES = 8
m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
out = acting / "voxcpm"; out.mkdir(parents=True, exist_ok=True)
costfile = acting / "voxcpm.cost.json"; cost = json.loads(costfile.read_text()) if costfile.exists() else {}
for n in [int(x) for x in sys.argv[1:]] or range(5, 13):
    say, how = LINES[n]
    for k in range(TAKES):
        torch.manual_seed(1000 * n + k); torch.cuda.reset_peak_memory_stats(); start = time.time()
        a = m.generate(text=f"({how}){say}", reference_wav_path=str(NARRATOR), cfg_value=2.0, inference_timesteps=10)
        cost[f"{n:02d}_{k}"] = dict(sec=round(time.time() - start, 1), gb=round(torch.cuda.max_memory_reserved() / 1e9, 1), audio=round(len(a) / m.tts_model.sample_rate, 1))
        a = librosa.resample(np.asarray(a, np.float32), orig_sr=m.tts_model.sample_rate, target_sr=24000)      # the rate voice A is joined at
        sf.write(out / f"{n:02d}_{k}.wav", a, 24000)
    costfile.write_text(json.dumps(cost)); print(n, [cost[f"{n:02d}_{k}"] for k in range(TAKES)], flush=True)
