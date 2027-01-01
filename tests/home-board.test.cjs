// Departure board on the Travel page (issue #54): rows come from the destination guides, link to real
// pages, show each guide's visa status, and flip to new destinations without errors.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { serve, browser, openPage, slowTest } = require('./helpers.cjs');
const { loadGuides } = require('../scripts/guide-data.cjs');

const LABEL = { free: 'Visa-free', arrival: 'On arrival', evisa: 'E-visa', visa: 'Visa needed' };

slowTest('departure board', async (t) => {
  const srv = await serve();
  const b = await browser();
  try {
    const page = await openPage(b, srv.base);
    await page.goto(srv.base + '/travel.html');
    const read = () => page.$$eval('.db-row', (rs) => rs.map((r) => ({ href: r.getAttribute('href'), name: r.querySelector('.db-sr').textContent, visa: r.querySelector('.db-visa').textContent })));
    const guides = Object.fromEntries(loadGuides().map((g) => [g.slug, g]));
    await t.test('rows match the guides', async () => {
      const rows = await read();
      assert.equal(rows.length, 6);
      for (const r of rows) {
        const slug = r.href.match(/^\/destinations\/([a-z-]+)\.html$/)[1];
        assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', r.href)), r.href);
        assert.equal(r.name, guides[slug].name);
        assert.equal(r.visa, LABEL[guides[slug].visaType], `${slug} visa`);
      }
    });
    await t.test('rows flip to new destinations, still matching the guides', async () => {
      const before = (await read()).map((r) => r.href).join();
      await page.waitForTimeout(7000); // tests run with reduced motion: one flip every 6 s
      const after = await read();
      assert.notEqual(after.map((r) => r.href).join(), before);
      for (const r of after) assert.equal(r.visa, LABEL[guides[r.href.match(/([a-z-]+)\.html$/)[1]].visaType]);
      assert.equal(new Set(after.map((r) => r.href)).size, after.length, 'no destination shown twice');
    });
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
