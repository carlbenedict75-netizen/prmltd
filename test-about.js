/* Render + behaviour checks for about.html across breakpoints. */
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, 'about.html');

(async () => {
  const browser = await chromium.launch();
  const results = [];
  const check = (n, p, d) => results.push({ n, p, d: d || '' });

  const sizes = [
    { name: 'desktop', width: 1440, height: 1000 },
    { name: 'tablet', width: 834, height: 1100 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  for (const s of sizes) {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height } });
    const page = await ctx.newPage();
    const errs = [];
    const badAssets = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('requestfailed', r => { if (r.url().includes('/assets/')) badAssets.push(r.url().split('/').pop()); });

    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => {
      document.querySelectorAll('.reveal').forEach(e => { e.style.transitionDelay = '0ms'; e.classList.add('is-visible'); });
    });
    await page.waitForTimeout(900);

    const ov = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth
    }));
    check(`[${s.name}] no horizontal overflow`, ov.sw <= ov.cw + 1, `${ov.sw} vs ${ov.cw}`);
    check(`[${s.name}] no JS errors`, errs.length === 0, errs.join('; '));
    check(`[${s.name}] assets all load`, badAssets.length === 0, badAssets.join(', '));

    await page.screenshot({ path: `shots/about-${s.name}.png`, fullPage: true });
    await ctx.close();
  }

  // Behaviour checks on desktop
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(600);

  // Active nav is About
  const active = await p.locator('.nav__link.is-active').textContent();
  const current = await p.locator('.nav__link[aria-current="page"]').count();
  check('About nav marked active', active.trim() === 'About' && current === 1, active);

  // Page hero image loaded
  const heroImg = await p.locator('.page-hero__media img').evaluate(el => ({ ok: el.complete && el.naturalWidth > 0, src: el.currentSrc.split('/').pop() }));
  check('Page hero image loads', heroImg.ok, heroImg.src);

  // Lightbox present and functional on this page too
  const zooms = await p.locator('.media-zoom').count();
  await p.locator('.media-zoom').first().click();
  await p.waitForTimeout(600);
  const lbOpen = await p.locator('.lightbox').evaluate(el => el.classList.contains('is-open'));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  const lbClosed = await p.locator('.lightbox').evaluate(el => !el.classList.contains('is-open'));
  check('Lightbox works on About', zooms === 2 && lbOpen && lbClosed, `${zooms} zoomable images`);

  // Slider code must not misfire on a page with no slider
  const heroSlides = await p.locator('.hero__slide').count();
  check('No slider on interior page', heroSlides === 0);

  // Draft flags are present and countable
  const flags = await p.locator('.draft-flag').count();
  check('Draft flags visible', flags === 6, `${flags} flags`);

  // Mobile nav still functions
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(300);
  await p.locator('.nav-toggle').click();
  await p.waitForTimeout(400);
  const menuOpen = await p.locator('.nav__list').evaluate(el => el.classList.contains('is-open'));
  check('Mobile menu opens', menuOpen);

  await ctx.close();
  await browser.close();

  const pad = Math.max(...results.map(r => r.n.length));
  results.forEach(r => console.log(`${r.p ? 'PASS' : 'FAIL'}  ${r.n.padEnd(pad)}  ${r.d}`));
  const f = results.filter(r => !r.p).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
})();
