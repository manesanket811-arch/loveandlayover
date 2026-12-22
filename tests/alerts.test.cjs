// Homepage notice (issue #75): data is valid, links work, and the wording switches and ends on time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { pickAlert } = require('../scripts/site-alert.cjs');
const { alerts } = require('../data/alerts.json');

test('homepage alerts', async (t) => {
  await t.test('entries are valid and link to real pages', () => {
    for (const a of alerts) {
      for (const d of [a.from, a.to, ...a.texts.map((x) => x.from)]) assert.match(d, /^\d{4}-\d{2}-\d{2}$/, a.id);
      assert.ok(a.from <= a.to && a.cta, a.id);
      assert.equal(a.texts[0].from, a.from, `${a.id}: the first text must start with the alert`);
      assert.deepEqual(a.texts.map((x) => x.from), a.texts.map((x) => x.from).sort(), `${a.id}: texts in date order`);
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', a.url)), `${a.id}: ${a.url} missing`);
    }
  });
  await t.test('wording switches on the day and the notice ends', () => {
    const x = [{ id: 'x', from: '2026-12-22', to: '2027-01-31', texts: [{ from: '2026-12-22', text: 'before' }, { from: '2027-01-01', text: 'after' }] }];
    assert.equal(pickAlert(x, '2026-12-21'), null);
    assert.equal(pickAlert(x, '2026-12-31').text, 'before');
    assert.equal(pickAlert(x, '2027-01-01').text, 'after');
    assert.equal(pickAlert(x, '2027-02-01'), null);
  });
});
