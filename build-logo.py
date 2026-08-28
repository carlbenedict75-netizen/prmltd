"""
Prepare the PRM logo for web use.

Source is a 5225px transparent PNG with generous empty margin. This trims to
the artwork, exports the sizes the site needs, and produces a favicon set.
Also reports the logo's own colours so the site palette can be checked against them.
"""
from PIL import Image
from collections import Counter
import os

SRC = ("/root/.claude/projects/-home-claude/3cda5b22-f4f4-5d8d-b04f-0556c89f3f2e/"
       "tool-results/project-file-d6c2f943-598a-4ba3-8c2b-474e58459d64-PRM_logo.png")
OUT = "assets"
os.makedirs(OUT, exist_ok=True)

img = Image.open(SRC).convert("RGBA")
print(f"source          {img.size}")

# Trim to the artwork's alpha bounding box
bbox = img.getbbox()
img = img.crop(bbox)
print(f"trimmed         {img.size}  (removed {bbox[0]}px left, {bbox[1]}px top)")

# Pad back to a square so the mark never distorts in a square container
w, h = img.size
side = max(w, h)
square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
square.paste(img, ((side - w) // 2, (side - h) // 2))

# Header mark renders at 44px; footer and larger uses need more
for size in (44, 88, 132, 200, 400):
    r = square.resize((size, size), Image.LANCZOS)
    r.save(f"{OUT}/logo-prm-{size}.png", optimize=True)
    r.save(f"{OUT}/logo-prm-{size}.webp", quality=92, method=6)

# Favicons
for size in (16, 32, 48, 180):
    square.resize((size, size), Image.LANCZOS).save(f"{OUT}/favicon-{size}.png", optimize=True)
square.resize((64, 64), Image.LANCZOS).save(f"{OUT}/favicon.ico",
                                            sizes=[(16, 16), (32, 32), (48, 48)])

print("\nexported:")
for f in sorted(os.listdir(OUT)):
    if f.startswith(("logo-prm", "favicon")):
        print(f"  {f:24s} {os.path.getsize(os.path.join(OUT, f)) / 1024:6.1f} KB")

# ---- Sample the logo's actual colours, ignoring transparent and outline pixels ----
px = square.resize((400, 400), Image.LANCZOS).convert("RGBA")
golds, darks = Counter(), Counter()
for r, g, b, a in px.getdata():
    if a < 200:
        continue
    if r > 120 and g > 80 and b < 90 and r > b:      # gold family
        golds[(r // 8 * 8, g // 8 * 8, b // 8 * 8)] += 1
    elif max(r, g, b) < 110:                          # dark outline family
        darks[(r // 8 * 8, g // 8 * 8, b // 8 * 8)] += 1

def show(name, counter):
    print(f"\n{name}")
    for (r, g, b), n in counter.most_common(4):
        print(f"  #{r:02X}{g:02X}{b:02X}   {n:6d} px")

show("logo gold:", golds)
show("logo outline:", darks)
