/* Functional tests for the motion + lightbox layer. */
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, 'index.html');

(async () => {
  const browser = await chromium.launch();
  const results = [];
  const check = (name, pass, detail) => results.push({ name, pass, detail: detail || '' });

  // ---------- Standard motion context ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const jsErrors = [];
  page.on('pageerror', e => jsErrors.push(e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);

  // 1. Ken Burns is running on the active hero slide
  const heroAnim = await page.locator('.hero__slide.is-active img').evaluate(el => {
    const s = getComputedStyle(el);
    return { name: s.animationName, dur: s.animationDuration };
  });
  check('Hero Ken Burns active', heroAnim.name === 'kenburns' && parseFloat(heroAnim.dur) >= 10,
    `${heroAnim.name} ${heroAnim.dur}`);

  // 2. Ambient shimmer on the priority CTAs
  const glowCount = await page.locator('.btn--glow').count();
  const glowAnim = await page.locator('.btn--glow').first().evaluate(el =>
    getComputedStyle(el, '::after').animationName);
  check('Ambient shimmer on CTAs', glowCount === 2 && glowAnim === 'btn-sheen',
    `${glowCount} glow buttons, animation=${glowAnim}`);

  // 3. Every button has a sheen pseudo-element
  const sheen = await page.locator('.btn').first().evaluate(el => {
    const s = getComputedStyle(el, '::after');
    return { content: s.content, bg: s.backgroundImage.slice(0, 30) };
  });
  check('Button sheen layer present', sheen.content !== 'none', JSON.stringify(sheen));

  // 4. Feature image zooms on hover
  const media = page.locator('.feature__media').first();
  const before = await media.locator('> div').evaluate(el => getComputedStyle(el).transform);
  await media.hover();
  await page.waitForTimeout(1300);
  const after = await media.locator('> div').evaluate(el => getComputedStyle(el).transform);
  check('Feature image hover zoom', before !== after, `${before} -> ${after}`);

  // 5. Zoom badge becomes visible on hover
  const badgeOpacity = await media.locator('.media-zoom__badge').evaluate(el => getComputedStyle(el).opacity);
  check('Zoom affordance visible on hover', parseFloat(badgeOpacity) > 0.9, `opacity=${badgeOpacity}`);

  // 6. Lightbox opens
  await media.locator('.media-zoom').click();
  await page.waitForTimeout(600);
  const opened = await page.locator('.lightbox').evaluate(el => el.classList.contains('is-open'));
  const locked = await page.locator('body').evaluate(el => el.classList.contains('is-locked'));
  check('Lightbox opens + scroll locks', opened && locked, `open=${opened} locked=${locked}`);

  // 7. Focus moved to the close button
  const focused = await page.evaluate(() => document.activeElement.className);
  check('Focus moves into dialog', focused.includes('lightbox__close'), focused);

  // 8. Counter and caption populated
  const counter = await page.locator('.lightbox__counter').textContent();
  const caption = await page.locator('.lightbox__caption').textContent();
  check('Caption + counter populated', /\d \/ \d/.test(counter) && caption.length > 20,
    `"${counter}" / caption ${caption.length} chars`);

  // 9. Arrow key advances
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(250);
  const counter2 = await page.locator('.lightbox__counter').textContent();
  check('Arrow key navigation', counter2 !== counter, `${counter} -> ${counter2}`);

  // 10. Escape closes and returns focus
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const closed = await page.locator('.lightbox').evaluate(el => !el.classList.contains('is-open'));
  const unlocked = await page.locator('body').evaluate(el => !el.classList.contains('is-locked'));
  const refocused = await page.evaluate(() => document.activeElement.className);
  check('Escape closes + restores focus', closed && unlocked && refocused.includes('media-zoom'),
    `closed=${closed} unlocked=${unlocked} focus=${refocused}`);

  // 11. Backdrop click closes
  await media.locator('.media-zoom').click();
  await page.waitForTimeout(500);
  await page.locator('.lightbox').click({ position: { x: 12, y: 400 } });
  await page.waitForTimeout(500);
  const closed2 = await page.locator('.lightbox').evaluate(el => !el.classList.contains('is-open'));
  check('Backdrop click closes', closed2);

  check('No JS errors', jsErrors.length === 0, jsErrors.join('; '));
  await ctx.close();

  // ---------- Reduced-motion context ----------
  const rmCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const rm = await rmCtx.newPage();
  await rm.goto(url, { waitUntil: 'domcontentloaded' });
  await rm.waitForTimeout(400);

  const rmHero = await rm.locator('.hero__slide.is-active img').evaluate(el => getComputedStyle(el).animationName);
  check('[reduced] Ken Burns disabled', rmHero === 'none', rmHero);

  const rmGlow = await rm.locator('.btn--glow').first().evaluate(el =>
    getComputedStyle(el, '::after').animationName);
  check('[reduced] Shimmer disabled', rmGlow === 'none', rmGlow);

  const rmBadge = await rm.locator('.media-zoom__badge').first().evaluate(el => getComputedStyle(el).opacity);
  check('[reduced] Zoom affordance still visible', parseFloat(rmBadge) > 0.9, `opacity=${rmBadge}`);

  // Lightbox must still work without motion
  await rm.locator('.media-zoom').first().click();
  await rm.waitForTimeout(300);
  const rmOpen = await rm.locator('.lightbox').evaluate(el => el.classList.contains('is-open'));
  check('[reduced] Lightbox still functional', rmOpen);
  await rmCtx.close();

  await browser.close();

  const pad = Math.max(...results.map(r => r.name.length));
  results.forEach(r => console.log(
    `${r.pass ? 'PASS' : 'FAIL'}  ${r.name.padEnd(pad)}  ${r.detail}`));
  const failed = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
