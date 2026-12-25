"""Contact sheet of a video, a frame every STEP seconds: venv python tools/story_sheet.py VIDEO OUT.png START END STEP [COLS WIDTH]"""
import sys
import av
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]; a, b, step = map(float, sys.argv[3:6]); cols, w = int((sys.argv[6:] or [10])[0]), int((sys.argv[7:] or [216])[0]); h = w * 16 // 9
times = [a + i * step for i in range(int((b - a) / step + 1.001))]; shots = []
with av.open(src) as c:
    v = c.streams.video[0]; v.thread_type = "AUTO"; i = 0
    c.seek(int(max(0, a - 1) / v.time_base), stream=v)
    for f in c.decode(v):
        if i >= len(times): break
        if f.time >= times[i] - .008: shots.append((f.time, f.to_image().resize((w, h)))); i += 1
rows = (len(shots) + cols - 1) // cols; sheet = Image.new("RGB", (cols * w, rows * h))
for n, (t, im) in enumerate(shots):
    d = ImageDraw.Draw(im); d.rectangle((0, 0, 62, 14), fill="black"); d.text((3, 1), f"{t:.2f}", fill="white"); sheet.paste(im, (n % cols * w, n // cols * h))
sheet.save(out)
