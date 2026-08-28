"""
Swap the placeholder text mark for the real PRM logo across every page,
and add the favicon set to each <head>. Idempotent — safe to re-run.
"""
import re, glob

LOGO = '''<span class="brand__mark" aria-hidden="true">
        <picture>
          <source type="image/webp" srcset="assets/logo-prm-44.webp 44w, assets/logo-prm-88.webp 88w" sizes="44px">
          <img src="assets/logo-prm-88.png" srcset="assets/logo-prm-44.png 44w, assets/logo-prm-88.png 88w" sizes="44px" alt="">
        </picture>
      </span>'''

FAVICONS = '''<link rel="icon" href="assets/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/favicon-180.png">
'''

for page in sorted(glob.glob("*.html")):
    src = open(page, encoding="utf-8").read()
    original = src

    # 1. Replace the old text mark (only matches the placeholder, not the new markup)
    n_logo = len(re.findall(r'<span class="brand__mark" aria-hidden="true">PRM</span>', src))
    src = src.replace('<span class="brand__mark" aria-hidden="true">PRM</span>', LOGO)

    # 2. Add favicons once, just before the stylesheet link
    if 'rel="icon"' not in src:
        src = src.replace('<link rel="stylesheet" href="css/style.css">',
                          FAVICONS + '<link rel="stylesheet" href="css/style.css">')
        fav = "added"
    else:
        fav = "already present"

    if src != original:
        open(page, "w", encoding="utf-8").write(src)

    print(f"{page:16s} logo marks replaced: {n_logo}   favicons: {fav}")
