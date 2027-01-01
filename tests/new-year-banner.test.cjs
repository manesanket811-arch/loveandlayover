// New Year banner on the homepage (issue #58): shows only on its dates, fits phones, and a tap changes the greeting.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { banner, FROM, TO, GREETINGS } = require('../scripts/new-year-banner.cjs');
const { serve, browser, openPage } = require('./helpers.cjs');
const before = (iso) => new Date(Date.parse(iso) - 86400000).toISOString().slice(0, 10);
const after = (iso) => new Date(Date.parse(iso) + 86400000).toISOString().slice(0, 10);

test('built only on its dates, and its link works', () => {
  assert.equal(banner(before(FROM)), ''); assert.equal(banner(after(TO)), '');
  for (const d of [FROM, TO]) assert.match(banner(d), /class="ny"/);
  for (const [, u] of banner(FROM).matchAll(/href="(\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', u)), u);
});
test('in the browser: greeting changes on tap without moving the page, and it goes away after the last day', async () => {
  const srv = await serve(), b = await browser();
  try {
    const page = await openPage(b, srv.base);
    await page.goto(srv.base + '/404.html');
    const put = async (time) => { await page.clock.setFixedTime(new Date(time)); await page.setContent(`<body style="margin:0"><div id="x">${banner(FROM)}</div></body>`); };
    await put(`${TO}T15:59:00Z`);
    // 'wide' stands in for phones whose fonts are wider than ours
    for (const [width, wide] of [[320, 0], [320, 3], [390, 0], [820, 0], [820, 3], [1280, 0]]) {
      await page.locator('.ny-msg').evaluate((e, w) => { e.style.letterSpacing = w + 'px'; }, wide);
      await page.setViewportSize({ width, height: 800 });
      const h = await page.locator('.ny').evaluate((e) => e.offsetHeight);
      for (let i = 1; i <= GREETINGS.length; i++) {
        await page.locator('.ny-go').click();
        assert.equal(await page.locator('.ny-msg').innerText(), GREETINGS[i % GREETINGS.length][1]);
        assert.equal(await page.locator('.ny').evaluate((e) => e.offsetHeight), h, `height at ${width}px`);
        assert.ok(await page.evaluate(() => { const r = (s) => { const g = document.createRange(); g.selectNodeContents(document.querySelector(s)); return g.getBoundingClientRect(); }, m = r('.ny-msg'), t = r('.ny-route'), p = document.querySelector('.ny-main').getBoundingClientRect(); return m.right <= p.right && (m.right <= t.left || m.bottom <= t.top + 8); }), `greeting ${i} fits at ${width}px`);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${width}px`);
    }
    await put(`${TO}T16:00:00Z`);
    assert.equal(await page.locator('.ny').count(), 0);
  } finally { await b.close(); srv.server.close(); }
});
