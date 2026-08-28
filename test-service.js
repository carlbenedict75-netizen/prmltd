/* Render + behaviour checks for service.html. */
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, 'service.html');

(async () => {
  const browser = await chromium.launch();
  const results = [];
  const check = (n, p, d) => results.push({ n, p, d: d || '' });

  for (const s of [
    { name: 'desktop', width: 1440, height: 1000 },
    { name: 'tablet', width: 834, height: 1100 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height } });
    const page = await ctx.newPage();
    const errs = [], bad = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('requestfailed', r => { if (r.url().includes('/assets/')) bad.push(r.url().split('/').pop()); });

    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => document.querySelectorAll('.reveal')
      .forEach(e => { e.style.transitionDelay = '0ms'; e.classList.add('is-visible'); }));
    await page.waitForTimeout(900);

    const ov = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    check(`[${s.name}] no horizontal overflow`, ov.sw <= ov.cw + 1, `${ov.sw} vs ${ov.cw}`);
    check(`[${s.name}] no JS errors`, errs.length === 0, errs.join('; '));
    check(`[${s.name}] assets all load`, bad.length === 0, bad.join(', '));

    await page.screenshot({ path: `shots/service-${s.name}.png`, fullPage: true });
    await ctx.close();
  }

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(600);

  const active = await p.locator('.nav__link.is-active').textContent();
  check('Service nav marked active', active.trim() === 'Service');

  const heroImg = await p.locator('.page-hero__media img')
    .evaluate(el => ({ ok: el.complete && el.naturalWidth > 0, src: el.currentSrc.split('/').pop() }));
  check('Page hero image loads', heroImg.ok, heroImg.src);

  // Product bars fill to their declared share
  await p.locator('.product-grid').scrollIntoViewIfNeeded();
  await p.waitForTimeout(1600);
  const bars = await p.locator('.product__fill').evaluateAll(els => els.map(e => ({
    pct: +e.dataset.pct, w: parseFloat(getComputedStyle(e).width),
    track: parseFloat(getComputedStyle(e.parentElement).width),
  })));
  const barsOk = bars.every(b => Math.abs((b.w / b.track) * 100 - b.pct) < 2);
  check('Product bars fill correctly', barsOk && bars.length === 7,
    bars.map(b => `${b.pct}%→${((b.w / b.track) * 100).toFixed(0)}%`).join(' '));

  // Flow steps numbered via CSS counter
  const steps = await p.locator('.flow__step').count();
  check('Value chain has 5 steps', steps === 5, `${steps} steps`);

  // Lightbox
  const zooms = await p.locator('.media-zoom').count();
  await p.locator('.media-zoom').first().click();
  await p.waitForTimeout(600);
  const open = await p.locator('.lightbox').evaluate(el => el.classList.contains('is-open'));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  const closed = await p.locator('.lightbox').evaluate(el => !el.classList.contains('is-open'));
  check('Lightbox works', zooms === 2 && open && closed, `${zooms} zoomable images`);

  check('No slider on interior page', (await p.locator('.hero__slide').count()) === 0);
  check('No draft flags on Service', (await p.locator('.draft-flag').count()) === 0);

  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(300);
  await p.locator('.nav-toggle').click();
  await p.waitForTimeout(400);
  check('Mobile menu opens',
    await p.locator('.nav__list').evaluate(el => el.classList.contains('is-open')));

  await ctx.close();
  await browser.close();

  const pad = Math.max(...results.map(r => r.n.length));
  results.forEach(r => console.log(`${r.p ? 'PASS' : 'FAIL'}  ${r.n.padEnd(pad)}  ${r.d}`));
  const f = results.filter(r => !r.p).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
})();
