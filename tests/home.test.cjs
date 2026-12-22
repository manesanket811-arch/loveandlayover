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
  assert.match(home, /<b data-count>14\+<\/b> brand partners/);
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
