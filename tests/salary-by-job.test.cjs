// Salary by job: the official figures, the search, and the 2027 pass check worked out by hand.
const test = require('node:test');
const assert = require('node:assert/strict');
const { DATA, JOBS, GROUPS, RUNS, NAMES, POPULAR, LICENSED, passCheck, findJobs } = require('../scripts/salary-by-job.cjs');
const { RULES } = require('../scripts/build-salary-calc.cjs');
const { serve, browser, openPage } = require('./helpers.cjs');
const R = { ep: RULES.ep.y2027, sp: RULES.sp.y2027 };

test('every job has sensible figures, a unique link and a group', () => {
  assert.ok(JOBS.length > 500);
  assert.equal(new Set(JOBS.map((j) => j.id)).size, JOBS.length);
  for (const j of JOBS) {
    assert.ok(GROUPS.includes(j.group), `${j.label}: no group`);
    for (const p of [j.gross, j.basic]) assert.ok(p.length === 3 && p[0] > 500 && p[0] <= p[1] && p[1] <= p[2], j.label);
    assert.ok(j.basic[1] <= j.gross[1], j.label);
  }
});
test('names, groups and lists only mention jobs in the data', () => {
  const names = new Set(DATA.jobs.map((j) => j.name));
  for (const n of [...RUNS.map((r) => r[0]), ...Object.keys(NAMES), ...POPULAR, ...LICENSED]) assert.ok(names.has(n), `not in the data: ${n}`);
});
test('people find their job by the words they use', () => {
  const first = (q) => findJobs(JOBS.map((j) => ({ ...j, pop: POPULAR.includes(j.official) })), q)[0]?.label;
  assert.equal(first('software engineer'), 'Software engineer / developer');
  assert.equal(first('staff nurse'), 'Registered nurse');
  assert.equal(first('Chef'), 'Chef');
  assert.equal(first('accountant'), 'Accountant');
  assert.equal(first('data analyst'), 'Data analyst');
  assert.equal(first('zzz'), undefined);
});
test('pass check', () => {
  // Age 30 is 7 of 22 steps: EP 6000 + 5500 × 7/22 = 7750; S Pass 3600 + 1500 × 7/22 = 4077 (rounded)
  const a = passCheck([5697, 7605, 10830], 30, false, R);
  assert.deepEqual([a.ep, a.sp, a.epFit, a.spFit, a.short], [7750, 4077, 'some', 'yes', 'EP if higher paid']);
  // Same pay at 23 or below needs S$6,000; financial services at 45 needs S$12,700
  assert.equal(passCheck([5697, 7605, 10830], 21, false, R).epFit, 'yes');
  const f = passCheck([5697, 7605, 10830], 50, true, R); assert.equal(f.ep, 12700); assert.equal(f.epFit, 'no'); assert.equal(f.spFit, 'yes');
  assert.equal(passCheck([1500, 1600, 1700], 30, false, R).short, 'Below S Pass');
});
test('the page', async () => {
  const srv = await serve(), b = await browser();
  try {
    const page = await openPage(b, srv.base);
    await page.goto(srv.base + '/singapore-salary-by-job.html');
    const text = (s) => page.locator(s).innerText();
    assert.equal(await text('#name'), 'Software engineer / developer');
    assert.match(await text('#mid'), /7,808/); assert.match(await text('#midInr'), /5\.5 lakh a month, or ₹65\.6 lakh a year/);
    assert.equal(await text('#epT'), 'Only higher pay meets it');
    await page.fill('#q', 'nurse');
    assert.equal(await text('#name'), 'Registered nurse');
    assert.equal(await page.locator('#lic').isVisible(), true);
    await page.fill('#q', 'enrolled nurse'); assert.equal(await text('#name'), 'Enrolled nurse');
    await page.fill('#q', 'zzzz'); assert.match(await text('#hitsLabel'), /No match/); assert.equal(await text('#name'), 'Enrolled nurse');
    // From the full list, and back from a shared link
    await page.click('.grp summary >> nth=0');
    await page.click('.grp[open] button:has-text("DevOps engineer")');
    assert.equal(await text('#name'), 'DevOps engineer');
    await page.fill('#age', '23');
    assert.equal(await text('#epT'), 'Typical pay meets it');
    assert.match(await page.locator('.grp tr[data-id="devops-engineer"] .badge').textContent(), /EP level/);
    await page.goto(page.url());
    assert.equal(await text('#name'), 'DevOps engineer'); assert.equal(await page.inputValue('#age'), '23');
    // The calculator opens with the same pay and age
    await page.click('#calcLink');
    await page.waitForURL(/salary-calculator.*hh=/); // the calculator has read the link
    assert.equal(await page.inputValue('#age'), '23');
    assert.match(page.url(), /s=6450/);
    // Odd links fall back to the first job
    await page.goto(srv.base + '/singapore-salary-by-job.html?job=constructor&a=999');
    assert.equal(await text('#name'), 'Software engineer / developer');
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
