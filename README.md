# PRM Ltd — Website

Static marketing site for Petrochemical Refinery & Marketing Limited, Accra, Ghana.

No build step and no dependencies — the site is plain HTML, CSS and JavaScript.

## Structure

```
index.html     Home            privacy.html  Privacy policy
about.html     About           404.html      Not found
service.html   Service         css/style.css Design system
contact.html   Contact         js/main.js    Nav, slider, lightbox, form, map
                               assets/       Images, logo, favicons, share card
```

## Running locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Before deploying

```bash
python3 prepare-release.py    # builds release/ — refuses while placeholder copy remains
node verify.js                # content and consistency checks
```

Deploy the contents of `release/`, not the repository root.

## Contact form

The form needs a submission endpoint before it can send. In `contact.html`, replace
`FORM_ENDPOINT_HERE` with a [Formspree](https://formspree.io) form ID:

```html
<form ... action="https://formspree.io/f/YOUR_ID" method="POST">
```

Or use [Web3Forms](https://web3forms.com) — change the action to
`https://api.web3forms.com/submit` and add `<input type="hidden" name="access_key" value="...">`.

Until configured, the form validates but tells visitors it is not connected and offers
the phone number and email instead.

## Regenerating assets

```bash
python3 build-logo.py          # logo sizes + favicons from the master PNG
python3 build-portraits.py     # leadership portraits (face-detect, crop, treatment)
python3 optimize-images.py     # hero slider images
python3 build-social-card.py   # 1200x630 Open Graph card
python3 build-meta.py          # share metadata + canonical URLs on every page
python3 build-extra-pages.py   # regenerate privacy.html and 404.html from the shell
```

## Tests

```bash
node verify.js verify.js && for t in test-*.js; do node $t; done
```

Covers rendering at three breakpoints, the hero slider, motion and lightbox, form
behaviour, map privacy, text contrast on dark backgrounds, and content consistency.

## Browser support

Modern evergreen browsers. WebP images carry JPEG fallbacks; motion respects
`prefers-reduced-motion`.
