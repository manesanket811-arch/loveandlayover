// Malaysia trip checker: dates worked out by hand from the published rules, then the page itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const { RULES, tripCheck } = require('../scripts/malaysia-trip.cjs');
const { serve, browser, openPage } = require('./helpers.cjs');
const run = (o) => tripCheck({ today: '2026-12-22', arrive: '2027-01-16', leave: '2027-01-17', via: 'land', bags: 'separate', entries: 'one', people: 1, ...o }, RULES);

test('visa rule by date', () => {
  assert.equal(run({ arrive: '2026-12-31', leave: '2026-12-31' }).visa, 'no');
  assert.equal(run({ arrive: '2027-01-01', leave: '2027-01-01' }).visa, 'yes');
  const ny = run({ arrive: '2026-12-28', leave: '2027-01-04' });
  assert.equal(ny.visa, 'no'); assert.equal(ny.level, 'mid'); assert.match(ny.notes[0][0], /when the rule changes/);
  assert.match(run({ arrive: '2026-12-24', leave: '2026-12-26', entries: 'more' }).notes[0][0], /Coming back in 2027/);
});
test('apply-by date skips weekends and holidays', () => {
  // Arriving Tue 5 Jan: working days before it are 4 Jan, 31, 30, 29, 28, 24, 23 Dec (25 Dec and 1 Jan are holidays)
  const a = run({ arrive: '2027-01-05', leave: '2027-01-05' });
  assert.equal(a.latest, '2026-12-22'); assert.equal(a.status, 'Apply now');
  // Two working days before it: 4 Jan and 31 Dec, so 30 Dec is the last chance
  assert.equal(a.fast, '2026-12-30');
  // Arriving Sat 16 Jan: 15, 14, 13, 12, 11, 8, 7 Jan, so apply by 6 Jan; comfortable by 2 Jan
  const b = run({}); assert.equal(b.latest, '2027-01-06'); assert.equal(b.comfort, '2027-01-02'); assert.equal(b.status, 'You have time');
  assert.equal(run({ today: '2026-12-23', arrive: '2027-01-05', leave: '2027-01-05' }).status, 'Cutting it close');
  assert.equal(run({ today: '2026-12-31', arrive: '2027-01-05', leave: '2027-01-05' }).status, 'Too late for these dates');
  assert.equal(run({ arrive: '2027-08-20', leave: '2027-08-21' }).status, 'Too early to apply');
});
test('stay length, cost, transit and bad dates', () => {
  assert.equal(run({ arrive: '2027-02-15', leave: '2027-03-16' }).notes.length, 0); // 30 days
  assert.match(run({ arrive: '2027-02-15', leave: '2027-03-17' }).notes[0][0], /over 30 days/); // 31 days
  assert.equal(run({ people: 4 }).cost, 620);
  assert.equal(run({ via: 'transit', bags: 'through' }).visa, 'ask');
  assert.equal(run({ via: 'transit', bags: 'separate' }).visa, 'yes');
  assert.ok(run({ arrive: '2026-12-20', leave: '2026-12-21' }).error);
  assert.ok(run({ leave: '2027-01-10' }).error);
  assert.ok(run({ arrive: '2028-01-02', leave: '2028-01-03' }).error);
});
test('the holiday list covers at least the next 60 days (add next year to scripts/malaysia-trip.cjs)', () => {
  const soon = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  assert.ok(RULES.until >= soon, `the list ends ${RULES.until}`);
});
test('the page', async () => {
  const srv = await serve(), b = await browser();
  try {
    const page = await openPage(b, srv.base);
    await page.clock.setFixedTime(new Date('2026-12-22T04:00:00Z'));
    await page.goto(srv.base + '/malaysia-trip-checker.html?d=2027-01-05&l=2027-01-05&v=land&n=4');
    assert.equal(await page.locator('#vTitle').innerText(), 'You need a visa');
    assert.match(await page.locator('#byDate').innerText(), /22 Dec/);
    assert.match(await page.locator('#cost').innerText(), /RM620/);
    // The arrival card moves to MyNIISe on 1 January 2027 (issue #130)
    assert.match(await page.locator('main').innerText(), /MyNIISe app .*health declaration too/);
    await page.fill('#arrive', '2026-12-29'); await page.fill('#leave', '2026-12-30');
    assert.doesNotMatch(await page.locator('main').innerText(), /health declaration too/);
    assert.equal(await page.locator('#vTitle').innerText(), 'No visa needed');
    assert.equal(await page.locator('#visaCards').isVisible(), false);
    await page.check('input[name="v"][value="transit"]', { force: true });
    assert.equal(await page.locator('#leaveBox').isVisible(), false);
    assert.equal(await page.locator('#bagsBox').isVisible(), true);
    await page.waitForURL(/v=transit/, { timeout: 5000 });
    assert.equal(await page.locator('#vTitle').innerText(), 'Ask your airline first');
    // The result image and calendar file download without errors
    await page.goto(srv.base + '/malaysia-trip-checker.html?d=2027-01-16&l=2027-01-16&v=land');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#cal')]);
    assert.match(require('fs').readFileSync(await dl.path(), 'utf8'), /DTSTART;VALUE=DATE:20270106/);
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
