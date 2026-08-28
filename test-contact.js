/* Render, form and map checks for contact.html. */
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, 'contact.html');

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
    await page.waitForTimeout(800);

    const ov = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    check(`[${s.name}] no horizontal overflow`, ov.sw <= ov.cw + 1, `${ov.sw} vs ${ov.cw}`);
    check(`[${s.name}] no JS errors`, errs.length === 0, errs.join('; '));
    check(`[${s.name}] assets all load`, bad.length === 0, bad.join(', '));

    await page.screenshot({ path: `shots/contact-${s.name}.png`, fullPage: true });
    await ctx.close();
  }

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const p = await ctx.newPage();
  const netCalls = [];
  p.on('request', r => { if (/google|gstatic/.test(r.url()) && !/fonts\./.test(r.url())) netCalls.push(r.url()); });
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(700);

  check('Contact nav marked active',
    (await p.locator('.nav__link.is-active').textContent()).trim() === 'Contact');

  // ---- Privacy: no Google Maps request before the visitor asks ----
  check('Map not loaded on page load', netCalls.length === 0, netCalls.slice(0, 2).join(' '));
  check('No iframe before consent', (await p.locator('.map iframe').count()) === 0);

  // ---- Empty submit is blocked and reports errors ----
  await p.locator('#enquiry-form').scrollIntoViewIfNeeded();
  await p.locator('#submit-btn').click();
  await p.waitForTimeout(400);
  const st1 = await p.locator('#form-status').evaluate(el => ({
    shown: el.classList.contains('is-shown'), kind: el.className, text: el.textContent.trim() }));
  check('Empty submit blocked', st1.shown && /error/.test(st1.kind), st1.text.slice(0, 48));

  const validated = await p.locator('#enquiry-form').evaluate(el => el.classList.contains('is-validated'));
  check('Invalid fields marked', validated);

  // ---- Filled form reports the unconfigured endpoint rather than failing silently ----
  await p.fill('#name', 'Jane Mensah');
  await p.fill('#email', 'jane@example.com');
  await p.selectOption('#type', 'Investor / financing');
  await p.fill('#message', 'We would like to discuss participation in the refinery programme.');
  await p.check('#consent');
  await p.locator('#submit-btn').click();
  await p.waitForTimeout(500);
  const st2 = await p.locator('#form-status').evaluate(el => ({
    kind: el.className, text: el.textContent.trim() }));
  check('Unconfigured endpoint reported', /notice/.test(st2.kind) && /not yet connected/i.test(st2.text),
    st2.text.slice(0, 46));

  // ---- Honeypot present but hidden from people ----
  // The wrapper is what clips the field; the input keeps its own intrinsic box.
  const hp = await p.locator('.hp').evaluate(el => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const input = el.querySelector('input');
    return { w: Math.round(r.width), h: Math.round(r.height),
             overflow: cs.overflow, tab: input.tabIndex, name: input.name };
  });
  check('Honeypot clipped and untabbable',
    hp.w <= 1 && hp.h <= 1 && hp.overflow === 'hidden' && hp.tab === -1,
    `wrapper ${hp.w}x${hp.h} overflow=${hp.overflow} tabindex=${hp.tab}`);

  // ---- Map loads on request ----
  await p.locator('#map-load').scrollIntoViewIfNeeded();
  await p.locator('#map-load').click();
  await p.waitForTimeout(700);
  check('Map loads on click', (await p.locator('.map iframe').count()) === 1);
  check('Placeholder removed after load', (await p.locator('#map-placeholder').count()) === 0);

  // ---- Required-field markup is honest ----
  const reqCount = await p.locator('#enquiry-form [required]').count();
  check('Required fields marked', reqCount === 5, `${reqCount} required`);

  // ---- Every input has a real label ----
  const unlabelled = await p.evaluate(() => {
    const bad = [];
    document.querySelectorAll('#enquiry-form input, #enquiry-form select, #enquiry-form textarea')
      .forEach(el => { if (!document.querySelector(`label[for="${el.id}"]`)) bad.push(el.name || el.id); });
    return bad;
  });
  check('All fields labelled', unlabelled.length === 0, unlabelled.join(', '));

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
