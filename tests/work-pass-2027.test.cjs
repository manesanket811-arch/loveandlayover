// The 2027 work pass rules (issue #80): our minimums match MOM's tables for every age, the salary
// calculator switches on 1 January 2027 by itself, and dated advice in posts goes away on time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RULES } = require('../scripts/build-salary-calc.cjs');
const { buildPlan } = require('../scripts/move-plan.cjs');
const { timed } = require('../scripts/timed.cjs');
const { serve, browser, openPage } = require('./helpers.cjs');

// Ages 23 (or below) to 45 (or above), copied from mom.gov.sg eligibility pages on 22 December 2026
const MOM = {
  ep: {
    now: { gen: [5600, 5832, 6064, 6295, 6527, 6759, 6991, 7223, 7455, 7686, 7918, 8150, 8382, 8614, 8845, 9077, 9309, 9541, 9773, 10005, 10236, 10468, 10700],
      fin: [6200, 6455, 6709, 6964, 7218, 7473, 7727, 7982, 8236, 8491, 8745, 9000, 9255, 9509, 9764, 10018, 10273, 10527, 10782, 11036, 11291, 11545, 11800] },
    y2027: { gen: [6000, 6250, 6500, 6750, 7000, 7250, 7500, 7750, 8000, 8250, 8500, 8750, 9000, 9250, 9500, 9750, 10000, 10250, 10500, 10750, 11000, 11250, 11500],
      fin: [6600, 6877, 7155, 7432, 7709, 7986, 8264, 8541, 8818, 9095, 9373, 9650, 9927, 10205, 10482, 10759, 11036, 11314, 11591, 11868, 12145, 12423, 12700] },
  },
  sp: {
    now: { gen: [3300, 3368, 3436, 3505, 3573, 3641, 3709, 3777, 3845, 3914, 3982, 4050, 4118, 4186, 4255, 4323, 4391, 4459, 4527, 4595, 4664, 4732, 4800],
      fin: [3800, 3884, 3968, 4052, 4136, 4220, 4305, 4389, 4473, 4557, 4641, 4725, 4809, 4893, 4977, 5061, 5145, 5230, 5314, 5398, 5482, 5566, 5650] },
    y2027: { gen: [3600, 3668, 3736, 3805, 3873, 3941, 4009, 4077, 4145, 4214, 4282, 4350, 4418, 4486, 4555, 4623, 4691, 4759, 4827, 4895, 4964, 5032, 5100],
      fin: [4000, 4075, 4150, 4225, 4300, 4375, 4450, 4525, 4600, 4675, 4750, 4825, 4900, 4975, 5050, 5125, 5200, 5275, 5350, 5425, 5500, 5575, 5650] },
  },
};

test("every age matches MOM's tables", () => {
  for (const pass of ['ep', 'sp']) for (const when of ['now', 'y2027']) for (const sec of ['gen', 'fin']) {
    const [lo, hi] = RULES[pass][when][sec];
    MOM[pass][when][sec].forEach((v, i) => assert.equal(Math.round(lo + (hi - lo) * i / 22), v, `${pass} ${when} ${sec} age ${23 + i}`));
  }
  const plan = (o) => buildPlan({ date: '2027-03-01', who: 'single', kids: 0, age: 30, salary: 7000, sector: 'gen', home: 'room', school: 'none', offer: 'yes', ...o }, RULES).epMin;
  MOM.ep.y2027.gen.forEach((v, i) => assert.equal(plan({ age: 23 + i }), v));
  MOM.ep.now.fin.forEach((v, i) => assert.equal(plan({ age: 23 + i, sector: 'fin', date: '2026-12-31' }), v));
});

test('dated text appears and goes away on the day', () => {
  const x = 'a<!--until:2026-12-31-->old<!--/until--><!--from:2027-01-01-->new<!--/from-->b';
  assert.equal(timed(x, '2026-12-31'), 'aoldb');
  assert.equal(timed(x, '2027-01-01'), 'anewb');
  assert.throws(() => timed('<!--until:2026-12-31-->old', '2026-12-31'));
  // every dated passage in the posts is well formed, and no 2026 deadline is left in January
  const dir = path.join(__dirname, '..', 'data', 'posts');
  for (const f of fs.readdirSync(dir)) {
    const { body } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    timed(body, '2026-12-22');
    if (/^(how-to-get-a-job|singapore-changes-2027)/.test(f)) assert.doesNotMatch(timed(body, '2027-01-01'), /by 31 December/, f);
  }
});

test('the salary calculator switches to the 2027 rules at midnight in Singapore', async (t) => {
  const srv = await serve(), b = await browser();
  const at = async (time, q = '') => {
    const page = await openPage(b, srv.base);
    await page.clock.setFixedTime(new Date(time));
    await page.goto(srv.base + '/singapore-salary-calculator.html' + q);
    const out = { min: await page.locator('#epMin').innerText(), options: await page.locator('#when option').allInnerTexts(), ep: await page.locator('#epText').innerText() };
    assert.equal(await page.locator('#kidsRow').isVisible(), false, 'no school questions for one person');
    assert.deepEqual(page.errors, []); await page.close();
    return out;
  };
  try {
    const before = await at('2026-12-31T15:59:00Z'), after = await at('2026-12-31T16:01:00Z');
    assert.equal(before.min, 'S$7,223 minimum'); assert.equal(before.options.length, 4);
    assert.equal(after.min, 'S$7,750 minimum'); assert.equal(after.options.length, 3); assert.equal(after.options[0], 'New application');
    // a link shared in 2026 still works in 2027, on the new rules
    assert.equal((await at('2027-01-05T04:00:00Z', '?s=6000&a=30&w=now')).min, 'S$7,750 minimum');
    // a renewal of a pass expiring before 2028 stays on the old table
    assert.equal((await at('2027-01-05T04:00:00Z', '?s=6000&a=30&w=renew')).min, 'S$7,223 minimum');
    assert.match((await at('2027-01-05T04:00:00Z', '?s=4000&a=30&w=y2027')).ep, /below the S Pass minimum \(S\$4,077\)/);
  } finally { await b.close(); srv.server.close(); }
});
