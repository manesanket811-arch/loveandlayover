// Destination guide redesign (issue #61): every guide gets the month strip from real climate data,
// quick facts and fact cards; the climate file covers every guide city.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { CITY } = require('../scripts/guide-data.cjs');

const SITE = path.join(__dirname, '..', 'site', 'destinations');
const slugs = fs.readdirSync(path.join(__dirname, '..', 'data', 'guides')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const climate = require('../data/climate.json').cities;

test('climate data covers every guide city with 12 sane months', () => {
  for (const s of Object.keys(CITY)) {
    const c = climate[s];
    assert.ok(c, `${s}: run node scripts/fetch-climate.cjs ${s}`);
    assert.equal(c.months.length, 12, s);
    for (const m of c.months) { assert.ok(m.hi > -30 && m.hi < 50 && m.lo <= m.hi && m.rain >= 0, `${s}: ${JSON.stringify(m)}`); }
    assert.match(c.tz, /^[A-Za-z_]+\/[A-Za-z_]+/, s);
  }
});

test('every guide has the month strip, quick facts and fact cards', () => {
  for (const s of slugs) {
    const html = fs.readFileSync(path.join(SITE, `${s}.html`), 'utf8');
    assert.equal((html.match(/class="mstrip"/g) || []).length, 1, `${s}: month strip`);
    assert.equal((html.match(/class="ms-m/g) || []).length, 12, `${s}: 12 months`);
    assert.match(html, /class="qfacts"/, `${s}: quick facts`);
    assert.ok((html.match(/class="fcard"/g) || []).length >= 3, `${s}: fact cards`);
    const dishes = (html.match(/<ul class="dishes">([\s\S]*?)<\/ul>/) || [, ''])[1];
    assert.ok(!/<\/strong>\s*—/.test(dishes), `${s}: stray dash in dishes`);
  }
});

test('every guide has the new sections: getting there, where to stay, veg food and a budget split', () => {
  const extras = require('../data/guide-extras.json').guides;
  for (const s of slugs) {
    const x = extras[s];
    assert.ok(x, `${s}: add it to data/guide-extras.json`);
    assert.ok(x.fly && (x.fly.sg || x.fly.in), `${s}: fly`);
    assert.ok(Array.isArray(x.stay) && x.stay.length >= 2 && x.stay.every((r) => r.length >= 2 && r[0] && r[1]), `${s}: stay`);
    assert.ok(x.veg && x.veg.length > 40, `${s}: veg`);
    const tot = ['stay', 'food', 'transport', 'sights'].reduce((t, k) => t + (x.split[k] || 0), 0);
    assert.equal(tot, 100, `${s}: split adds to ${tot}`);
    const html = fs.readFileSync(path.join(SITE, `${s}.html`), 'utf8');
    for (const id of ['getting-there', 'where-to-stay']) assert.match(html, new RegExp(`id="${id}"`), `${s}: ${id}`);
    assert.match(html, /class="vegbox"/, `${s}: veg box`);
    assert.match(html, /class="csplit"/, `${s}: budget split`);
  }
});
