"""
Leadership portrait pipeline.

For each source photo: detect the face, crop a square framed to headshot
proportions, apply the agreed "harmonised" treatment (slightly desaturated,
even contrast, soft navy vignette so mismatched backgrounds recede), then
emit 200px and 400px WebP + JPEG.

When better source photos arrive, drop them in SRC, update PEOPLE, and re-run.
Reports the upscale factor for each so quality problems stay visible.
"""
import cv2, os
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

SRC = "/root/.claude/uploads/3cda5b22-f4f4-5d8d-b04f-0556c89f3f2e/"
OUT = "assets"
NAVY = (10, 31, 51)

PEOPLE = [
    ("8a8e7b8d-Amb._Prof._Dean_Roberts_Jr.jpeg", "leader-roberts"),
    ("42fac7d9-Alan_Robert_Brittain.jpeg",       "leader-brittain"),
    ("e3db2073-Bishop_Dr._Abraham_Nortey.jpeg",  "leader-nortey"),
    # ("koos-vlaar.jpg", "leader-vlaar"),   <- add when the photo arrives
]

cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


def harmonise(im):
    """Desaturate slightly, even out contrast, add a soft navy vignette."""
    im = ImageEnhance.Color(im).enhance(0.72)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = ImageEnhance.Brightness(im).enhance(1.02)

    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    for i in range(60):
        t = i / 60
        r = int(w * (0.78 - t * 0.28))
        d.ellipse([w // 2 - r, h // 2 - r, w // 2 + r, h // 2 + r],
                  fill=255 - int(150 * (t ** 2.2)))
    mask = mask.filter(ImageFilter.GaussianBlur(w * 0.06))
    return Image.composite(im, Image.blend(im, Image.new("RGB", (w, h), NAVY), 0.55), mask)


def face_square(path):
    """Return crop box (x, y, side) framed on the largest detected face."""
    img = cv2.imread(path)
    h, w = img.shape[:2]
    faces = cascade.detectMultiScale(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY),
                                     scaleFactor=1.08, minNeighbors=5, minSize=(24, 24))
    if len(faces):
        fx, fy, fw, fh = max(faces, key=lambda f: f[2] * f[3])
    else:  # fall back to the upper-centre third
        side = min(w, h) // 3
        fx, fy, fw, fh = w // 2 - side // 2, int(h * 0.32) - side // 2, side, side

    side = int(fw * 2.6)
    cx, cy = fx + fw // 2, fy + fh // 2
    x = max(0, min(cx - side // 2, w - 1))
    y = max(0, min(cy - int(side * 0.38), h - 1))
    return x, y, min(side, w - x, h - y)


os.makedirs(OUT, exist_ok=True)
print(f"{'slug':20s} {'source':12s} {'crop':11s} {'400px upscale':>14s}  note")
print("-" * 78)

for fname, slug in PEOPLE:
    path = os.path.join(SRC, fname)
    if not os.path.exists(path):
        print(f"{slug:20s} MISSING SOURCE — skipped")
        continue

    x, y, side = face_square(path)
    crop = Image.open(path).convert("RGB").crop((x, y, x + side, y + side))
    treated = harmonise(crop)

    for size in (400, 200):
        r = treated.resize((size, size), Image.LANCZOS)
        r.save(f"{OUT}/{slug}-{size}.jpg", "JPEG", quality=87, optimize=True)
        r.save(f"{OUT}/{slug}-{size}.webp", "WEBP", quality=82, method=6)

    up = 400 / side
    note = ("fine" if up <= 1.0 else
            "mild upscale" if up <= 1.5 else
            "visibly soft — replace when possible" if up <= 2.2 else
            "TOO LOW-RES — replace")
    src_size = Image.open(path).size
    print(f"{slug:20s} {f'{src_size[0]}x{src_size[1]}':12s} {f'{side}x{side}':11s} {up:13.2f}x  {note}")

# Clean up intermediate files from the earlier treatment comparison
for f in os.listdir(OUT):
    if "harmonised" in f:
        os.remove(os.path.join(OUT, f))
