"""
Build a deployable copy of the site in docs/, which GitHub Pages can serve
directly from the main branch.

The working files carry visible amber flags marking copy that is still awaiting
confirmation. Those flags are deliberate — they exist so unverified content
cannot reach the public unnoticed. This script strips them, but only once the
underlying content is actually resolved.

It REFUSES to build while any of these remain:
  - blocks of placeholder biography (.tag-sample)
  - the unconfigured contact-form endpoint
  - bracketed values in the privacy policy

Run with --staging to build anyway for internal review. That build keeps the
flags visible and ships a robots.txt that blocks search engines, so a half-
finished site cannot get indexed.

    python3 prepare-release.py             # production build (gated)
    python3 prepare-release.py --staging   # review build (flags kept, noindex)
"""
import os, re, shutil, sys

SRC = "."
OUT = "docs"   # GitHub Pages can serve directly from /docs on the main branch
STAGING = "--staging" in sys.argv

SITE_FILES = ["index.html", "about.html", "service.html", "contact.html",
              "privacy.html", "404.html", "robots.txt", "sitemap.xml"]
SITE_DIRS = ["css", "js", "assets"]
EXTRA = ["CNAME"]   # custom domain, must sit inside the published folder

# NOTE: SITE_FILES/SITE_DIRS are an allowlist, so internal notes, the executive
# summary and .htaccess (Apache-only, useless on GitHub Pages) are excluded by
# construction. .gitignore keeps the first two out of version control as well.

blockers = []

# ---------------------------------------------------------------- gate checks
for page in ["index.html", "about.html", "service.html", "contact.html", "privacy.html"]:
    src = open(page, encoding="utf-8").read()

    n_sample = len(re.findall(r'class="tag-sample"', src))
    if n_sample:
        blockers.append(f"{page}: {n_sample} block(s) of placeholder biography still marked SAMPLE")

    n_flags = len(re.findall(r'class="draft-flag', src))
    if n_flags and not STAGING:
        blockers.append(f"{page}: {n_flags} unresolved draft flag(s)")

    if "FORM_ENDPOINT_HERE" in src:
        blockers.append(f"{page}: contact form endpoint is not configured")

    for br in re.findall(r"\[([a-z][^\]]{4,60})\]", src):
        blockers.append(f"{page}: unfilled placeholder “[{br}]”")

if blockers and not STAGING:
    print("Release build refused. Resolve these first:\n")
    for b in dict.fromkeys(blockers):
        print(f"  - {b}")
    print("\nTo build a review copy anyway (flags kept, search engines blocked):")
    print("  python3 prepare-release.py --staging")
    sys.exit(1)

# ---------------------------------------------------------------- build
if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)

for f in SITE_FILES:
    if os.path.exists(f):
        shutil.copy2(f, os.path.join(OUT, f))
for d in SITE_DIRS:
    if os.path.isdir(d):
        shutil.copytree(d, os.path.join(OUT, d))
for f in EXTRA:
    if os.path.exists(f):
        shutil.copy2(f, os.path.join(OUT, f))

# Drop the dev-only placeholder image if it is still around
stray = os.path.join(OUT, "assets", "placeholder-facility.jpg")
if os.path.exists(stray):
    os.remove(stray)

removed = 0
if not STAGING:
    # Strip the draft-flag blocks from the release copy only; sources keep theirs
    for f in os.listdir(OUT):
        if not f.endswith(".html"):
            continue
        p = os.path.join(OUT, f)
        html = open(p, encoding="utf-8").read()
        html, n = re.subn(r'\n\s*<div class="draft-flag[^"]*">.*?</div>\s*(?=\n)', '',
                          html, flags=re.S)
        removed += n
        open(p, "w", encoding="utf-8").write(html)
else:
    # Review build must not be indexed
    open(os.path.join(OUT, "robots.txt"), "w").write(
        "# STAGING — not for indexing\nUser-agent: *\nDisallow: /\n")
    for f in os.listdir(OUT):
        if f.endswith(".html"):
            p = os.path.join(OUT, f)
            html = open(p, encoding="utf-8").read()
            if 'name="robots"' not in html:
                html = html.replace('<meta name="theme-color"',
                                    '<meta name="robots" content="noindex, nofollow">\n'
                                    '<meta name="theme-color"', 1)
                open(p, "w", encoding="utf-8").write(html)

# GitHub Pages: skip Jekyll processing
open(os.path.join(OUT, ".nojekyll"), "w").close()

total = sum(len(files) for _, _, files in os.walk(OUT))
size = sum(os.path.getsize(os.path.join(r, f))
           for r, _, fs in os.walk(OUT) for f in fs) / 1e6

mode = "STAGING (flags kept, noindex, search engines blocked)" if STAGING else "PRODUCTION"
print(f"Built {OUT}/ — {mode}")
print(f"  {total} files, {size:.1f} MB")
if not STAGING:
    print(f"  {removed} draft-flag block(s) stripped from the release copy")
if blockers and STAGING:
    print(f"\n  {len(set(blockers))} item(s) still outstanding — review build only, do not launch:")
    for b in dict.fromkeys(blockers):
        print(f"    - {b}")
print(f"\nCommit {OUT}/ and set GitHub Pages to serve from main → /{OUT}.")
