"""Speak one line in newer, more expressive local voices. Writes ../out/voices/round2/NAME.wav
Usage: tools/models/venv-qwen/Scripts/python tools/audition_local.py qwen_design|qwen_custom|orpheus
       tools/models/venv-chatter/Scripts/python tools/audition_local.py chatterbox|turbo"""
import os, sys
from pathlib import Path
here = Path(__file__).parent
os.environ["HF_HOME"] = str(here / "models/hf")
import numpy as np, soundfile as sf, torch

TEXT = "Why can't you stop scrolling? In 2006, a designer removed one thing. The bottom of the page. No end... so no reason to leave. Today, he regrets it."
out = here.parent / "out/voices/round2"
out.mkdir(parents=True, exist_ok=True)

def save(name, audio, sr):
    a = np.asarray(audio, dtype=np.float32).squeeze()
    a = a / np.abs(a).max() * .9
    sf.write(out / f"{name}.wav", a, sr)
    print(name, f"{len(a)/sr:.1f}s", flush=True)

def qwen_load(m):
    from qwen_tts import Qwen3TTSModel
    return Qwen3TTSModel.from_pretrained(f"Qwen/Qwen3-TTS-12Hz-1.7B-{m}", device_map="cuda:0", dtype=torch.bfloat16)

def qwen_design():
    m = qwen_load("VoiceDesign")
    for name, who in {
        "qwen_storyteller": "A man in his late twenties with a warm, slightly raspy American voice. He talks like a creator telling a friend something surprising: lively, conversational, natural pauses, real emphasis on the important words. Not an announcer.",
        "qwen_hype": "An energetic young American man, bright and enthusiastic, speaking quickly with big pitch movement, like a popular short-video creator hooking the viewer in the first second. Natural and human, never robotic.",
        "qwen_woman": "A confident American woman in her late twenties, playful and expressive, talking straight to the viewer like a popular short-video creator. Natural rhythm, a small smile in the voice.",
        "qwen_documentary": "A man in his forties with a deep, textured, intimate voice, telling a gripping true story. Dramatic but natural, close to the microphone, with tension building toward the end.",
    }.items():
        torch.manual_seed(7)
        w, sr = m.generate_voice_design(text=TEXT, language="English", instruct=who)
        save(name, w[0], sr)

def qwen_custom():
    m = qwen_load("CustomVoice")
    for s in ("Ryan", "Aiden"):
        torch.manual_seed(7)
        w, sr = m.generate_custom_voice(text=TEXT, language="English", speaker=s, instruct="Lively and conversational, like telling a friend something surprising.")
        save(f"qwen_{s.lower()}", w[0], sr)

def orpheus():
    from transformers import AutoModelForCausalLM, AutoTokenizer
    from snac import SNAC
    repo = "unsloth/orpheus-3b-0.1-ft"  # ungated copy of canopylabs/orpheus-3b-0.1-ft
    tok = AutoTokenizer.from_pretrained(repo)
    m = AutoModelForCausalLM.from_pretrained(repo, dtype=torch.bfloat16).cuda()
    dec = SNAC.from_pretrained("hubertsiuzdak/snac_24khz").eval()
    for v in ("leo", "zac", "tara"):
        torch.manual_seed(7)
        ids = tok(f"{v}: {TEXT}", return_tensors="pt").input_ids
        ids = torch.cat([torch.tensor([[128259]]), ids, torch.tensor([[128009, 128260]])], 1).cuda()
        g = m.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=1600, do_sample=True, temperature=.6, top_p=.9, repetition_penalty=1.1, eos_token_id=128258, pad_token_id=128263)[0]
        start = (g == 128257).nonzero()
        g = g[start[-1].item() + 1:] if len(start) else g[ids.shape[1]:]
        c = [t - 128266 for t in g.tolist() if t >= 128266]
        c = c[:len(c) // 7 * 7]
        a, b, d = [], [], []
        for i in range(0, len(c), 7):
            f = [c[i + k] - 4096 * k for k in range(7)]
            a.append(f[0]); b += [f[1], f[4]]; d += [f[2], f[3], f[5], f[6]]
        codes = [torch.tensor([x]).clamp(0, 4095) for x in (a, b, d)]
        with torch.inference_mode(): save(f"orpheus_{v}", dec.decode(codes).numpy(), 24000)

def chatterbox():
    from chatterbox.tts import ChatterboxTTS
    m = ChatterboxTTS.from_pretrained("cuda")
    torch.manual_seed(7)
    save("chatterbox_lively", m.generate(TEXT, exaggeration=.7, cfg_weight=.35).cpu().numpy(), m.sr)

def turbo():
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    from huggingface_hub import snapshot_download  # their loader insists on a login; the files don't need one
    p = snapshot_download("ResembleAI/chatterbox-turbo", token=False, allow_patterns=["*.safetensors", "*.json", "*.txt", "*.pt", "*.model"])
    m = ChatterboxTurboTTS.from_local(p, "cuda")
    torch.manual_seed(7)
    save("chatterbox_turbo", m.generate(TEXT).cpu().numpy(), m.sr)

{f.__name__: f for f in (qwen_design, qwen_custom, orpheus, chatterbox, turbo)}[sys.argv[1]]()
