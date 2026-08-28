const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + path.join(__dirname, 'index.html');

  const sizes = [
    { name: 'desktop', width: 1440, height: 1000 },
    { name: 'tablet',  width: 834,  height: 1100 },
    { name: 'mobile',  width: 390,  height: 844  },
  ];

  const errors = [];

  for (const s of sizes) {
    const ctx = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`[${s.name}] JS error: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`[${s.name}] console: ${m.text()}`); });

    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => errors.push(`[${s.name}] nav: ${e.message}`));
    // Trigger all reveal animations so nothing is captured mid-fade
    await page.evaluate(async () => {
      document.querySelectorAll('.reveal').forEach(el => { el.style.transitionDelay = '0ms'; el.classList.add('is-visible'); });
      document.querySelectorAll('.slate__fill').forEach(b => { b.style.width = b.dataset.pct + '%'; });
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise(r => setTimeout(r, 400));
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1200);

    await page.screenshot({ path: `shots/${s.name}-full.png`, fullPage: true });
    await page.screenshot({ path: `shots/${s.name}-hero.png` });

    // Check for horizontal overflow
    const overflow = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    }));
    if (overflow.scrollW > overflow.clientW + 1) {
      errors.push(`[${s.name}] HORIZONTAL OVERFLOW: scrollWidth ${overflow.scrollW} > clientWidth ${overflow.clientW}`);
    }

    // Mobile: verify hamburger toggles the menu
    if (s.name === 'mobile') {
      const toggleVisible = await page.locator('.nav-toggle').isVisible();
      if (!toggleVisible) errors.push('[mobile] nav toggle is not visible');
      await page.locator('.nav-toggle').click();
      await page.waitForTimeout(500);
      const open = await page.locator('.nav__list').evaluate(el => el.classList.contains('is-open'));
      if (!open) errors.push('[mobile] menu did not open on toggle click');
      await page.screenshot({ path: 'shots/mobile-menu-open.png' });
    }

    await ctx.close();
  }

  await browser.close();
  console.log(errors.length ? 'ISSUES:\n' + errors.join('\n') : 'No errors, no overflow, mobile menu works.');
})();
