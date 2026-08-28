"""
Compose the Open Graph / social share card (1200x630).

This is what LinkedIn, WhatsApp, Slack and email clients render when the site
is shared — for a site whose job is credibility with investors, a bare URL is
a wasted impression.

Uses the real brand fonts (Sora for headings, Inter for body) and the PRM logo.
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

OUT = "assets"
W, H = 1200, 630
NAVY, AMBER, WHITE = (10, 31, 51), (217, 140, 61), (255, 255, 255)

SORA = "/tmp/Sora.ttf"
INTER_R = "/tmp/inter/extras/ttf/Inter-Regular.ttf"
INTER_M = "/tmp/inter/extras/ttf/Inter-Medium.ttf"


def sora(size, weight=700):
    f = ImageFont.truetype(SORA, size)
    try:
        f.set_variation_by_axes([weight])       # Sora ships as a variable font
    except Exception:
        pass
    return f


# ---- Background: refinery photo, cropped to card ratio ----
src = Image.open(f"{OUT}/hero-2-night-1920.jpg").convert("RGB")
scale = max(W / src.width, H / src.height)
src = src.resize((round(src.width * scale), round(src.height * scale)), Image.LANCZOS)
left = (src.width - W) // 2
card = src.crop((left, (src.height - H) // 2, left + W, (src.height - H) // 2 + H))

# ---- Scrim: dense on the left where the text sits, opening to the right ----
scrim = Image.new("RGBA", (W, H))
sd = ImageDraw.Draw(scrim)
for x in range(W):
    t = x / W
    a = int(242 - 150 * min(1, t * 1.35))       # 0.95 -> ~0.36 alpha
    sd.line([(x, 0), (x, H)], fill=NAVY + (a,))
card = Image.alpha_composite(card.convert("RGBA"), scrim)

# Bottom anchor so the strapline stays legible
bottom = Image.new("RGBA", (W, H))
bd = ImageDraw.Draw(bottom)
for y in range(H):
    t = y / H
    bd.line([(0, y), (W, y)], fill=NAVY + (int(150 * max(0, (t - 0.45) / 0.55) ** 1.5),))
card = Image.alpha_composite(card, bottom).convert("RGB")

d = ImageDraw.Draw(card)
M = 72   # margin

# ---- Logo ----
logo = Image.open(f"{OUT}/logo-prm-400.png").convert("RGBA")
LS = 132
logo = logo.resize((LS, LS), Image.LANCZOS)
glow = Image.new("RGBA", (LS + 16, LS + 16), (0, 0, 0, 0))
glow.paste(logo, (8, 8), logo)
card.paste(glow.filter(ImageFilter.GaussianBlur(5)), (M - 8, M - 8), glow.filter(ImageFilter.GaussianBlur(5)))
card.paste(logo, (M, M), logo)

# ---- Eyebrow ----
eb = ImageFont.truetype(INTER_M, 19)
d.text((M + LS + 26, M + 34), "PETROCHEMICAL REFINERY", font=eb, fill=(232, 172, 108))
d.text((M + LS + 26, M + 64), "& MARKETING LTD", font=eb, fill=(232, 172, 108))

# ---- Headline ----
y = M + LS + 78
for line in ["Building Ghana's", "Refining Capacity"]:
    d.text((M, y), line, font=sora(66, 700), fill=WHITE)
    y += 80

# ---- Rule ----
y += 18
d.rectangle([M, y, M + 92, y + 4], fill=AMBER)

# ---- Facts ----
y += 34
fact = ImageFont.truetype(INTER_R, 25)
d.text((M, y), "900,000 bpd  ·  Three refineries  ·  Free Zones Authority of Ghana",
       font=fact, fill=(206, 219, 230))

# ---- Domain, bottom right ----
dom = ImageFont.truetype(INTER_M, 22)
w = d.textlength("www.prmltd.org", font=dom)
d.text((W - M - w, H - M - 16), "www.prmltd.org", font=dom, fill=(150, 172, 192))

card.save(f"{OUT}/social-card.jpg", quality=90, optimize=True)
card.resize((600, 315), Image.LANCZOS).save(f"{OUT}/social-card-small.jpg", quality=88, optimize=True)

print(f"social-card.jpg      {W}x{H}  {os.path.getsize(f'{OUT}/social-card.jpg')/1024:.0f} KB")
print(f"social-card-small.jpg 600x315  {os.path.getsize(f'{OUT}/social-card-small.jpg')/1024:.0f} KB")
