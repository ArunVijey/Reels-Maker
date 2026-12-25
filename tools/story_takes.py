"""Measured evidence for every story take, to choose from: are the words right, is the ending whole, is it still the same speaker
(Chatterbox voice encoder against the approved sample, tools/voices/p363-approved.wav), and how is it said.
  venv         python tools/join_takes.py listen story     first: what is heard in each take
  venv-chatter python tools/story_takes.py                 then: speaker score, pitch, range, loudness, pace, endings. Writes models/acting/story.pick.json"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np, soundfile as sf
here = Path(__file__).parent; sys.path.insert(0, str(here))
from act import acting
from story_lines import LINES, TAKES, ends, norm
def speaker(files):
    """How much each file sounds like the approved sample (cosine of voiceprints; the same speaker is about 0.85 and up)."""
    import librosa
    from safetensors.torch import load_file
    from chatterbox.models.voice_encoder import VoiceEncoder
    ve = VoiceEncoder(); ve.load_state_dict(load_file(next((here / "models/hf/hub/models--ResembleAI--chatterbox").rglob("ve.safetensors")))); ve.eval()
    def emb(f): v = ve.embeds_from_wavs([librosa.load(f, sr=16000)[0]], sample_rate=16000)[0]; return v / np.linalg.norm(v)
    want = emb(here / "voices/p363-approved.wav")
    return [round(float(emb(f) @ want), 3) for f in files]
def voice(a, sr):
    """Pitch, pitch range and loudness as in measure.py, but with the rumble under 75 Hz taken out first (it reads as a false low pitch)."""
    import librosa
    from scipy.signal import butter, sosfiltfilt
    x = librosa.resample(sosfiltfilt(butter(4, 75, "highpass", fs=sr, output="sos"), a).astype(np.float32), orig_sr=sr, target_sr=16000); x, _ = librosa.effects.trim(x, top_db=38)
    f0, ok, _ = librosa.pyin(x, fmin=70, fmax=420, sr=16000, frame_length=1024, hop_length=256); f = f0[ok & ~np.isnan(f0)]; f = f if len(f) > 3 else np.full(2, np.nan)
    return dict(pitch=round(float(np.nan_to_num(np.median(f)))), top=round(float(np.nan_to_num(np.percentile(f, 95)))), range=round(float(np.nan_to_num(12 * np.log2(np.percentile(f, 95) / np.percentile(f, 5)))), 1), db=round(float(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6)), 1))
def check(f):
    n = int(f.stem.split("_")[0]); a, sr = sf.read(f, dtype="float32"); r = voice(a, sr)
    h = sr // 100; lv = np.array([np.sqrt((a[i:i + h] ** 2).mean()) for i in range(0, len(a) - h + 1, h)]); loud = ends(lv)
    r["tail"] = round(float((len(lv) - 1 - loud[-1]) / 100), 2)                              # quiet after the last sound; 0 means it may be cut off
    r["end_db"] = round(float(20 * np.log10(np.sqrt((a[-3 * h:] ** 2).mean()) / lv.max() + 1e-9)), 1)      # last 30 ms against the loudest moment
    q = np.r_[0, (lv[loud[0]:loud[-1]] < lv.max() * .035).astype(int), 0]; d = np.diff(q); r["pause"] = round(float(max(np.flatnonzero(d == -1) - np.flatnonzero(d == 1), default=0) / 100), 2)
    r["clip"] = int((np.abs(a) > .99).sum()); r["span"] = round(float((loud[-1] - loud[0]) / 100), 2)
    low = np.r_[0, (lv[loud[0]:loud[-1]] < lv.max() * .05).astype(int), 0]; e = np.diff(low); runs = np.flatnonzero(e == -1) - np.flatnonzero(e == 1)
    r["wpm"] = round(60 * len(LINES[n][0].split()) / max(.1, r["span"] - sum(max(0, int(x) - 20) for x in runs) / 100))     # as story_join.py cuts it: pauses capped at 0.2 s
    return f.stem, r
if __name__ == "__main__":
    heard = json.loads((acting / f"{TAKES}.heard.json").read_text())
    with ProcessPoolExecutor(8) as p: res = dict(p.map(check, sorted((acting / TAKES).glob("*.wav"))))
    for k, s in zip(res, speaker([acting / TAKES / f"{k}.wav" for k in res])): res[k]["spk"] = s
    for k, r in res.items():
        want = [norm(w) for w in LINES[int(k[:2])][0].split()]; got = [norm(w[0]) for w in heard[k]]
        r["ok"] = "".join(want) == "".join(got); r["heard"] = " ".join(w[0] for w in heard[k])
    (acting / f"{TAKES}.pick.json").write_text(json.dumps(res, indent=0))
    for k, r in res.items():
        print(k, "OK " if r["ok"] else "BAD", f"pitch={r['pitch']} top={r['top']} range={r['range']} db={r['db']} spk={r['spk']} wpm={r['wpm']} span={r['span']} tail={r['tail']} end={r['end_db']} pause={r['pause']} clip={r['clip']}", "" if r["ok"] else r["heard"])
