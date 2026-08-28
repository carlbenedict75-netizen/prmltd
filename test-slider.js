/* Functional tests for the hero slider. */
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, 'index.html');

(async () => {
  const browser = await chromium.launch();
  const results = [];
  const check = (name, pass, detail) => results.push({ name, pass, detail: detail || '' });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const jsErrors = [];
  const failedRequests = [];
  page.on('pageerror', e => jsErrors.push(e.message));
  page.on('requestfailed', r => {
    const u = r.url();
    if (u.includes('/assets/')) failedRequests.push(u.split('/').pop());
  });

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1200);

  // 1. Four slides, dots generated
  const slideCount = await page.locator('.hero__slide').count();
  const dotCount = await page.locator('.hero__dot').count();
  check('4 slides + 4 dots built', slideCount === 4 && dotCount === 4, `${slideCount} slides / ${dotCount} dots`);

  // 2. First slide active on load
  const firstActive = await page.locator('.hero__slide').first().evaluate(el => el.classList.contains('is-active'));
  check('First slide active on load', firstActive);

  // 3. Hero image actually loaded (not a broken reference)
  const imgOk = await page.locator('.hero__slide.is-active img').evaluate(el => ({
    complete: el.complete, w: el.naturalWidth, src: el.currentSrc.split('/').pop()
  }));
  check('Hero image loads', imgOk.complete && imgOk.w > 0, `${imgOk.src} @${imgOk.w}px`);

  // 4. Browser picked the WebP source
  check('WebP served', imgOk.src.endsWith('.webp'), imgOk.src);

  // 5. Ken Burns running on active slide
  const anim = await page.locator('.hero__slide.is-active img').evaluate(el => getComputedStyle(el).animationName);
  check('Ken Burns on active slide', anim === 'kenburns', anim);

  // 6. Autoplay advances
  const before = await page.locator('.hero__dot.is-active').evaluate(el => el.getAttribute('aria-label'));
  await page.waitForTimeout(8200);
  const after = await page.locator('.hero__dot.is-active').evaluate(el => el.getAttribute('aria-label'));
  check('Autoplay advances', before !== after, `${before} -> ${after}`);

  // 7. Hover pauses autoplay
  await page.locator('.hero').hover();
  const paused1 = await page.locator('.hero__dot.is-active').evaluate(el => el.getAttribute('aria-label'));
  await page.waitForTimeout(8200);
  const paused2 = await page.locator('.hero__dot.is-active').evaluate(el => el.getAttribute('aria-label'));
  check('Hover pauses autoplay', paused1 === paused2, `stayed on ${paused2}`);
  await page.mouse.move(10, 700);

  // 8. Dot click jumps to that slide
  await page.locator('.hero__dot').nth(3).click();
  await page.waitForTimeout(1400);
  const fourth = await page.locator('.hero__slide').nth(3).evaluate(el => el.classList.contains('is-active'));
  check('Dot click selects slide', fourth);

  // 9. Label text tracks the slide
  const label = await page.locator('.js-slide-name').textContent();
  const num = await page.locator('.js-slide-num').textContent();
  check('Slide label updates', num === '04' && label.length > 3, `${num} ${label}`);

  // 10. Keyboard arrows work from the dots
  await page.locator('.hero__dot').nth(3).focus();
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(900);
  const third = await page.locator('.hero__slide').nth(2).evaluate(el => el.classList.contains('is-active'));
  check('Arrow keys navigate', third);

  // 11. Lazy slides eventually load
  await page.waitForTimeout(500);
  const loaded = await page.locator('.hero__slide img').evaluateAll(els =>
    els.map(e => e.complete && e.naturalWidth > 0));
  check('All slide images load', loaded.every(Boolean), loaded.join(','));

  // 12. Text contrast: scrim sits above images, below content
  const layers = await page.evaluate(() => {
    const z = s => getComputedStyle(document.querySelector(s)).zIndex;
    return { slides: z('.hero__slides'), scrim: z('.hero__scrim'), wrap: z('.hero .wrap') };
  });
  check('Layer order correct', +layers.slides < +layers.scrim && +layers.scrim < +layers.wrap, JSON.stringify(layers));

  check('No JS errors', jsErrors.length === 0, jsErrors.join('; '));
  check('No failed asset requests', failedRequests.length === 0, failedRequests.join(', '));
  await ctx.close();

  // ---------- Reduced motion ----------
  const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rm = await rmCtx.newPage();
  await rm.goto(url, { waitUntil: 'load' });
  await rm.waitForTimeout(400);

  const rmFirst = await rm.locator('.hero__dot.is-active').evaluate(el => el.getAttribute('aria-label'));
  await rm.waitForTimeout(8200);
  const rmSecond = await rm.locator('.hero__dot.is-active').evaluate(el => el.getAttribute('aria-label'));
  check('[reduced] No autoplay', rmFirst === rmSecond, `stayed on ${rmSecond}`);

  const rmAnim = await rm.locator('.hero__slide.is-active img').evaluate(el => getComputedStyle(el).animationName);
  check('[reduced] Ken Burns off', rmAnim === 'none', rmAnim);

  // Manual control must still work
  await rm.locator('.hero__dot').nth(1).click();
  await rm.waitForTimeout(400);
  const rmManual = await rm.locator('.hero__slide').nth(1).evaluate(el => el.classList.contains('is-active'));
  check('[reduced] Dots still work', rmManual);
  await rmCtx.close();

  await browser.close();

  const pad = Math.max(...results.map(r => r.name.length));
  results.forEach(r => console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name.padEnd(pad)}  ${r.detail}`));
  const failed = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
