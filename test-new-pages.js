/* Render checks for privacy.html and 404.html. */
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const results = [];
  const check = (n, p, d) => results.push({ n, p, d: d || '' });

  for (const page of ['privacy.html', '404.html']) {
    for (const [name, w, h] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h } });
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', e => errs.push(e.message));
      await p.goto('file://' + path.join(__dirname, page), { waitUntil: 'load' });
      await p.evaluate(() => document.querySelectorAll('.reveal')
        .forEach(e => { e.style.transitionDelay = '0ms'; e.classList.add('is-visible'); }));
      await p.waitForTimeout(500);
      const ov = await p.evaluate(() => ({
        sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      check(`[${page} ${name}] no overflow`, ov.sw <= ov.cw + 1, `${ov.sw} vs ${ov.cw}`);
      check(`[${page} ${name}] no JS errors`, errs.length === 0, errs.join('; '));
      if (name === 'desktop') await p.screenshot({ path: `shots/${page.replace('.html','')}.png`, fullPage: true });
      await ctx.close();
    }
  }

  // 404 must not be indexed; privacy must be
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  await p.goto('file://' + path.join(__dirname, '404.html'), { waitUntil: 'load' });
  check('404 is noindex', (await p.locator('meta[name="robots"][content*="noindex"]').count()) === 1);
  check('404 has no active nav', (await p.locator('.nav__link.is-active').count()) === 0);
  await p.goto('file://' + path.join(__dirname, 'privacy.html'), { waitUntil: 'load' });
  check('privacy is indexable', (await p.locator('meta[name="robots"][content*="noindex"]').count()) === 0);
  check('privacy has legal-review flag', (await p.locator('.draft-flag').count()) === 1);
  await ctx.close();
  await b.close();

  const pad = Math.max(...results.map(r => r.n.length));
  results.forEach(r => console.log(`${r.p ? 'PASS' : 'FAIL'}  ${r.n.padEnd(pad)}  ${r.d}`));
  const f = results.filter(r => !r.p).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
})();
