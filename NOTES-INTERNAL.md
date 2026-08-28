# PRM Ltd — Website

Responsive marketing site for Petrochemical Refinery & Marketing Limited.

## Structure

```
index.html        Home page (complete)
about.html        About page (draft — see "Draft flags" below)
service.html      Service page (complete)
contact.html      Contact page (needs form endpoint — see below)
css/style.css     Shared design system: tokens, components, motion, responsive rules
js/main.js        Mobile nav, sticky header, scroll reveal, bars, hero slider, lightbox
assets/           Optimised hero slider images (WebP + JPEG, 2 widths each)
```

## Hero slider

Four slides, crossfading every 6.5 seconds, each with its own Ken Burns push.

| # | Slide | Label shown |
|---|---|---|
| 1 | Engineer at sunset | Our People |
| 2 | Refinery at night | Refining at Scale |
| 3 | Process units and rail cars | Process Infrastructure |
| 4 | Distillation columns and flare | Continuous Operations |

Controls: dots on the right edge (bottom-centre on mobile), arrow keys when a dot has
focus, and swipe on touch. Autoplay pauses on hover, on keyboard focus, and while the
browser tab is in the background. Under `prefers-reduced-motion` it does not autoplay
at all — the dots still work, so the content stays reachable.

**Images are pre-optimised.** Sources totalled 22 MB; the slider now ships 0.92 MB for
all four desktop WebP frames. Only slide 1 loads eagerly (`fetchpriority="high"`), the
rest are lazy. Each slide has two widths (1080 / 1920) in WebP with a JPEG fallback,
so older browsers still work.

To change a slide, replace the files in `assets/` keeping the same names, or run
`python3 optimize-images.py` after pointing it at new sources. Slide 1 uses
`--pos: 72% center` so the engineer stays in frame when the image is cropped on narrow
screens — set a similar value on any replacement whose subject is off-centre.

Slide 3 carries `hero__slide--bright`, which adds extra scrim because it is a daylight
shot. Add that class to any bright replacement image.

All pages share one stylesheet and one script. To add a page, copy the header, footer
and lightbox markup from `index.html` and change the `is-active` class on the nav link.

## Running it

No build step and no dependencies — open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Fonts (Sora + Inter) load from Google Fonts, so the first load needs a connection.

## Swapping in real photography

Three image slots are marked in `index.html` with `<!-- IMAGE SLOT n -->` comments:

The hero slider now uses real client photography from `assets/`. Two slots remain on
remote placeholder URLs and should be replaced with real photos:

| Slot | Location | Recommended size |
|---|---|---|
| 2 | "Who We Are" feature | 1200×900, 4:3 |
| 3 | "More Than Refineries" feature | 1200×900, 4:3 |

For slots 2 and 3, update **two** URLs — the `background-image` on the inner `div`
(the displayed version) and the `data-full` attribute on the `.media-zoom` button
(the high-resolution version the lightbox opens). Also update `data-caption`.

Every image container has a Navy 900 background behind it, so a slow or failed image
still renders as an intentional dark panel rather than a broken box.

## Motion

| Effect | Where | Notes |
|---|---|---|
| Crossfade | Hero slider | 1200ms between slides, 6.5s dwell |
| Ken Burns drift | Active hero slide | 12s push, restarts on each slide change |
| Sheen sweep | All buttons on hover | 900ms diagonal light pass |
| Ambient shimmer | Two priority CTAs (`.btn--glow`) | Loops every 5.5s |
| Hover zoom | Feature images | Scales to 1.08, scrim lightens |
| Accent wipe | Project cards | Amber bar across the top edge |
| Lightbox | Feature images | Click, or keyboard: Esc / ← / → |

Everything above is disabled under `prefers-reduced-motion: reduce`, except the
"View larger" badge, which stays visible so the affordance is never lost.

To add a lightbox image on a new page, give it a `.media-zoom` button with `data-full`
and `data-caption`, and include the `.lightbox` markup once before `</body>`.

## Draft flags — REMOVE BEFORE LAUNCH

`about.html` carries five amber dashed boxes (`.draft-flag`) marking copy that is still
awaiting confirmation: mission/vision wording, the four values, the Regent Oil Inc.
relationship, leadership portraits and bios, and the consortium role descriptions.

They exist so unverified content cannot reach production unnoticed. Delete each
`<div class="draft-flag">…</div>` once its content is confirmed. `node verify.js`
reports how many remain on each page.

## Leadership portraits

`build-portraits.py` is the whole pipeline. For each source photo it detects the face,
crops a square framed to headshot proportions, applies the agreed "harmonised"
treatment (desaturated slightly, even contrast, soft navy vignette so mismatched
backgrounds recede), and writes 200px and 400px WebP + JPEG.

