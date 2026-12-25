"""Put pictures side by side: python tools/sheet.py OUT.jpg WIDTH a.png b.png ..."""
import sys
from PIL import Image
o, w, *f = sys.argv[1:]; w = int(w); im = [Image.open(x).convert("RGB") for x in f]; im = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in im]
s = Image.new("RGB", (w * len(im) + 6 * (len(im) - 1), max(i.height for i in im)), "#444"); [s.paste(i, (k * (w + 6), 0)) for k, i in enumerate(im)]; s.save(o, quality=92)
