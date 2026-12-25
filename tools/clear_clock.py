"""Paint over the photo's 7:00 hands in public/clock.png. The reel draws its own, set to 2:00."""
from pathlib import Path
from PIL import Image, ImageDraw
p = Path(__file__).parent.parent / "public/clock.png"
im = Image.open(p); d = ImageDraw.Draw(im); c = (236, 228, 206, 255)
d.ellipse((402-172, 730-172, 402+172, 730+172), fill=c)
d.rectangle((411, 537, 446, 580), fill=c)
d.rectangle((565, 697, 605, 718), fill=c)
im.save(p)
