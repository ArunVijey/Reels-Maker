"""Cut the subject out of photos/NAME.jpg, make it black and white with a print-dot texture.
Writes ../public/NAME.png.  Usage: python cutout.py NAME [NAME...]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from rembg import new_session, remove

here = Path(__file__).parent
HEIGHT = 1200   # finished subject height in px
CELL = 9        # dot spacing in px
session = None

def halftone(gray):
    h, w = gray.shape
    y, x = np.mgrid[0:h, 0:w]
    a = np.pi / 4
    u = (x * np.cos(a) + y * np.sin(a)) * 2 * np.pi / CELL
    v = (-x * np.sin(a) + y * np.cos(a)) * 2 * np.pi / CELL
    dots = (np.cos(u) + np.cos(v)) / 4 + 0.5
    return np.clip((gray - (1 - dots) * 0.55 - 0.12) * 3.2 + 0.25, 0, 1)

for name in sys.argv[1:]:
    im = Image.open(here / f"photos/{name}.jpg").convert("RGB")
    if name == "moon":               # a circle is cleaner than an AI mask
        g = np.asarray(im.convert("L")).astype(int)
        inner = g.copy(); H, W = g.shape
        inner[:int(H*.125)] = inner[int(H*.88):] = 0; inner[:, :int(W*.1)] = inner[:, int(W*.9):] = 0
        ys, xs = np.where(inner > 60)
        cx, cy = (np.percentile(xs, .1)+np.percentile(xs, 99.9))/2, ys.min()+ (np.percentile(xs, 99.9)-np.percentile(xs, .1))/2
        r = (np.percentile(xs, 99.9)-np.percentile(xs, .1))/2 - 2
        yy, xx = np.mgrid[0:H, 0:W]
        mask = Image.fromarray((np.clip(r - np.hypot(xx-cx, yy-cy), 0, 1)*255).astype("uint8"))
        cut = im.convert("RGBA"); cut.putalpha(mask)
    else:
        session = session or new_session("isnet-general-use")
        cut = remove(im, session=session, post_process_mask=False)
    cut = cut.crop(cut.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
    cut = cut.resize((round(cut.width * HEIGHT / cut.height), HEIGHT), Image.LANCZOS)
    alpha = cut.getchannel("A").filter(ImageFilter.GaussianBlur(1.5)).point(lambda v: max(0, min(255, int((v-110)*4))))
    gray = ImageOps.autocontrast(cut.convert("L"), cutoff=1, mask=alpha.point(lambda v: 255 if v > 200 else 0))
    g = np.asarray(gray.filter(ImageFilter.UnsharpMask(3, 80, 2))) / 255
    t = (0.45 * g + 0.55 * halftone(g))[..., None]
    ink, paper = np.array([24, 21, 18]), np.array([244, 236, 214])
    rgb = (ink + (paper - ink) * t).astype("uint8")
    Image.fromarray(np.dstack([rgb, np.asarray(alpha)])).save(here.parent / f"public/{name}.png")
    print(name, cut.size)