```bash
python3 build-portraits.py
```

It prints the upscale factor for each portrait so quality problems stay visible:

| Portrait | Source | Upscale to 400px | Status |
|---|---|---|---|
| Dean Roberts Jr | 683×1024 | 0.59× | fine |
| Alan Robert Brittain | 756×1008 | 1.39× | mild upscale — corridor background visible |
| Bishop Dr. Abraham Nortey | 168×211 | 2.38× | **too low-res, replace when possible** |
| J.C.M. "Koos" Vlaar | — | — | awaiting photo, initials placeholder |

**When a better photo arrives:** drop it in the source folder, add or update its entry
in the `PEOPLE` list at the top of the script, re-run. To add Koos Vlaar, add his entry
as `leader-vlaar` and replace the placeholder block in `about.html` with the same
`<picture>` markup the other three use.

Portrait tiles are 168px square (`aspect-ratio: 1`, `object-fit: cover`), served at
200px for 1× and 400px for 2× displays.

## Interior pages

`about.html` and `service.html` are the templates for `contact.html`. Copy one and change:

1. `<title>` and the meta description
2. The `is-active` / `aria-current` nav link
3. The `.page-hero` image, breadcrumb, H1 and standfirst
4. The main content sections

Header, footer and lightbox markup are identical across pages. Interior pages use the
shorter static `.page-hero` — the slider is a Home-page device only.

## Contact form — SETUP REQUIRED

The form validates, blocks empty submits, traps bots and reports errors, but it cannot
send anything until you give it an endpoint. Until then it tells the visitor the form
is not connected and offers the phone number and email instead — it never fails silently.

**Formspree** (default markup)

1. Create a free form at https://formspree.io and copy its ID (e.g. `xayzbwqd`).
2. In `contact.html`, replace `FORM_ENDPOINT_HERE`:

```html
<form ... action="https://formspree.io/f/xayzbwqd" method="POST">
```

**Web3Forms** (alternative)

1. Get a free access key at https://web3forms.com
2. Change the action and add a hidden key field:

```html
<form ... action="https://api.web3forms.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR-ACCESS-KEY">
```

Both work on any host, including plain shared hosting, and both post over `fetch` so
the page never reloads. Test with a real submission before launch.

**Fields:** name*, company, email*, phone, country, enquiry type*, message*, consent*
(asterisk = required). A hidden `_gotcha` honeypot catches bots — leave it in place.

**Map:** loads only when the visitor clicks "Load map", so Google sets no cookies on
page load. To load it automatically instead, call the loader directly rather than
binding it to the button in `js/main.js`. The pin currently centres on Cantonments,
Accra rather than the exact building — replace `data-src` on `#map` with a precise
Google Maps embed URL once confirmed.

## Content policy — enforced by `verify.js`

Two categories of material are deliberately excluded from every page, and the
verification script fails the build if either appears:

**Confidential financials** — total project cost, SBLC funding structure, IPO plans,
ROI/ROR figures, repayment schedules. These live in the executive summary shared with
qualified parties; the site directs enquiries to Contact instead.

**Third-party and sanctions-exposed material** (client decision, 28 Aug 2026) — neither
RNGS (Rosneftegazstroy) nor GEC/MRUS appears on the site, and no Russian state-linked
entity is named. Rationale: PRM targets 70% off-take into West African and Western
European markets and is seeking international financing; naming sanctioned or
sanctions-adjacent entities would jeopardise both. The site also avoids MRUS technology
claims, since the executive summary specifies FCC and the two are different processes.

Run `node verify.js` before any deploy. It checks required facts per page, both
exclusion lists, product-slate integrity, cross-page footer consistency, internal links,
and counts unresolved draft flags and sample copy.

## Accessibility

Skip link, semantic landmarks, `aria-expanded` on the nav toggle, `aria-current` on the
active nav item, visible focus rings, focus trap and focus restore in the lightbox,
scroll lock while the dialog is open.

## Development scripts

These are for local checking and are not part of the deployed site:

```bash
node verify.js         # Fact-check page content against the source document
node test-motion.js    # 16 functional tests for motion + lightbox
node shot.js           # Render at 390 / 834 / 1440px, check for overflow
node build-preview.js  # Inline css+js into a single-file preview
```

## Content source

All figures come from *Executive Summary for PRM 2024 (revised)*. Confidential financial
material — total project cost, SBLC structure, IPO plans, ROI/ROR, repayment schedules —
is deliberately excluded from the public site; `verify.js` enforces this.
