// Move planner (issue #52): the plan logic worked out by hand, then the page in a browser:
// a shared link rebuilds the same plan, ticks survive a reload, and the calendar file is valid.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { serve, browser, openPage } = require('./helpers.cjs');
const { RULES } = require('../scripts/build-salary-calc.cjs');
const { buildPlan } = require('../scripts/move-plan.cjs');

const base = { date: '2027-03-01', who: 'single', kids: 0, age: 23, salary: 7000, sector: 'gen', home: 'hdb', school: 'none', offer: 'yes' };
const plan = (o) => buildPlan(Object.assign({}, base, o), RULES);
const ids = (p) => p.phases.flatMap((ph) => ph.steps.map((s) => s.id));

test('plan logic', async (t) => {
  await t.test('EP minimum switches to the 2027 table from 1 January 2027', () => {
    assert.equal(plan({ date: '2026-12-31' }).epMin, 5600);
    assert.equal(plan({ date: '2027-01-01' }).epMin, 6000);
    assert.equal(plan({ age: 45, sector: 'fin' }).epMin, 12700);
  });
  await t.test('pass checks', () => {
    assert.equal(plan({ salary: 5900 }).checks[0].ok, false);
    assert.equal(plan({ salary: 6000 }).checks[0].ok, true);
    assert.equal(plan({}).checks.length, 1, 'no family check when moving alone');
    const fam = plan({ who: 'couple', salary: 5999 }).checks.find((c) => c.id === 'dp');
    assert.equal(fam.ok, false);
  });
  await t.test('steps follow the household and offer', () => {
    assert.ok(!ids(plan({})).includes('dp'));
    assert.ok(ids(plan({ who: 'couple' })).includes('dp'));
    assert.ok(ids(plan({ who: 'family', kids: 2, school: 'local' })).includes('aeis'));
    assert.ok(ids(plan({ who: 'family', kids: 2, school: 'intl' })).includes('school'));
    assert.ok(!ids(plan({})).includes('job'));
    assert.ok(ids(plan({ offer: 'no' })).includes('job'));
  });
  await t.test('dates count from the moving day', () => {
    const steps = plan({}).phases.flatMap((p) => p.steps);
    const by = Object.fromEntries(steps.map((s) => [s.id, s.date]));
    assert.equal(by.sim, '2027-03-01');
    assert.equal(by.arrival, '2027-02-26');
    assert.equal(by.ipa, '2027-01-04');
    assert.deepEqual(steps.map((s) => s.date), steps.map((s) => s.date).slice().sort(), 'steps are in date order');
  });
  await t.test('flat cash: deposit + first month + 0.4% stamp duty on a year', () => {
    // HDB S$2,800–4,000 × 2.048
    assert.deepEqual(plan({}).money.upfront, [5734, 8192]);
    assert.deepEqual(plan({ home: 'none' }).money.upfront, [0, 0]);
  });
  await t.test('every step links to a page that exists', () => {
    const p = plan({ who: 'family', kids: 1, school: 'local', offer: 'no' });
    for (const s of p.phases.flatMap((ph) => ph.steps)) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', s.url)), `${s.id}: ${s.url}`);
    }
  });
});

test('move planner page', async (t) => {
  const srv = await serve();
  const b = await browser();
  try {
    const page = await openPage(b, srv.base, 390);
    await t.test('a shared link rebuilds the plan', async () => {
      await page.goto(srv.base + '/singapore-move-planner.html?d=2027-03-01&o=no&w=family&k=2&sc=local&s=5000&a=30&sec=gen&h=condo');
      assert.equal(await page.locator('#kidsRow').isVisible(), true);
      assert.equal(await page.locator('.chk.no').count(), 2, 'EP and DP both fail at S$5,000');
      assert.equal(await page.locator('[data-id="aeis"]').count(), 1);
      assert.equal(await page.locator('[data-id="job"]').count(), 1);
      assert.match(await page.locator('#cdLabel').innerText(), /1 Mar 2027/i);
    });
    await t.test('ticks survive a reload', async () => {
      await page.locator('[data-id="job"]').check();
      await page.locator('[data-id="ipa"]').check();
      await page.goto(srv.base + '/singapore-move-planner.html');
      assert.equal(await page.locator('[data-id="job"]').isChecked(), true);
      assert.match(await page.locator('#cdText').innerText(), /^2 of \d+ steps done/);
      assert.equal(await page.locator('.st.next').count(), 1);
    });
    await t.test('calendar file', async () => {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#ics').click()]);
      const ics = fs.readFileSync(await dl.path(), 'utf8');
      assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
      assert.match(ics, /DTSTART;VALUE=DATE:20270301/);
      assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, (ics.match(/END:VEVENT/g) || []).length);
      assert.match(ics, /END:VCALENDAR$/);
    });
    assert.deepEqual(page.errors, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no sideways scroll on a phone');
  } finally { await b.close(); srv.server.close(); }
});
