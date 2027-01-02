// Homepage layout (issue #59): short and focused, proof right under the hero, newsletter reachable
// from the hero, every section tracked, and the moved sections still live on the Travel hub.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'site', f), 'utf8');
const home = read('index.html');
const main = home.slice(home.indexOf('<main'), home.indexOf('</main>'));
const sections = main.match(/<section\b[^>]*>/g) || [];

test('homepage stays short: at most 9 top-level sections and 75 links', () => {
  assert.ok(sections.length <= 9, `${sections.length} sections`);
  const links = (main.match(/<a\b[^>]*href=/g) || []).length;
  assert.ok(links <= 75, `${links} links`);
});
test('"What brings you here?" comes first: three cards, each with one page to start with', () => {
  const st = home.slice(home.indexOf('id="start"'), home.indexOf('class="proof"'));
  assert.ok(st.length > 0, 'the cards come before the proof strip');
  assert.equal((st.match(/class="st-card"/g) || []).length, 3);
  assert.equal((st.match(/class="st-first"/g) || []).length, 3);
  for (const [, u] of st.matchAll(/href="(\/[^"#]*)"/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', u.endsWith('/') ? `${u}index.html` : u)), u);
});
test('proof strip shows real numbers only', () => {
  assert.match(home, /<b data-count>45K\+<\/b> community/);
  assert.match(home, /<b data-count>20\+<\/b> brand partners/);
});
test('no weekly email sign-up on the homepage while it is switched off', () => {
  assert.doesNotMatch(home, /class="hero-nl"/);
  assert.doesNotMatch(home, /id="newsletter"/);
});
test('every section has a tracking name and the tracking script is there', () => {
  const unnamed = sections.filter((s) => !/data-sec=/.test(s));
  assert.deepEqual(unnamed, []);
  assert.match(home, /home_section_view/);
  assert.match(home, /home_click/);
});
test('Hindi guides are linked from the homepage', () => {
  assert.ok((home.match(/class="hindi-line"[\s\S]*?<\/div>/)[0].match(/href="\/blog\/[^"]+"/g) || []).length >= 3);
});
test('departure board, month picks, journey map and Klook picks live on the Travel hub', () => {
  const travel = read('travel.html');
  assert.match(travel, /<!-- journey:start -->\s*<section[\s\S]*?<!-- journey:end -->/);
  assert.match(travel, /<!-- klook:start -->\s*<section class="section klook-home"[\s\S]*?<!-- klook:end -->/);
  assert.match(travel, /<!-- month:start -->\s*<section class="section month-picks"[\s\S]*?<!-- month:end -->/);
  assert.equal((travel.match(/class="dboard"/g) || []).length, 1);
  for (const x of ['dboard', 'month-picks', 'shorts-row', 'class="jc"']) assert.ok(!home.includes(x), `${x} is not on the homepage any more`);
  assert.ok(!home.includes('klook-home') && !home.includes('journey:start'), 'not on the homepage any more');
});
test('guides section: three guides, each with its card', () => {
  const g = home.slice(home.indexOf('data-sec="guides"')), sec = g.slice(0, g.indexOf('</section>'));
  assert.equal((sec.match(/<a class="card/g) || []).length, 3, 'a missing card leaves a hole in the grid');
});
test('budget globe: every place has a guide, a price and a position, and the slider reaches them all', () => {
  const g = home.slice(home.indexOf('<!-- globe:start -->'), home.indexOf('<!-- globe:end -->'));
  const places = JSON.parse(g.match(/id="gb-data">([\s\S]*?)<\/script>/)[1]);
  const costs = require('../data/trip-finder.json').destinations;
  assert.equal(places.length, Object.keys(costs).length);
  for (const p of places) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', 'destinations', `${p.s}.html`)), p.s);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', p.i)), p.i);
    assert.equal(p.c, costs[p.s].flights[0] + 5 * costs[p.s].daily[0], p.s);
    assert.ok(Math.abs(p.la) <= 90 && Math.abs(p.lo) <= 180, p.s);
  }
  assert.equal(+g.match(/id="gbBudget"[^>]*max="(\d+)"/)[1] >= Math.max(...places.map((p) => p.c)), true);
  assert.match(g, new RegExp(`<b id="gbNum"[^>]*>${places.filter((p) => p.c <= 70000).length} of our ${places.length} places</b>`));
  assert.match(g, /data-src="\/js\/globe\.js(\?v=[\w-]+)?"/);   // loaded late, never with the page
  assert.doesNotMatch(home, /<script[^>]* src="\/js\/globe\.js/);
  const pic = (n) => path.join(__dirname, '..', 'site', 'assets', 'globe', `${n}.webp`);
  for (const n of ['world-2048', 'world-4096', ...places.map((p) => p.s)]) assert.ok(fs.statSync(pic(n)).size < 7e5, n);
  assert.match(g, /Sentinel-2 cloudless by EOX[\s\S]*CC BY 4\.0/);   // the licence asks for this credit
  for (const p of places) assert.doesNotThrow(() => new Date().toLocaleTimeString('en-IN', { timeZone: p.tz }), `${p.s} needs a time zone`), assert.ok(p.tz, p.s);
  assert.match(g, /id="gbMove"/);   // moving pictures need a pause button
});
