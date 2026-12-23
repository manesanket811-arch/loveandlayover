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

test('homepage stays short: at most 11 top-level sections', () => {
  assert.ok(sections.length <= 11, `${sections.length} sections`);
});
test('proof strip sits between the hero text and the departure board, with real numbers only', () => {
  const p = home.indexOf('class="proof"'), b = home.indexOf('class="dboard"');
  assert.ok(p > 0 && p < b, 'proof before the board');
  assert.match(home, /<b data-count>45K\+<\/b> community/);
  assert.match(home, /<b data-count>20\+<\/b> brand partners/);
});
test('hero links to the newsletter box on the page', () => {
  assert.match(home, /class="hero-nl" href="#newsletter"/);
  assert.match(home, /<section[^>]*id="newsletter"[^>]*>[\s\S]*?data-beehiiv-form=/);
});
test('every section has a tracking name and the tracking script is there', () => {
  const unnamed = sections.filter((s) => !/data-sec=|month-picks/.test(s));
  assert.deepEqual(unnamed, []);
  assert.match(home, /home_section_view/);
  assert.match(home, /home_click/);
});
test('Hindi guides are linked from the homepage', () => {
  assert.ok((home.match(/class="hindi-line"[\s\S]*?<\/div>/)[0].match(/href="\/blog\/[^"]+"/g) || []).length >= 3);
});
test('journey map and Klook picks moved to the Travel hub', () => {
  const travel = read('travel.html');
  assert.match(travel, /<!-- journey:start -->\s*<section[\s\S]*?<!-- journey:end -->/);
  assert.match(travel, /<!-- klook:start -->\s*<section class="section klook-home"[\s\S]*?<!-- klook:end -->/);
  assert.ok(!home.includes('klook-home') && !home.includes('journey:start'), 'not on the homepage any more');
});
test('guides section: all six cards are there, and the new guides row works (issue #94)', () => {
  const g = home.slice(home.indexOf('data-sec="guides"')), sec = g.slice(0, g.indexOf('</section>'));
  assert.equal((sec.match(/<a class="card/g) || []).length, 6, 'a missing card leaves a hole in the grid');
  const row = sec.slice(sec.indexOf('New guides'), sec.indexOf('lang="hi"'));
  const links = [...row.matchAll(/href="\/blog\/([\w-]+)\.html"/g)].map((m) => m[1]);
  assert.ok(links.length >= 6 && new Set(links).size === links.length);
  for (const s of links) assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', 'blog', `${s}.html`)), s);
});
