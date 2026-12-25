"""Speak each script line, then find when every word starts.
Reads ../script.json, writes ../public/voice_N.wav and ../src/words.json.
Usage: python voice.py [voice_name] [speed]"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel

here = Path(__file__).parent
root = here.parent
voice = sys.argv[1] if len(sys.argv) > 1 else "am_michael"
speed = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0

lines = json.loads((root / "script.json").read_text(encoding="utf8"))
tts = Kokoro(str(here / "models/kokoro-v1.0.onnx"), str(here / "models/voices-v1.0.bin"))
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
out = []

def onset(audio, sr, t):
    """Whisper often marks a word early, during the gap before it.
    Move to the sharpest jump in loudness just after its mark, if there is a clear one."""
    h = sr // 100
    level = np.array([np.sqrt((audio[j:j + h] ** 2).mean()) for j in range(0, len(audio) - h, h)]) + 0.01
    start = max(3, round(t * 100) - 2)
    jumps = {j: level[j:j + 3].mean() / level[j - 3:j].mean() for j in range(start, min(start + 18, len(level) - 3))}
    best = max(jumps, key=jumps.get)
    return best / 100 if jumps[best] > 1.8 else t

for i, line in enumerate(lines):
    audio, sr = tts.create(line["say"], voice=voice, speed=speed, lang="en-us")
    loud = np.where(np.abs(audio) > 0.01)[0]
    audio = audio[max(0, loud[0] - 240): loud[-1] + 2400]
    audio = np.tanh(audio / np.abs(audio).max() * 2) * 0.93  # louder, gently compressed
    sf.write(root / f"public/voice_{i}.wav", audio, sr)
    n = int(len(audio) * 16000 / sr)
    a16 = np.interp(np.linspace(0, len(audio) - 1, n), np.arange(len(audio)), audio).astype(np.float32)
    segs, _ = asr.transcribe(np.pad(a16, (0, 8000)), word_timestamps=True, initial_prompt=line["say"])
    words = [{"w": w.word.strip(), "t": round(float(w.start), 3)} for s in segs for w in s.words]
    for w in words[1:]: w["t"] = round(onset(audio, sr, w["t"]), 3)
    for n in range(len(words) - 2, 0, -1):  # two words on the same jump: the earlier one belongs before it
        if words[n + 1]["t"] - words[n]["t"] < 0.08: words[n]["t"] = round((words[n - 1]["t"] + words[n + 1]["t"]) / 2, 3)
    out.append({"dur": round(len(audio) / sr, 3), "words": words})
    print(i, line["say"], out[-1])
(root / "src/words.json").write_text(json.dumps(out, indent=1), encoding="utf8")
