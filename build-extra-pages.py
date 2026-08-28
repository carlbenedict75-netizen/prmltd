"""
Generate privacy.html and 404.html from the shared page shell, so the header,
footer, lightbox and meta stay identical to the rest of the site.
Re-run after changing the header or footer on contact.html.
"""
import re

src = open("contact.html", encoding="utf-8").read()
head = src[:src.index("</head>")]
top = src[src.index("</head>"):src.index('<main id="main">')]
bottom = src[src.index("</main>") + len("</main>"):]

# No nav item is current on these pages, and the header CTA should leave the page
top = top.replace(
    '<a class="nav__link is-active" href="contact.html" aria-current="page">Contact</a>',
    '<a class="nav__link" href="contact.html">Contact</a>')
top = top.replace('href="#enquiry">Send an Enquiry', 'href="contact.html">Get in Touch')


def head_for(title, desc, page, noindex=False):
    h = head
    h = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", h, flags=re.S)
    h = re.sub(r'<meta name="description" content=".*?">',
               f'<meta name="description" content="{desc}">', h, flags=re.S)
    h = h.replace("https://www.prmltd.org/contact.html", f"https://www.prmltd.org/{page}")
    for tag in ("og:title", "twitter:title"):
        attr = "property" if tag.startswith("og") else "name"
        h = re.sub(rf'<meta {attr}="{tag}" content=".*?">',
                   f'<meta {attr}="{tag}" content="{title}">', h, flags=re.S)
    for tag in ("og:description", "twitter:description"):
        attr = "property" if tag.startswith("og") else "name"
        h = re.sub(rf'<meta {attr}="{tag}" content=".*?">',
                   f'<meta {attr}="{tag}" content="{desc}">', h, flags=re.S)
    if noindex:
        h = h.replace('<meta name="theme-color"',
                      '<meta name="robots" content="noindex, follow">\n<meta name="theme-color"')
    return h


def write(page, title, desc, main, noindex=False):
    html = head_for(title, desc, page, noindex) + top + main + bottom
    open(page, "w", encoding="utf-8").write(html)
    print(f"{page:16s} written ({len(html)//1024} KB)")


# ------------------------------------------------------------------ 404
NOT_FOUND = """<main id="main">
  <section class="page-hero">
    <div class="page-hero__media">
      <picture>
        <source type="image/webp" sizes="100vw"
                srcset="assets/hero-4-flare-1080.webp 1080w, assets/hero-4-flare-1920.webp 1920w">
        <img src="assets/hero-4-flare-1920.jpg" sizes="100vw"
             srcset="assets/hero-4-flare-1080.jpg 1080w, assets/hero-4-flare-1920.jpg 1920w"
             alt="" fetchpriority="high" decoding="async">
      </picture>
    </div>
    <div class="page-hero__scrim"></div>
    <div class="wrap">
      <span class="eyebrow">Error 404</span>
      <h1>Page not found</h1>
      <p>
        The page you were looking for isn&rsquo;t here &mdash; it may have moved, or the link
        may be out of date.
      </p>
    </div>
  </section>

  <section class="section">
    <div class="wrap wrap--narrow" style="text-align:center">
      <h2>Try one of these instead</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2); margin-bottom:var(--space-5);">
        If you followed a link from elsewhere and think it should work, please let us know.
      </p>
      <div class="cta-band__actions" style="justify-content:center">
        <a class="btn btn--primary" href="index.html">Home</a>
        <a class="btn btn--outline" href="about.html">About</a>
        <a class="btn btn--outline" href="service.html">Service</a>
        <a class="btn btn--outline" href="contact.html">Contact</a>
      </div>
    </div>
  </section>
</main>"""

write("404.html", "Page not found — PRM Ltd",
      "The page you requested could not be found on the PRM Ltd website.",
      NOT_FOUND, noindex=True)


