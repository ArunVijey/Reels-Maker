"""Print-dot cutouts for the niche reels, two inks each. Writes ../public/assets/NAME.png
Usage: python assets.py [NAME...]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

here = Path(__file__).parent
out = here.parent / "public/assets"; out.mkdir(parents=True, exist_ok=True)
CELL = 10
NAVY, GREEN, MAROON, GRAPHITE = (20, 30, 82), (14, 44, 34), (84, 14, 50), (30, 29, 36)
WHITE = (255, 255, 255)
# name: ink, how to cut it out, crop (fractions l t r b), finished height
SPEC = {
    "phone": (NAVY, "ai", (0, .08, 1, 1), 1500),
    "rocket": (GREEN, "scene", (.12, .06, .88, 1), 1700),
    "mariner2": (GREEN, "ai", (.18, 0, .86, .95), 1300),
    "venus": (GREEN, "disc", None, 1100),
    "bubbles": (MAROON, "scene", (0, .15, 1, 1), 1300),
    "curtain": (MAROON, "scene", (0, 0, .92, .92), 1300),
    "computer_green": (GREEN, "scene", (.12, .1, 1, 1), 1300),
    "greenhouse": (MAROON, "scene", (0, 0, 1, 1), 1300),
    "computer": (MAROON, "scene", (.12, .1, 1, 1), 1300),
    "box": (MAROON, "ai", (.05, .15, .95, .92), 1000),
    "cake": (GRAPHITE, "ai", (.31, .44, .87, 1), 1000),
}
# hand-drawn help where the AI mask misses something (fractions of the cropped photo)
ADD = {"mariner2": [(.585,.6),(.655,.575),(.835,.93),(.77,.955)]}
PLATE = {"cake": (.045,.36,.955,.985)}
session = None

def dots(g):
    h, w = g.shape; y, x = np.mgrid[0:h, 0:w]; k = 2 * np.pi / CELL * np.sqrt(.5)
    d = (np.cos((x + y) * k) + np.cos((y - x) * k)) / 4 + .5
    return np.clip((g - (1 - d) * .62 - .1) * 3.4 + .25, 0, 1)

for name in sys.argv[1:] or SPEC:
    ink, how, crop, height = SPEC[name]
    im = Image.open(here / f"photos/{name.split("_")[0]}.jpg").convert("RGB")
    if crop:
        W, H = im.size; im = im.crop((int(crop[0]*W), int(crop[1]*H), int(crop[2]*W), int(crop[3]*H)))
    if how == "disc":   # one planet on black
        im = im.crop((0, 0, int(im.width * .47), im.height)); g = np.asarray(im.convert("L")).astype(int)
        ys, xs = np.where(g > 40); r = (np.percentile(ys, 99.95) - np.percentile(ys, .05)) / 2 - 2
        cx, cy = np.percentile(xs, .05) + r, (np.percentile(ys, 99.95) + np.percentile(ys, .05)) / 2
        yy, xx = np.mgrid[0:g.shape[0], 0:g.shape[1]]
        im.putalpha(Image.fromarray((np.clip(r - np.hypot(xx-cx, yy-cy), 0, 1) * 255).astype("uint8")))
    elif how == "ai":
        from rembg import new_session, remove
        session = session or new_session("isnet-general-use")
        W, H = im.size; px = lambda pts: [(x * W, y * H) for x, y in pts]
        if name == "phone":   # no brand name; keep the skin as its own layer so it can sit over our screen
            c = np.asarray(im).astype(int); warm = (c[..., 0] > c[..., 2] + 28) & (c[..., 0] > 70)
            skin = Image.fromarray((warm * 255).astype("uint8")).filter(ImageFilter.MedianFilter(9))
            ImageDraw.Draw(im).polygon(px([(.40,.105),(.60,.085),(.60,.125),(.40,.145)]), fill=(236, 234, 238))
        full = im
        cut_mask = remove(im, session=session, only_mask=True)
        if name in ADD: ImageDraw.Draw(cut_mask).polygon(px(ADD[name]), fill=255)
        if name in PLATE: ImageDraw.Draw(cut_mask).rectangle((0, H * .66, W, H), fill=0); ImageDraw.Draw(cut_mask).ellipse([v * (W, H)[i % 2] for i, v in enumerate(PLATE[name])], fill=255)
        im = full.convert("RGBA"); im.putalpha(cut_mask)
    im = im.convert("RGBA")
    box = im.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()
    im = im.crop(box)
    im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    a = im.getchannel("A")
    if how == "ai": a = a.filter(ImageFilter.GaussianBlur(1.5)).point(lambda v: max(0, min(255, int((v - 110) * 4))))
    gray = ImageOps.autocontrast(im.convert("L"), cutoff=1, mask=a.point(lambda v: 255 if v > 200 else 0))
    g = np.asarray(gray.filter(ImageFilter.UnsharpMask(4, 90, 2))) / 255
    g = g ** (.75 if name in ("bubbles", "rocket", "mariner2") else 1)
    t = (.25 * g + .75 * dots(g))[..., None]
    rgb = np.array(ink) + (np.array(WHITE) - np.array(ink)) * t
    Image.fromarray(np.dstack([rgb.astype("uint8"), np.asarray(a)])).save(out / f"{name}.png")
    if name == "phone":
        k = np.asarray(skin.crop(box).resize(im.size, Image.LANCZOS)).copy()
        h_, w_ = k.shape; k[:int(.485*h_), int(.33*w_):] = 0; k[:int(.655*h_), int(.33*w_):int(.42*w_)] = 0; k[int(.485*h_):, int(.905*w_):] = 0
        Image.fromarray(np.dstack([rgb.astype("uint8"), np.minimum(np.asarray(a), k)])).save(out / "phone_hand.png")
    print(name, im.size, flush=True)
