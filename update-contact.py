"""
Apply the client-confirmed contact details across every page.

The executive summary (May 2024) and the client's 28 Aug 2026 message disagree
on three values. The client's message is treated as authoritative.

  digital address   Gz-017-6847        ->  GZ-017-5847
  P.O. Box          CT 5590            ->  CT9950
  telephone         +233 555 612 217   ->  +233 303 975 158
  street            (none given)       ->  S8, Tsui Bleoo Bush Road

Idempotent — safe to re-run.
"""
import glob, re

OLD_ADDRESS_BLOCK = ("<span>S8, Gz-017-6847<br>P.O. Box CT 5590, Cantonments"
                     "<br>Accra, Ghana</span>")
NEW_ADDRESS_BLOCK = ("<span>S8, Tsui Bleoo Bush Road<br>Digital Address: GZ-017-5847"
                     "<br>P.O. Box CT9950<br>Cantonments, Accra, Ghana</span>")

REPLACEMENTS = [
    # Footer address block
    (OLD_ADDRESS_BLOCK, NEW_ADDRESS_BLOCK),
    # Telephone — link target and visible text
    ('href="tel:+233555612217"', 'href="tel:+233303975158"'),
    ('+233 555 612 217', '+233 303 975 158'),
    # Any stray references to the superseded values
    ('Gz-017-6847', 'GZ-017-5847'),
    ('CT 5590', 'CT9950'),
]

total = {}
for page in sorted(glob.glob("*.html")):
    src = open(page, encoding="utf-8").read()
    original = src
    counts = []
    for old, new in REPLACEMENTS:
        n = src.count(old)
        if n:
            src = src.replace(old, new)
            counts.append(f"{old[:28]}×{n}")
    if src != original:
        open(page, "w", encoding="utf-8").write(src)
    total[page] = counts

for page, counts in total.items():
    print(f"{page:26s} {', '.join(counts) if counts else 'no change needed'}")

# Sanity: no page should still carry a superseded value
print("\nresidual check:")
stale = ["+233 555 612 217", "Gz-017-6847", "CT 5590", "tel:+233555612217"]
clean = True
for page in sorted(glob.glob("*.html")):
    src = open(page, encoding="utf-8").read()
    for s in stale:
        if s in src:
            print(f"  STALE  {page}: {s}")
            clean = False
print("  all pages clean" if clean else "  ^ fix the above")
