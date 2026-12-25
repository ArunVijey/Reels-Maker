"""Speak the script in several voices for comparison. Writes ../out/voices/NAME.wav and prints how lively each is."""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
here = Path(__file__).parent
tts = Kokoro(str(here / "models/kokoro-v1.0.onnx"), str(here / "models/voices-v1.0.bin"))
text = "It's two A.M.! The coffee is cold! Go to bed!"

def pitch(a, sr):
    out, n = [], int(sr * .04)
    for j in range(0, len(a) - n, n // 2):
        x = a[j:j + n] * np.hanning(n)
        if np.sqrt((x ** 2).mean()) < .02: continue
        c = np.correlate(x, x, "full")[n - 1:]; lo, hi = sr // 400, sr // 70
        k = lo + c[lo:hi].argmax()
        if c[k] > .45 * c[0]: out.append(sr / k)
    return np.array(out)

for v, sp in [("am_michael", .95), ("am_puck", 1.15), ("am_fenrir", 1.15), ("am_liam", 1.15), ("am_eric", 1.15), ("af_heart", 1.15), ("af_bella", 1.15), ("af_nova", 1.15)]:
    a, sr = tts.create(text, voice=v, speed=sp, lang="en-us")
    a = a / np.abs(a).max() * .9
    sf.write(here.parent / f"out/voices/{v}.wav", a, sr)
    p = 12 * np.log2(pitch(a, sr)); m = np.median(p); p = p[np.abs(p - m) < 11]
    print(f"{v:11s} {len(a)/sr:.2f}s  typical {2**(m/12):.0f} Hz  pitch movement {p.std():.1f} semitones, range {np.percentile(p,95)-np.percentile(p,5):.1f}")
