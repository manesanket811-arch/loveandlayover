// Dead taps (issue #158): things that look tappable must do something.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { serve, browser, slowTest } = require('./helpers.cjs');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('the labels under the headline of the calculators are links that lead somewhere', () => {
  for (const f of ['singapore-salary-calculator', 'singapore-move-planner']) {
    const s = read(`site/${f}.html`), pills = s.match(/<div class="pills">.*?<\/div>/)[0];
    assert.ok(!pills.includes('<span'), f);
    for (const [, id] of pills.matchAll(/href="#([^"]+)"/g)) assert.equal(s.split(`id="${id}"`).length - 1, 1, `${f} #${id}`);
  }
});

slowTest('pictures in guides open, zoom in, zoom out and close', async () => {
  const { server, base } = await serve(); const b = await browser();
  try {
    await Promise.all(['singapore-mrt-map-and-guide', 'thaipusam-singapore-2027'].map(async (g) => {
      const page = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage();
      await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
      // Use the source files: site/js and site/css are only refreshed when the site is published
      for (const [u, f, t] of [['js/site.js', 'src/js/site.js', 'text/javascript'], ['css/chrome.css', 'src/css/chrome.css', 'text/css']]) await page.route(`**/${u}*`, (r) => r.fulfill({ body: read(f), contentType: t }));
      await page.goto(`${base}/blog/${g}.html`);
      await page.locator('.post-body figure img[alt*="ap"]').first().click();
      const big = page.locator('.ll-lightbox img'), w = async () => (await big.boundingBox()).width;
      await big.waitFor(); await page.waitForTimeout(400);
      const before = await w();
      await big.click(); assert.ok(await w() >= before * 2, `${g}: zooms in`);
      await page.mouse.click(195, 400); assert.ok(Math.abs(await w() - before) < 2, `${g}: zooms out`);
      await page.locator('.ll-lb-x').click(); assert.equal(await page.locator('.ll-lightbox').count(), 0, `${g}: closes`);
    }));
  } finally { await b.close(); server.close(); }
});
