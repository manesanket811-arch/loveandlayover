// Festival themes (issue #58): the calendar is valid, every festival links to a real page and has a
// decoration, and the calendar never runs out (it must reach at least 6 months ahead).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { pick, DECO } = require('../scripts/festival-deco.cjs');
const { festivals } = require('../data/festivals.json');

const iso = (d) => d.toISOString().slice(0, 10);

test('festival calendar', async (t) => {
  await t.test('entries are valid and link to real pages', () => {
    for (const f of festivals) {
      assert.match(f.from, /^\d{4}-\d{2}-\d{2}$/, f.id); assert.match(f.to, /^\d{4}-\d{2}-\d{2}$/, f.id);
      assert.ok(f.from <= f.to, `${f.id}: from after to`);
      assert.ok(DECO[f.deco], `${f.id}: unknown decoration ${f.deco}`);
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', f.url.split('#')[0])), `${f.id}: ${f.url} missing`);
      assert.ok(f.text && f.cta && f.emoji, `${f.id}: text, cta and emoji`);
    }
  });
  await t.test('festivals do not overlap', () => {
    const s = [...festivals].sort((a, b) => a.from.localeCompare(b.from));
    for (let i = 1; i < s.length; i++) assert.ok(s[i].from > s[i - 1].to, `${s[i - 1].id} overlaps ${s[i].id}`);
  });
  await t.test('pick() finds the festival for a date', () => {
    assert.equal(pick(festivals, '2026-12-25').deco, 'xmas');
    assert.equal(pick(festivals, '2027-02-06').deco, 'cny');
    assert.equal(pick(festivals, '2027-06-15'), null);
  });
  await t.test('the calendar reaches at least 6 months ahead (add next year\'s festivals to data/festivals.json)', () => {
    const last = festivals.map((f) => f.to).sort().pop();
    const soon = new Date(); soon.setUTCMonth(soon.getUTCMonth() + 6);
    assert.ok(last >= iso(soon), `the last festival ends ${last}; add entries beyond ${iso(soon)}`);
  });
});
