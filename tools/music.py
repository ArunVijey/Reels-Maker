"""Music beds for the niche reels, made locally with ACE-Step 1.5 (MIT licence).
  venv-music python tools/music.py make [ID...]    three takes each, in models/takes
  venv-music python tools/music.py pick [ID...]    keep the take with the steadiest beat, start it on a downbeat
Writes ../public/music/ID.wav and ../src/niche/music.json"""
import json, os, sys
from pathlib import Path
here = Path(__file__).parent; root = here.parent
os.environ.setdefault("HF_HOME", str(here / "models/hf"))
import numpy as np, soundfile as sf
takes = here / "models/takes"; takes.mkdir(parents=True, exist_ok=True); (root / "public/music").mkdir(exist_ok=True)
BASE = "instrumental, no vocals, cinematic documentary underscore, modern, polished, wide stereo, starts immediately, "
BEDS = {
    "hook": (104, "C minor", BASE + "dark minimal electronic, pulsing analog synth bass arpeggio, ticking hi-hats, deep sub bass hits, tense plucked melody, hypnotic, steadily building"),
    "mistake": (96, "D minor", BASE + "suspense thriller, ticking clock percussion, low staccato strings ostinato, deep cinematic drums, brooding piano notes, rising tension, space mission mood"),
    "history": (108, "A minor", BASE + "curious and playful mystery, pizzicato strings, muted piano, upright bass, soft finger snaps and light percussion, quirky storytelling, gently building"),
    "ai": (100, "E minor", BASE + "sleek technology mystery, glassy synth plucks, deep sub bass, crisp minimal trap percussion, dark ambient pads, intelligent and tense, building"),
}
ids = [a for a in sys.argv[2:] if a in BEDS] or list(BEDS)
if sys.argv[1] == "make":
    import torch
    from diffusers import AceStepPipeline
    pipe = AceStepPipeline.from_pretrained("ACE-Music/acestep-v15-xl-turbo-diffusers", torch_dtype=torch.bfloat16)
    pipe.enable_model_cpu_offload(); pipe.vae.enable_tiling()
    import inspect; have = inspect.signature(pipe.__call__).parameters
    for i in ids:
        bpm, key, prompt = BEDS[i]
        extra = {k: v for k, v in {"bpm": bpm, "keyscale": key, "timesignature": "4", "vocal_language": "unknown"}.items() if k in have}
        for seed in range(3):
            a = pipe(prompt=f"{prompt}, {bpm} bpm, {key}", lyrics="[Instrumental]", audio_duration=56.0, generator=torch.Generator("cuda").manual_seed(seed + 11), **extra).audios[0]
            sf.write(takes / f"music_{i}_{seed}.wav", a.T.cpu().float().numpy(), pipe.sample_rate); print(i, seed, tuple(a.shape), extra, flush=True)
else:
    import librosa
    f = root / "src/niche/music.json"; grid = json.loads(f.read_text()) if f.exists() else {}
    for i in ids:
        bpm = BEDS[i][0]; best = None
        for p in sorted(takes.glob(f"music_{i}_*.wav")):
            a, sr = sf.read(p, dtype="float32"); mono = librosa.resample(a.mean(1), orig_sr=sr, target_sr=22050)
            env = librosa.onset.onset_strength(y=mono, sr=22050, hop_length=256); fr = 22050 / 256
            # the tempo and starting point whose beats collect the most onsets
            def score(b, ph): idx = np.round((ph + np.arange(0, len(env) / fr - ph - .1, 60 / b)) * fr).astype(int); idx = idx[idx < len(env)]; return env[idx].mean()
            top = max(((score(b, ph), b, ph) for b in np.arange(bpm - 4, bpm + 4.01, .1) for ph in np.arange(0, 60 / b, .012)))
            strength = top[0] / env.mean()
            rms = librosa.feature.rms(y=mono)[0]; third = len(rms) // 3
            quiet = float((rms[: third * 2] < .08 * rms.max()).mean())
            print(f"{p.name}: {top[1]:.1f} bpm, beat strength {strength:.2f}, quiet {quiet:.0%}, loudness by third", [round(float(rms[k * third:(k + 1) * third].mean()), 3) for k in range(3)], flush=True)
            if best is None or strength - quiet * 3 > best[0]: best = (strength - quiet * 3, p, top[1], top[2], a, sr)
        _, p, b, ph, a, sr = best
        a = a[int(ph * sr):][: 45 * sr]; a = np.tanh(a * .14 / np.sqrt((a[: 40 * sr] ** 2).mean())); n = int(.01 * sr); a[:n] *= np.linspace(0, 1, n)[:, None]
        sf.write(root / f"public/music/{i}.wav", a, sr, subtype="PCM_16"); grid[i] = {"bpm": round(float(b), 2)}
        print("->", i, p.name, grid[i], f"{len(a)/sr:.1f}s", flush=True)
    f.write_text(json.dumps(grid, indent=1))
