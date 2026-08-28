/* Guard against low-contrast text on dark sections — the <strong> bug class.
   Walks every text node inside a dark ground and checks its computed colour
   against its background. */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const b = await chromium.launch();
  const pages = ['index.html', 'about.html', 'service.html', 'contact.html'];
  let problems = 0;

  for (const file of pages) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    await p.goto('file://' + path.join(__dirname, file), { waitUntil: 'load' });
    await p.evaluate(() => document.querySelectorAll('.reveal')
      .forEach(e => { e.style.transitionDelay = '0ms'; e.classList.add('is-visible'); }));
    await p.waitForTimeout(500);

    const bad = await p.evaluate(() => {
      const lum = (r, g, b) => {
        const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const parse = s => (s.match(/[\d.]+/g) || []).map(Number);

      // Nearest ancestor with a real painted background. Gradients report a
      // transparent backgroundColor, so their stop colours are averaged instead —
      // without this, a gradient section looks white and every check false-fails.
      const bgOf = el => {
        let n = el;
        while (n && n !== document.documentElement) {
          const cs = getComputedStyle(n);
          const v = parse(cs.backgroundColor);
          if (v.length >= 3 && (v[3] === undefined || v[3] > 0.5)) return v;

          const img = cs.backgroundImage;
          if (img && img !== 'none' && img.includes('gradient')) {
            const stops = img.match(/rgba?\([^)]+\)/g) || [];
            const solid = stops.map(parse).filter(c => c[3] === undefined || c[3] > 0.5);
            if (solid.length) {
              return [0, 1, 2].map(i =>
                Math.round(solid.reduce((a, c) => a + c[i], 0) / solid.length));
            }
          }
          n = n.parentElement;
        }
        return [255, 255, 255];
      };

      const out = [];
      const scopes = document.querySelectorAll('.section--dark, .cta-band, .memorial, .info-panel, .mv-card, .slate__aside, .page-hero, .hero');
      scopes.forEach(scope => {
        scope.querySelectorAll('strong, b, em, span, p, a, dt, dd, li').forEach(el => {
          const text = Array.from(el.childNodes)
            .filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
          if (text.length < 3) return;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none') return;
          const fg = parse(cs.color);
          const bg = bgOf(el);
          const L1 = lum(fg[0], fg[1], fg[2]), L2 = lum(bg[0], bg[1], bg[2]);
          const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          const size = parseFloat(cs.fontSize);
          const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
          const need = large ? 3 : 4.5;
          if (ratio < need) {
            out.push({ tag: el.tagName.toLowerCase(), text: text.slice(0, 40),
                       ratio: +ratio.toFixed(2), need });
          }
        });
      });
      return out;
    });

    if (bad.length) {
      console.log(`FAIL  ${file}`);
      bad.slice(0, 8).forEach(x =>
        console.log(`        <${x.tag}> "${x.text}" — ${x.ratio}:1 (needs ${x.need})`));
      problems += bad.length;
    } else {
      console.log(`PASS  ${file}  all text on dark grounds meets AA`);
    }
    await p.close();
  }

  await b.close();
  console.log(problems ? `\n${problems} low-contrast element(s)` : '\nNo low-contrast text found.');
  process.exit(problems ? 1 : 0);
})();
