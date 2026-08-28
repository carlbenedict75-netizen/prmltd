"""
Inject share-card metadata, canonical URLs and structured data into every page.

Without Open Graph tags a shared link renders as a bare URL — no image, no
title, no description. For a site whose job is credibility with investors and
off-takers, that is a wasted impression every time the link is passed on.

Idempotent — safe to re-run after editing page titles or descriptions.
"""
import glob, re

SITE = "https://www.prmltd.org"
CARD = f"{SITE}/assets/social-card.jpg"

OG_TYPE = {"index.html": "website"}   # everything else is a sub-page

# Organization structured data — tells search engines what PRM is and where.
JSONLD = f"""<script type="application/ld+json">
{{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Petrochemical Refinery & Marketing Limited",
  "alternateName": "PRM Ltd",
  "url": "{SITE}/",
  "logo": "{SITE}/assets/logo-prm-400.png",
  "image": "{CARD}",
  "foundingDate": "1998",
  "description": "Petrochemical Refinery & Marketing Limited is developing 900,000 bpd of Fluid Catalytic Cracking refining capacity across three sites in Ghana, under the Free Zones Authority of Ghana.",
  "address": {{
    "@type": "PostalAddress",
    "streetAddress": "S8, Tsui Bleoo Bush Road",
    "postOfficeBoxNumber": "CT9950",
    "addressLocality": "Cantonments, Accra",
    "addressCountry": "GH"
  }},
  "geo": {{ "@type": "GeoCoordinates", "latitude": 5.590861, "longitude": -0.100667 }},
  "telephone": "+233303975158",
  "email": "info.prmltd@gmail.com",
  "areaServed": ["Ghana", "West Africa", "Western Europe"]
}}
</script>
"""

MARK_START = "<!-- share + seo meta (build-meta.py) -->"
MARK_END = "<!-- /share + seo meta -->"

for page in sorted(glob.glob("*.html")):
    if page == "style-guide-preview.html":
        continue
    src = open(page, encoding="utf-8").read()

    title = re.search(r"<title>(.*?)</title>", src, re.S).group(1).strip()
    desc = re.search(r'<meta name="description" content="(.*?)">', src, re.S).group(1).strip()
    url = f"{SITE}/" if page == "index.html" else f"{SITE}/{page}"

    block = f"""{MARK_START}
<link rel="canonical" href="{url}">
<meta property="og:type" content="{OG_TYPE.get(page, 'website')}">
<meta property="og:site_name" content="PRM Ltd — Petrochemical Refinery &amp; Marketing Limited">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{CARD}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="PRM Ltd — Building Ghana's Refining Capacity">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{CARD}">
<meta name="theme-color" content="#0A1F33">
{JSONLD if page == 'index.html' else ''}{MARK_END}
"""

    # Replace an existing block, or insert before the favicon links
    if MARK_START in src:
        src = re.sub(re.escape(MARK_START) + r".*?" + re.escape(MARK_END) + r"\n?",
                     block, src, flags=re.S)
        action = "updated"
    else:
        src = src.replace('<link rel="icon" href="assets/favicon.ico" sizes="any">',
                          block + '<link rel="icon" href="assets/favicon.ico" sizes="any">')
        action = "added"

    open(page, "w", encoding="utf-8").write(src)
    print(f"{page:16s} meta {action}  ({'+ JSON-LD' if page == 'index.html' else 'og/twitter/canonical'})")
