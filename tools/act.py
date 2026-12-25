"""Direct the Mariner 1 narration line by line, so the voice acts the story instead of reading it.
  venv-qwen    python tools/act.py design|custom [LINE...]   several takes of each line, acted from the direction below
  venv-chatter python tools/act.py match design|custom [TAKE...]  give every take the narrator's own timbre (acting is kept)
Takes land in models/acting/METHOD/LINE_TAKE.wav. Compare them with tools/measure.py, then list the best in casts.json for tools/join_takes.py."""
import os, sys
from pathlib import Path
here = Path(__file__).parent; root = here.parent
os.environ.setdefault("HF_HOME", str(here / "models/hf"))
acting = here / "models/acting"; NARRATOR = root / "out/voices/round2/qwen_documentary.mp3"
TAKES = 8
WHO = "A man in his forties with a deep, textured, intimate voice, close to the microphone, telling a gripping true story."
# what is said (punctuation is part of the direction) and how it is acted
LINES = [
 ("One missing symbol... helped destroy a NASA rocket.", "Low, dark and ominous, almost a warning. Slow, with a heavy pause after 'symbol'."),
 ("July, 1962. Mariner 1 lifts off for Venus!", "Excited and thrilled, voice rising with wonder and pride as the rocket climbs. Bright, big, energetic."),
 ("Then... its antenna loses the signal.", "Sudden worry. The smile drops out of the voice; tense, a nervous catch in the breath, quieter and unsettled."),
 ("That's okay. The computer is meant to cope.", "Uneasy reassurance, trying to convince himself. Light and quick on the surface, but nervous underneath, not believing it."),
 ("But in the code... one tiny bar above a letter... is missing.", "Hushed dread, nearly a whisper, very slow, as if discovering something terrible. Trembling slightly on 'missing'."),
 ("Now the computer sees problems that aren't there.", "Growing fear, tense and breathy, speaking faster, pitch creeping up."),
 ("So it steers. And steers! The rocket swerves!", "Panic rising with every sentence. Terrified, breathless, fast, voice climbing higher and louder until it nearly cracks on 'swerves'."),
 ("Less than five minutes after launch... they blow it up!", "Shocked and horrified, urgent, voice shaking, a stunned burst on 'blow it up'."),
 ("Over eighteen million dollars...", "Stunned disbelief, drained, slow and quiet, all the energy gone from the voice."),
 ("Gone.", "A quiet, broken, sorrowful near-whisper. One word, falling, with a breath after it."),
 ("Five weeks later... they try again.", "Quiet hope returning, gentle and determined, warming and lifting at the end."),
 ("And Mariner 2 becomes the first spacecraft to fly past another planet!", "Awe and joy, wide-eyed wonder, voice soaring and glowing with pride."),
 ("Check your work. Then check it again.", "Calm, warm and kind, with a small knowing smile, like advice to a friend."),
]
if __name__ == "__main__":
    import numpy as np, soundfile as sf, torch
    mode = sys.argv[1]; rest = sys.argv[2:]
    def save(folder, n, k, a, sr):
        d = acting / folder; d.mkdir(parents=True, exist_ok=True)
        sf.write(d / f"{n:02d}_{k}.wav", np.asarray(a, np.float32).squeeze(), sr)
    if mode in ("design", "custom"):
        from qwen_tts import Qwen3TTSModel
        m = Qwen3TTSModel.from_pretrained(f"Qwen/Qwen3-TTS-12Hz-1.7B-{'VoiceDesign' if mode == 'design' else 'CustomVoice'}", device_map="cuda:0", dtype=torch.bfloat16)
        for n in [int(x) for x in rest] or range(len(LINES)):
            say, how = LINES[n]; torch.manual_seed(100 + n)
            if mode == "design": w, sr = m.generate_voice_design(text=[say] * TAKES, language=["English"] * TAKES, instruct=[f"{WHO} {how}"] * TAKES)
            else: w, sr = m.generate_custom_voice(text=[say] * TAKES, language=["English"] * TAKES, speaker=["Ryan"] * (TAKES // 2) + ["Aiden"] * (TAKES // 2), instruct=[how] * TAKES)
            for k, a in enumerate(w): save(mode, n, k, a, sr)
            print(mode, n, [round(len(a) / sr, 1) for a in w], flush=True)
    if mode == "match":
        from chatterbox.vc import ChatterboxVC
        m = ChatterboxVC.from_pretrained("cuda"); m.set_target_voice(str(NARRATOR))
        for f in sorted(f for f in (acting / rest[0]).glob("*.wav") if not rest[1:] or f.stem in rest[1:]):
            n, k = f.stem.split("_"); torch.manual_seed(1)
            save(rest[0] + "_matched", int(n), int(k), m.generate(str(f)).cpu().numpy(), m.sr)
        print("matched", rest[0], flush=True)
