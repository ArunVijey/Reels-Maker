"""The parking spot story, acted line by line: VoxCPM2 copying speaker p363 (tools/voices/p363.wav), then sped up without changing pitch.
  venv-voxcpm python tools/story_act.py [LINE...] [--extra]     takes land in models/acting/story/LINE_TAKE.wav (lines count from 0)
--extra adds eight more takes (8-15) of the named lines, --from=K sixteen numbered from K (--count=N for another number). Take k uses seed k+1. The lines live in story_lines.py.
  venv-voxcpm python tools/story_act.py pairs [FROM]   very short lines drift to another voice on their own, so these are also acted
together with the line before (models/acting/story_pairs/), for tools/story_split.py to cut apart."""
import os, subprocess, sys, tempfile, time
from pathlib import Path
here = Path(__file__).parent
os.environ["HF_HOME"] = str(here / "models/hf")
import numpy as np, soundfile as sf, torch
sys.path.insert(0, str(here))
from story_lines import LINES, STYLE, PAIRS, TAKES as FOLDER
from voxcpm import VoxCPM
TAKES, SPEED = 8, 1.18
FFMPEG = here.parent / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"
extra = "--extra" in sys.argv
start_at = next((int(x[7:]) for x in sys.argv if x.startswith("--from=")), None)     # sixteen more takes numbered from here
count = next((int(x[8:]) for x in sys.argv if x.startswith("--count=")), 2 * TAKES)
m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
out = here / "models/acting" / FOLDER; out.mkdir(parents=True, exist_ok=True)
raw = Path(tempfile.mkdtemp()) / "raw.wav"
pairs = sys.argv[1:2] == ["pairs"]
if pairs:
    out = here / "models/acting" / f"{FOLDER}_pairs"; out.mkdir(exist_ok=True)
    jobs = [(a, f"{LINES[a][0]} {LINES[b][0]}", STYLE + f"{LINES[a][1][len(STYLE):]}, then {LINES[b][1][len(STYLE):]}") for i, (a, b) in enumerate(PAIRS) if len(sys.argv) < 3 or sys.argv[2].startswith("--") or i >= int(sys.argv[2])]
else: jobs = [(n, *LINES[n]) for n in [int(x) for x in sys.argv[1:] if not x.startswith("--")] or range(len(LINES))]
for n, say, how in jobs:
    start = time.time()
    for k in range(TAKES * extra, TAKES * (2 if extra or pairs else 1)) if start_at is None else range(start_at, start_at + count):
        torch.manual_seed(k + 1)
        a = m.generate(text=f"({how}){say}", reference_wav_path=str(here / "voices/p363.wav"), cfg_value=2.0, inference_timesteps=10)
        sf.write(raw, np.asarray(a, np.float32), m.tts_model.sample_rate)
        subprocess.run([str(FFMPEG), "-y", "-v", "error", "-i", str(raw), "-filter:a", f"atempo={SPEED}", "-c:a", "pcm_s16le", str(out / f"{n:02d}_{k}.wav")], check=True)
    print(n, f"{time.time() - start:.0f}s", flush=True)
