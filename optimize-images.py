"""
Prepare the hero slider images for web delivery.

Source photos are 4–12 MB each at up to 6000px wide. For each we emit
two widths (1920 desktop / 1080 mobile) in both WebP and JPEG, so the
browser downloads the smallest file it can actually use.
"""
from PIL import Image, ImageEnhance
import os

SRC = "/root/.claude/uploads/3cda5b22-f4f4-5d8d-b04f-0556c89f3f2e/"
OUT = "assets"
os.makedirs(OUT, exist_ok=True)

# (source file, output slug, slight exposure tweak to harmonise the set)
SLIDES = [
    ("a9db0d4f-portraitengineersworkhoursjobsite.jpg", "hero-1-engineer",   1.00),
    ("999c8004-pilmokangH72SCCTZPE8unsplash.jpg",      "hero-2-night",      1.00),
    ("671b5972-jakubpabisTEG70TAgf4unsplash.jpg",      "hero-3-plant",      0.92),  # bright daylight, pull down
    ("bbc3aec6-tasosmansourNRfNe4ys_bMunsplash.jpg",   "hero-4-flare",      1.04),  # very dark, lift slightly
]

WIDTHS = [1920, 1080]
total_in = total_out = 0

for fname, slug, exposure in SLIDES:
    path = os.path.join(SRC, fname)
    total_in += os.path.getsize(path)
    img = Image.open(path).convert("RGB")

    if exposure != 1.0:
        img = ImageEnhance.Brightness(img).enhance(exposure)

    for w in WIDTHS:
        h = round(img.height * w / img.width)
        resized = img.resize((w, h), Image.LANCZOS)

        jpg = f"{OUT}/{slug}-{w}.jpg"
        webp = f"{OUT}/{slug}-{w}.webp"
        resized.save(jpg, "JPEG", quality=78, optimize=True, progressive=True)
        resized.save(webp, "WEBP", quality=72, method=6)

        for p in (jpg, webp):
            total_out += os.path.getsize(p)
            print(f"  {p:42s} {resized.size[0]}x{resized.size[1]}  {os.path.getsize(p)/1024:7.0f} KB")

print(f"\nsource total : {total_in/1e6:6.1f} MB")
print(f"output total : {total_out/1e6:6.1f} MB across {len(SLIDES)*len(WIDTHS)*2} files")
print(f"per-slide desktop WebP payload: "
      f"{sum(os.path.getsize(f'{OUT}/{s}-1920.webp') for _, s, _ in SLIDES)/1e6:.2f} MB for all four")
