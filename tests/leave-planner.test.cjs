// Leave planner: the 2027 dates, the best breaks worked out by hand, and the page itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const { CAL, planLeave, tripIdeas } = require('../scripts/leave-planner.cjs');
const { serve, browser, openPage } = require('./helpers.cjs');
const plan = (o) => planLeave({ leave: 14, style: 'mix', kids: 'any', must: '', months: [], today: '2027-01-31', ...o }, CAL);
const holidays = (s) => CAL.school.some(([a, b]) => s >= a && s <= b);

test('public holidays match our holidays guide', () => {
  const body = require('../data/posts/singapore-public-holidays-2027.json').body, M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (const s of Object.keys(CAL.hol).filter((x) => x < '2028')) { const d = new Date(s); assert.ok(body.includes(`${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${d.getUTCDate()} ${M[d.getUTCMonth()]}`), s); }
});
test('known best breaks', () => {
  // 3 days: only the May break gives 9 (15–23 May, leave on 18, 19 and 21)
  const a = plan({ leave: 3 }); assert.deepEqual([a.total, a.used, a.breaks[0].from, a.breaks[0].to], [9, 3, '2027-05-15', '2027-05-23']);
  assert.deepEqual(a.breaks[0].leave, ['2027-05-18', '2027-05-19', '2027-05-21']);
  // One day: any 4-day weekend; three of them for three days
  const b = plan({ leave: 3, style: 'short' }); assert.equal(b.total, 12); assert.equal(b.breaks.length, 3);
  assert.equal(plan({ leave: 1, style: 'short' }).total, 4);
  // Two big trips from 7 days: 9 for 3 in May and 9 for 4
  const c = plan({ leave: 7, style: 'long' }); assert.equal(c.total, 18); assert.equal(c.used, 7);
  assert.equal(plan({ leave: 2, style: 'long' }).breaks.length, 0);
});
test('every plan adds up', () => {
  for (const style of ['short', 'mix', 'long']) for (const kids of ['any', 'with', 'avoid']) for (const leave of [1, 5, 14, 30]) {
    const r = plan({ leave, style, kids, months: [6] }); let end = '';
    assert.ok(r.used <= leave); assert.equal(r.total, r.breaks.reduce((n, b) => n + b.days, 0)); assert.equal(r.used, r.breaks.reduce((n, b) => n + b.leave.length, 0));
    for (const b of r.breaks) {
      assert.ok(b.from > end); end = b.to;
      for (const s of b.leave) { const w = new Date(s).getUTCDay(); assert.ok(w > 0 && w < 6 && !CAL.hol[s], s); assert.notEqual(s.slice(5, 7), '06'); if (kids === 'with') assert.ok(holidays(s) || CAL.schoolExtra.includes(s), s); if (kids === 'avoid') assert.ok(!holidays(s), s); }
    }
  }
});
test('must-have date, swaps and today', () => {
  const x = plan({ must: '2027-10-28', leave: 3 }); assert.ok(x.breaks.some((b) => b.from <= '2027-10-28' && b.to >= '2027-10-28')); assert.equal(x.note, 'big');
  assert.equal(plan({ must: '2027-10-28', months: [10] }).note, 'must');
  assert.ok(!plan({ skip: [['2027-05-15', '2027-05-23']] }).breaks.some((b) => b.from <= '2027-05-23' && b.to >= '2027-05-15'));
  assert.ok(plan({ today: '2027-06-01' }).breaks.every((b) => b.from > '2027-06-01'));
});
test('trip ideas fit the length and season', () => {
  const T = [{ slug: 'a', min: 3, max: 5, months: [5], visa: 'free' }, { slug: 'b', min: 8, max: 12, months: [5], visa: 'visa' }, { slug: 'c', min: 6, max: 12, months: [1], visa: 'free' }];
  assert.deepEqual(tripIdeas({ from: '2027-05-15', to: '2027-05-23', days: 9 }, T, {}).map((t) => t.slug), ['b']);
});
test('the calendar covers the next 60 days (add next year to scripts/leave-planner.cjs)', () => {
  assert.ok(CAL.to >= new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10), `ends ${CAL.to}`);
});
test('the page', async () => {
  const srv = await serve(), b = await browser();
  try {
    const page = await openPage(b, srv.base); await page.clock.setFixedTime(new Date('2027-01-31T04:00:00Z'));
    const text = (s) => page.locator(s).innerText();
    await page.goto(srv.base + '/singapore-leave-planner.html?d=3');
    assert.equal(await text('#sumT'), '9 days off'); assert.match(await text('#breaks'), /Sat 15 May – Sun 23 May[\s\S]*Take 3 days of leave: Tue 18 May, Wed 19 May and Fri 21 May/);
    assert.equal(await page.locator('#cal .lv').count(), 3);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ics')]);
    assert.match(require('fs').readFileSync(await dl.path(), 'utf8'), /DTSTART;VALUE=DATE:20270515\r\nDTEND;VALUE=DATE:20270524/);
    await page.click('.swap[data-i="0"]'); assert.doesNotMatch(await text('#breaks'), /23 May/); await page.click('#noteP .swap'); assert.match(await text('#breaks'), /23 May/);
    await page.click('#more'); assert.equal(await text('#leaveN'), '4');
    await page.click('#months [data-m="5"]'); await page.waitForURL(/no=5/); await page.goto(page.url());
    assert.equal(await page.getAttribute('#months [data-m="5"]', 'aria-pressed'), 'true'); assert.doesNotMatch(await text('#breaks'), / May/);
    await page.goto(srv.base + '/singapore-leave-planner.html?d=99&x=bad_bad&m=zz&s=long&no=77'); assert.match(await text('#sumT'), /days off/);
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
