// Destination guide redesign (issue #61): every guide gets the month strip from real climate data,
// quick facts and fact cards; the climate file covers every guide city.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { CITY, INR } = require('../scripts/guide-data.cjs');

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

// Issue #64: no guide is left with a single short plan, the plans match the days, and day costs
// use the guide's own currency; old "budget traveller" breakdowns and fixed USD rates are gone.
test('every guide has 3/5/7 (or 3/5) day plans that match its days and currency', () => {
  for (const s of slugs) {
    const g = require(path.join(__dirname, '..', 'data', 'guides', `${s}.json`));
    const it = g.sections.find((x) => x.id === 'itineraries');
    assert.ok(it && Array.isArray(it.plans) && it.plans.length >= 2, `${s}: plans`);
    assert.equal(it.days.length, Math.max(...it.plans), `${s}: days match the longest plan`);
    const cur = (g.badges.budget.match(/^[^\d\s]+|^[A-Z]{3}/) || [''])[0].trim();
    assert.ok(it.days[0].cost.startsWith(cur), `${s}: day 1 cost "${it.days[0].cost}" should use ${cur}`);
    // Later days may be costed in a neighbour's currency (Macau's Hong Kong days use HK$)
    for (const d of it.days) assert.ok(Object.keys(INR).some((k) => d.cost.startsWith(k)), `${s}: "${d.title}" cost "${d.cost}" has no known currency`);
    const text = g.sections.map((x) => x.html || '').join(' ');
    assert.doesNotMatch(text, /Budget Breakdown|Exchange rate: 1 /, `${s}: stale budget block or fixed rate`);
  }
});

test('the "how many days" answer reads as places, not travel steps', () => {
  for (const s of slugs) {
    const html = fs.readFileSync(path.join(SITE, `${s}.html`), 'utf8');
    const m = html.match(/"text": "(\d days covers the highlights[^"]*)"/);
    if (!m) continue;
    assert.doesNotMatch(m[1], /\b(?:add|adds|and|highlights:) (?:Fly to|To|Train to|Back to)\b/, `${s}: ${m[1].slice(0, 160)}`);
  }
});

// Issue #132: longer plans for the guides people search for by length
test('Georgia, Uzbekistan and Macau have a longer fourth plan, with its tab and FAQ answer', () => {
  for (const [s, n] of [['georgia', 14], ['uzbekistan', 14], ['macau', 10]]) {
    const html = fs.readFileSync(path.join(SITE, `${s}.html`), 'utf8');
    assert.match(html, new RegExp(`id="itinerary-${n}" data-plan="${n}"`), `${s}: tab`);
    assert.match(html, new RegExp(`${n} days leave time for `), `${s}: FAQ`);
    assert.equal(html.split(`<span class="day-plan">${n}-day plan</span>`).length - 1, n - 7, `${s}: extra days`);
  }
});
test('every country guide shows when it was checked, at the top and at the end', () => {
  const dir = path.join(__dirname, '..', 'site', 'destinations');
  for (const f of fs.readdirSync(dir).filter((x) => x !== 'index.html')) {
    const h = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.match(h, /class="post-meta-row"><span>Checked [A-Z][a-z]+ 20\d\d<\/span>/, f);
    assert.match(h, /exchange rates in [A-Z][a-z]+ 20\d\d\. Daily budgets are approximate, from [A-Z][a-z]+ 20\d\d\./, f);
  }
});
test('Hindi links: listed pages have the line, and Hindi guides end with Hindi guides', () => {
  const site = path.join(__dirname, '..', 'site'), { pages } = require('../data/hindi-links.json');
  for (const [page, slugs] of Object.entries(pages)) {
    const h = fs.readFileSync(path.join(site, page), 'utf8');
    assert.equal(h.split('class="hi-line"').length, 2, page);
    for (const s of slugs) assert.ok(h.includes(`href="/blog/${s}.html" hreflang="hi"`) && fs.existsSync(path.join(site, 'blog', `${s}.html`)), `${page}: ${s}`);
  }
  const dir = path.join(__dirname, '..', 'data', 'posts');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('-hindi.json'))) {
    const hi = require(path.join(dir, f)).related.filter((r) => r.endsWith('-hindi'));
    assert.ok(new Set(hi).size >= 2, `${f}: ${hi.length} Hindi guides at the end`);
  }
});