# ------------------------------------------------------------------ Privacy
PRIVACY = """<main id="main">
  <section class="page-hero">
    <div class="page-hero__media">
      <picture>
        <source type="image/webp" sizes="100vw"
                srcset="assets/hero-2-night-1080.webp 1080w, assets/hero-2-night-1920.webp 1920w">
        <img src="assets/hero-2-night-1920.jpg" sizes="100vw"
             srcset="assets/hero-2-night-1080.jpg 1080w, assets/hero-2-night-1920.jpg 1920w"
             alt="" fetchpriority="high" decoding="async">
      </picture>
    </div>
    <div class="page-hero__scrim"></div>
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="index.html">Home</a><span>/</span><span>Privacy</span>
      </nav>
      <h1>Privacy Policy</h1>
      <p>How Petrochemical Refinery &amp; Marketing Limited handles the information you give us.</p>
    </div>
  </section>

  <section class="section">
    <div class="wrap wrap--narrow">

      <div class="draft-flag">
        <strong>Needs legal review</strong>
        <span>
          This is a working draft prepared to accompany the enquiry form. It is
          <b>not legal advice</b>. Please have it reviewed against Ghana&rsquo;s Data Protection
          Act 2012 (Act 843) and, since the site targets European off-takers, the UK/EU GDPR,
          before publication. Items in square brackets need your input.
        </span>
      </div>

      <p style="color:var(--gray-500); margin-top:var(--space-5);">
        <strong>Last updated:</strong> [date to be set on publication]
      </p>

      <h2 style="margin-top:var(--space-5)">Who we are</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        Petrochemical Refinery &amp; Marketing Limited (&ldquo;PRM&rdquo;, &ldquo;we&rdquo;) is the
        data controller for information collected through this website. Our registered office is
        S8, Tsui Bleoo Bush Road, Digital Address GZ-017-5847, P.O. Box CT9950, Cantonments,
        Accra, Ghana. You can reach us at
        <a href="mailto:info.prmltd@gmail.com">info.prmltd@gmail.com</a> or
        <a href="tel:+233303975158">+233 303 975 158</a>.
      </p>

      <h2 style="margin-top:var(--space-5)">What we collect</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        We only collect what you choose to send us through the enquiry form:
      </p>
      <ul class="check-list" style="margin-top:var(--space-3)">
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
          <span>Your name, and your company or organisation if you give one</span></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
          <span>Your email address, and telephone number and country if you give them</span></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
          <span>The enquiry type you select and the content of your message</span></li>
      </ul>
      <p style="color:var(--gray-500); margin-top:var(--space-3);">
        This website does not use analytics or advertising cookies, and does not track you
        across other sites.
      </p>

      <h2 style="margin-top:var(--space-5)">Why we use it</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        Solely to read, route and respond to your enquiry, and to keep a record of that
        correspondence. We rely on your consent, given when you tick the box on the form, and
        on our legitimate interest in responding to business enquiries. We do not use your
        details for marketing without asking you separately, and we never sell them.
      </p>

      <h2 style="margin-top:var(--space-5)">Who else sees it</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        Form submissions are delivered to us through <strong>[form provider &mdash; e.g.
        Formspree or Web3Forms]</strong>, which processes the message in order to pass it on.
        Their own privacy policy applies to that processing.
      </p>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        The map on our Contact page is provided by Google. It does <strong>not</strong> load
        until you click &ldquo;Load map&rdquo;; if you do, Google may set cookies and receive
        your IP address under its own privacy policy. Our web fonts are served by Google Fonts.
      </p>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        Our website hosting is provided by <strong>[hosting provider]</strong>.
      </p>

      <h2 style="margin-top:var(--space-5)">How long we keep it</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        We keep enquiry correspondence for <strong>[retention period &mdash; e.g. 24 months]</strong>
        after our last contact with you, unless a longer period is needed for a live commercial
        relationship or to meet a legal obligation. After that it is deleted.
      </p>

      <h2 style="margin-top:var(--space-5)">Where it is held</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        Your information may be stored or processed outside Ghana, including in the European
        Union and the United States, by the providers named above. Where that happens we take
        reasonable steps to ensure an appropriate level of protection.
      </p>

      <h2 style="margin-top:var(--space-5)">Your rights</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        You may ask us for a copy of the information we hold about you, ask us to correct or
        delete it, object to our use of it, or withdraw your consent at any time. Write to
        <a href="mailto:info.prmltd@gmail.com">info.prmltd@gmail.com</a> and we will respond
        within <strong>[response period &mdash; e.g. 30 days]</strong>.
      </p>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        If you are not satisfied with our response you may complain to Ghana&rsquo;s Data
        Protection Commission, or to your local supervisory authority if you are in the UK or EU.
      </p>

      <h2 style="margin-top:var(--space-5)">Changes</h2>
      <p style="color:var(--gray-500); margin-top:var(--space-2);">
        If we change this policy we will update the date at the top of this page.
      </p>
    </div>
  </section>
</main>"""

write("privacy.html", "Privacy Policy — PRM Ltd",
      "How Petrochemical Refinery & Marketing Limited collects, uses and protects "
      "information submitted through this website.",
      PRIVACY)
