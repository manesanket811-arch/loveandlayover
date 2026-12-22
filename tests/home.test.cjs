// Homepage layout (issues #59, #81): short and focused, the couple and the departure board first, newsletter reachable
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
test('the couple come first, then the departure board; only real numbers are shown', () => {
  const p = home.indexOf('/assets/self/home-jewel.webp" alt='), b = home.indexOf('class="dboard"'), j = home.indexOf('data-sec="journeys"');
  assert.ok(p > 0 && p < b && b < j, 'photo, board, then Move, Live and Travel');
  assert.match(home, /<b data-count>45K\+<\/b> community/);
  assert.match(home, /<b data-count>14\+<\/b> brand partners/);
});
test('hero links to the newsletter box on the page', () => {
  assert.match(home, /class="hero-nl" href="#newsletter"/);
  assert.match(home, /<section[^>]*id="newsletter"[^>]*>[\s\S]*?data-beehiiv-form=/);
});
test('every section has a tracking name and the tracking script is there', () => {
  const unnamed = sections.filter((s) => !/data-sec=/.test(s));
  assert.deepEqual(unnamed, []);
  assert.match(home, /home_section_view/);
  assert.match(home, /home_click/);
});
test('Hindi guides are linked from the homepage', () => {
  assert.ok((home.match(/class="hindi-line[^"]*"[\s\S]*?<\/div>/)[0].match(/href="\/blog\/[^"]+"/g) || []).length >= 3);
});
test('journey map and Klook picks moved to the Travel hub', () => {
  const travel = read('travel.html');
  assert.match(travel, /<!-- journey:start -->\s*<section[\s\S]*?<!-- journey:end -->/);
  assert.match(travel, /<!-- klook:start -->\s*<section class="section klook-home"[\s\S]*?<!-- klook:end -->/);
  assert.ok(!home.includes('klook-home') && !home.includes('journey:start'), 'not on the homepage any more');
});

const { serve, browser, openPage } = require('./helpers.cjs');
test('in the browser: night look by default, light on request, offer check and dates work', async () => {
  const srv = await serve(), b = await browser();
  try {
    const ctx = await b.newContext({ colorScheme: 'light', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.route((u) => !u.href.startsWith(srv.base), (r) => r.abort());
    await page.clock.setFixedTime(new Date('2026-12-23T04:00:00Z'));
    await page.goto(srv.base + '/');
    assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
    const photo = await page.locator('.hn-photo').boundingBox();
    assert.ok(photo.y + photo.height < 844, 'their photo is on the first phone screen');
    assert.equal(await page.locator('[data-now="holiday"] b').innerText(), 'In 2 days');
    assert.match(await page.locator('.ab').innerText(), /ends on 31 December/);
    // S$9,000 is MOM's 2027 minimum at 35
    await page.fill('#hnSal', '9500'); await page.locator('#hnAge').fill('35');
    assert.equal(await page.locator('#hnMin').innerText(), 'S$9,000');
    assert.match(await page.locator('#hnSay').innerText(), /clears it by S\$500/);
    assert.equal(await page.getAttribute('#hnFull', 'href'), '/singapore-salary-calculator.html?s=9500&a=35&w=y2027');
    await page.click('#themeBtn'); await page.reload();
    assert.equal(await page.getAttribute('html', 'data-theme'), 'light', 'the choice is remembered');
    assert.deepEqual(errors, []);
  } finally { await b.close(); srv.server.close(); }
});
