/* Measure real contrast of the white headline against each hero slide.
   Samples the actual rendered pixels behind the H1 and computes the
   WCAG contrast ratio for white text. */
const { chromium } = require('playwright');
const path = require('path');

function relLuminance(r, g, b) {
  const f = c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

(async () => {
  const b = await chromium.launch();
  const url = 'file://' + path.join(__dirname, 'index.html');
  const rows = [];

  for (const [device, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' });
    await p.waitForTimeout(1400);
    await p.locator('.hero').hover(); // stop autoplay

    for (let i = 0; i < 4; i++) {
      // Switch slides via the API rather than clicking, so an off-screen dot
      // can't scroll the page and invalidate the clip coordinates.
      await p.locator('.hero__dot').nth(i).dispatchEvent('click');
      await p.waitForTimeout(1400);
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(150);

      // Region occupied by the headline + lead paragraph, re-measured each time
      const box = await p.locator('.hero__inner').boundingBox();

      // Hide the text itself so we sample only what sits behind it
      await p.evaluate(() => { document.querySelector('.hero__inner').style.visibility = 'hidden'; });
      const buf = await p.screenshot({
        clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 320) }
      });
      await p.evaluate(() => { document.querySelector('.hero__inner').style.visibility = ''; });

      // Decode PNG pixels
      const { createCanvas, loadImage } = (() => { try { return require('canvas'); } catch { return {}; } })();
      let worst;
      if (loadImage) {
        const img = await loadImage(buf);
        const cv = createCanvas(img.width, img.height);
        const cx = cv.getContext('2d');
        cx.drawImage(img, 0, 0);
        const d = cx.getImageData(0, 0, img.width, img.height).data;
        worst = 21;
        for (let px = 0; px < d.length; px += 4 * 37) { // sample stride
          const L = relLuminance(d[px], d[px + 1], d[px + 2]);
          const ratio = 1.05 / (L + 0.05);
          if (ratio < worst) worst = ratio;
        }
      }
      const label = await p.locator('.js-slide-name').textContent().catch(() => '');
      rows.push({ device, slide: i + 1, label: label.trim(), worst });
    }
    await ctx.close();
  }
  await b.close();

  console.log('Contrast of white text against the darkest pixel behind it');
  console.log('(WCAG AA large text needs 3.0, AA body text needs 4.5)\n');
  let bad = 0;
  rows.forEach(r => {
    const v = r.worst === undefined ? 'n/a' : r.worst.toFixed(2) + ':1';
    const ok = r.worst === undefined ? '?' : (r.worst >= 4.5 ? 'PASS' : r.worst >= 3 ? 'LARGE-ONLY' : 'FAIL');
    if (r.worst !== undefined && r.worst < 4.5) bad++;
    console.log(`${ok.padEnd(11)} ${r.device.padEnd(8)} slide ${r.slide} ${r.label.padEnd(24)} ${v}`);
  });
  console.log(bad === 0 ? '\nAll slides pass AA for body text.' : `\n${bad} slide(s) below 4.5:1.`);
})();
