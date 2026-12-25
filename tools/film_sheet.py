"""Lay a video out as one picture: python tools/film_sheet.py VIDEO OUT.jpg [FRAMES_PER_SECOND] [START] [END]"""
import glob, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image
v, o, *r = sys.argv[1:]; v = str(Path(v).resolve()); fps, a, b = [float(x) for x in (r + ["3", "0", "999"][len(r):])]
exe = glob.glob(str(Path(__file__).parent.parent / "node_modules/@remotion/compositor-*/ffmpeg*"))[0]; W = 11
with tempfile.TemporaryDirectory() as d:
    subprocess.run([exe, "-y", "-v", "error", "-ss", str(a), "-t", str(b - a), "-i", v, "-r", str(fps), d + "/%04d.png"], check=True, cwd=Path(exe).parent)
    q = [Image.open(x).convert("RGB").resize((270, 480), Image.LANCZOS) for x in sorted(glob.glob(d + "/*.png"))]; w, h = q[0].size; s = Image.new("RGB", (W * (w + 3), -(-len(q) // W) * (h + 3)), "#444"); [s.paste(i, ((k % W) * (w + 3), (k // W) * (h + 3))) for k, i in enumerate(q)]; s.save(o, quality=88); print(len(q), "frames")
