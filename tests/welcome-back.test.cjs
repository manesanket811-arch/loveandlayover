// Returning visitors (issue #60): reading history stays in the browser; the homepage shows
// "Welcome back: continue reading" for an unfinished page and puts the visitor's topic first.
const assert = require('node:assert/strict');
const { serve, browser, openPage, slowTest } = require('./helpers.cjs');

slowTest('welcome back', async (t) => {
  const srv = await serve();
  const b = await browser();
  try {
    const page = await openPage(b, srv.base, 390);
    await t.test('a first visit shows no card and the normal order', async () => {
      await page.goto(srv.base + '/');
      await page.waitForTimeout(1600);
      assert.equal(await page.locator('.wb').count(), 0);
      assert.equal(await page.getAttribute('html', 'data-fav'), null);
    });
    await t.test('reading part of a travel guide is remembered', async () => {
      await page.goto(srv.base + '/destinations/japan.html');
      await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.4));
      await page.waitForTimeout(300);
      await page.goto(srv.base + '/');
      const h = await page.evaluate(() => JSON.parse(localStorage.getItem('ll-history')));
      assert.equal(h[0].u, '/destinations/japan.html');
      assert.equal(h[0].j, 'travel');
      assert.ok(h[0].pc > 0.3 && h[0].pc < 0.5, `progress ${h[0].pc}`);
    });
    await t.test('the homepage says welcome back and puts Travel first', async () => {
      await page.waitForSelector('.wb.on', { timeout: 4000 });
      assert.match(await page.locator('.wb b').innerText(), /Japan/);
      assert.equal(await page.getAttribute('.wb a', 'href'), '/destinations/japan.html');
      assert.equal(await page.getAttribute('html', 'data-fav'), 'travel');
      const first = await page.evaluate(() => [...document.querySelectorAll('.st-card')].map((c) => [c.getBoundingClientRect(), c]).sort(([a], [b]) => a.top - b.top || a.left - b.left)[0][1].querySelector('.st-all').getAttribute('href'));
      assert.equal(first, '/travel.html');
    });
    await t.test('closing it keeps it closed for the visit', async () => {
      await page.click('.wb button');
      await page.goto(srv.base + '/');
      await page.waitForTimeout(1600);
      assert.equal(await page.locator('.wb').count(), 0);
    });
    await t.test('a finished page is not offered again', async () => {
      await page.evaluate(() => sessionStorage.clear());
      await page.goto(srv.base + '/destinations/japan.html');
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      await page.goto(srv.base + '/');
      await page.waitForTimeout(1600);
      assert.equal(await page.locator('.wb').count(), 0);
    });
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
