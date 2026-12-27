// Calculator checks: known inputs and the answers worked out by hand from the published rules.
// If a calculator's maths or a rule table changes by accident, these fail.
const test = require('node:test');
const assert = require('node:assert/strict');
const { serve, browser, openPage } = require('./helpers.cjs');

let srv, b, base;
test.before(async () => { srv = await serve(); base = srv.base; b = await browser(); });
test.after(async () => { await b.close(); srv.server.close(); });
const text = (page, sel) => page.locator(sel).first().innerText().then((t) => t.trim());

test('trip cost calculator', async (t) => {
  const page = await openPage(b, base);
  await t.test('mid-range, 2 people, 4 nights, flights, visa, USS + Gardens at ₹70', async () => {
    // flights 2×23,000 + visa 2×3,000 + hotel 220×4×70 + food 50×5×2×70 + transport 15×5×2×70
    // + tickets (88+46)×2×70 + extras 2×8,000 = ₹1,93,860, shown rounded to ₹1,93,900
    await page.goto(base + '/singapore-trip-cost-calculator.html?n=4&p=2&s=mid&f=early&fl=1&v=1&a=uss.gardens&r=70');
    assert.equal(await text(page, '#total'), '₹1,93,900');
    assert.equal(await text(page, '#perPerson'), '₹96,900 per person');
  });
  await t.test('budget, 1 person, 3 nights, no flights or visa, at ₹60', async () => {
    // hostel 45×3×60 + food 30×4×60 + transport 10×4×60 + extras 4,000 = ₹21,700
    await page.goto(base + '/singapore-trip-cost-calculator.html?n=3&p=1&s=budget&f=peak&fl=0&v=0&a=&r=60');
    assert.equal(await text(page, '#total'), '₹21,700');
  });
  assert.deepEqual(page.errors, []);
});

test('salary and Employment Pass calculator', async (t) => {
  const page = await openPage(b, base);
  await page.clock.setFixedTime(new Date('2026-12-22T04:00:00Z')); // while both sets of rules can be chosen
  const fill = async ({ salary, age, when = 'now', sec = 'gen', bonus = '0' }) => {
    await page.goto(base + '/singapore-salary-calculator.html');
    await page.selectOption('#bonus', bonus);
    await page.selectOption('#when', when);
    await page.check(`input[name="sec"][value="${sec}"]`);
    await page.fill('#age', String(age));
    await page.fill('#salary', String(salary));
    await page.locator('#salary').dispatchEvent('change');
  };
  await t.test('S$6,000 at 30, current rules: below the EP minimum, take-home S$5,768', async () => {
    // EP minimum at 30: 5,600 + (10,700 − 5,600) × 7/22 = 7,223 (MOM's table). Tax on 72,000 = 2,790, so (72,000 − 2,790)/12 = 5,767.5
    await fill({ salary: 6000, age: 30 });
    assert.equal(await text(page, '#epMin'), 'S$7,223 minimum');
    assert.equal(await text(page, '#epBadge'), 'Below EP minimum');
    assert.equal(await text(page, '#takeHome'), 'S$5,768');
    assert.equal(await text(page, '#dpBadge'), 'Eligible');
    assert.equal(await text(page, '#ltvpBadge'), 'Needs S$12,000');
  });
  await t.test('S$12,000 at 50: meets the EP minimum, family passes eligible', async () => {
    await fill({ salary: 12000, age: 50 });
    assert.equal(await text(page, '#epMin'), 'S$10,700 minimum');
    assert.equal(await text(page, '#epBadge'), 'Meets EP minimum');
    assert.equal(await text(page, '#ltvpBadge'), 'Eligible');
  });
  await t.test('S$5,800 at 23: meets the current minimum (S$5,600) but not the 2027 one (S$6,000)', async () => {
    await fill({ salary: 5800, age: 23, when: 'now' });
    assert.equal(await text(page, '#epMin'), 'S$5,600 minimum');
    assert.equal(await text(page, '#epBadge'), 'Meets EP minimum');
    await fill({ salary: 5800, age: 23, when: 'y2027' });
    assert.equal(await text(page, '#epMin'), 'S$6,000 minimum');
    assert.equal(await text(page, '#epBadge'), 'Below EP minimum');
  });
  await t.test('S$10,000 take-home after tax is S$9,338', async () => {
    // Tax on 120,000 = 200 + 350 + 2,800 + 4,600 = 7,950, so (120,000 − 7,950)/12 = 9,337.5
    await fill({ salary: 10000, age: 30 });
    assert.equal(await text(page, '#takeHome'), 'S$9,338');
  });
  assert.deepEqual(page.errors, []);
});

test('salary calculator: quick typing with animations on still ends on the right result (issue #129)', async () => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
  await page.goto(base + '/singapore-salary-calculator.html');
  await page.evaluate(() => {
    window.odd = [];
    const el = document.getElementById('takeHome');
    new MutationObserver(() => { if (/-/.test(el.textContent)) window.odd.push(el.textContent); }).observe(el, { childList: true, characterData: true, subtree: true });
  });
  for (const v of ['7', '70', '700', '7000', '10000']) { await page.fill('#salary', v); await page.waitForTimeout(90); }
  await page.waitForTimeout(900);
  assert.equal(await page.locator('#takeHome').innerText(), 'S$9,338');
  assert.deepEqual(await page.evaluate(() => window.odd), [], 'no minus values while rolling');
  await ctx.close();
});

test('COMPASS score calculator', async (t) => {
  const page = await openPage(b, base);
  const go = (q) => page.goto(base + '/compass-score-calculator.html?' + q);
  await t.test('20 + 10 + 10 + 0 = 40 points passes', async () => {
    await go('ex=0&sm=0&c1=20&c2=10&c3=10&c4=0&c5=0&c6=0');
    assert.equal(await text(page, '#verdict'), 'Passes: 40 points');
  });
  await t.test('10 + 10 + 10 + 0 = 30 points is 10 short', async () => {
    await go('ex=0&sm=0&c1=10&c2=10&c3=10&c4=0&c5=0&c6=0');
    assert.equal(await text(page, '#verdict'), '30 points: 10 short');
  });
  await t.test('small employer: C3 and C4 count as 10 each', async () => {
    await go('ex=0&sm=1&c1=20&c2=0&c3=0&c4=0&c5=0&c6=0');
    assert.equal(await text(page, '#verdict'), 'Passes: 40 points');
  });
  await t.test('exempt', async () => {
    await go('ex=1&sm=0&c1=0&c2=0&c3=0&c4=0&c5=0&c6=0');
    assert.equal(await text(page, '#verdict'), 'Exempt from COMPASS');
  });
  assert.deepEqual(page.errors, []);
});

test('SGD to INR transfer calculator', async () => {
  // S$1,000: Bank at ₹70 with a S$5 fee gives 995 × 70 = ₹69,650; App at ₹71, no fee, gives ₹71,000
  const page = await openPage(b, base);
  await page.goto(base + '/sgd-to-inr-transfer-calculator.html');
  await page.fill('#amt', '1000');
  await page.fill('#q1n', 'Bank'); await page.fill('#q1r', '70'); await page.fill('#q1f', '5');
  await page.fill('#q2n', 'App'); await page.fill('#q2r', '71'); await page.fill('#q2f', '0');
  await page.locator('#q2f').dispatchEvent('change');
  assert.equal(await text(page, '#verdict'), 'App: ₹71,000');
  assert.equal(await text(page, '#sub'), 'Gives you ₹1,350 more than Bank.');
  assert.deepEqual(page.errors, []);
});

test('trip budget calculator on a destination guide (Japan)', async () => {
  // Japan: ₹8,000 to ₹12,500 per person per day; default 5 days × 2 people
  const page = await openPage(b, base);
  await page.goto(base + '/destinations/japan.html');
  assert.equal(await text(page, '.tbc [data-total]'), '₹80,000 – ₹1.25 lakh');
  assert.deepEqual(page.errors, []);
});

test('SGD to INR table of common amounts uses the saved rate', async () => {
  const { sgdInr } = require('../data/fx.json');
  const page = await openPage(b, base);
  await page.goto(base + '/sgd-to-inr-transfer-calculator.html');
  const row = await page.locator('#amounts ~ div table tr', { hasText: 'S$15,000' }).first().innerText();
  assert.ok(row.includes('₹' + Math.round(15000 * sgdInr).toLocaleString('en-IN')), row);
  assert.deepEqual(page.errors, []);
});

// Singapore income tax (issue #91). Bands: IRAS resident rates from Year of Assessment 2024.
test('income tax: the maths', () => {
  const T = require('../site/js/sg-tax.js');
  // IRAS's own "gross tax payable" figures at the top of each band
  for (const [income, tax] of [[20000, 0], [30000, 200], [40000, 550], [80000, 3350], [120000, 7950], [160000, 13950], [200000, 21150], [240000, 28750], [280000, 36550], [320000, 44550], [500000, 84150], [1000000, 199150]])
    assert.equal(Math.round(T.progressive(income)), tax, `tax on S$${income}`);
  // IRAS's example (Mrs Chua): chargeable income of 70,000 = 2,650
  assert.equal(Math.round(T.progressive(70000)), 2650);
  const est = (o) => Math.round(T.estimate({ months: 12, resident: true, ...o }).tax);
  assert.equal(est({ salary: 6000 }), 2720);
  assert.equal(est({ salary: 6000, months: 5 }), 180);
  assert.equal(est({ salary: 6000, months: 5, resident: false }), 4500); // 15% of 30,000
  assert.equal(est({ salary: 50000, resident: false }), 107150); // 600,000: 84,150 + 100,000 × 23% beats 15%
  // Reliefs stop at 80,000 a year, and SRS at 35,700
  assert.equal(T.estimate({ salary: 30000, months: 12, resident: true, spouse: true, kids: 4, parents: 2, srs: 99999 }).relief, 72700);
  assert.equal(T.estimate({ salary: 30000, months: 12, resident: true, spouse: true, kids: 10, parents: 2, srs: 99999 }).relief, 80000);
  assert.equal(est({ salary: '', bonus: 'abc' }), 0);
});

test('income tax: same bands as the salary calculator', () => {
  const T = require('../site/js/sg-tax.js');
  const src = require('fs').readFileSync(require('path').join(__dirname, '../scripts/build-salary-calc.cjs'), 'utf8');
  const bands = Function(`return ${src.match(/^\s*tax: (\[\[.*\]\]),/m)[1]}`)();
  assert.deepEqual(bands.map((x) => x[1]), T.BANDS.map((x) => x[1]));
  assert.deepEqual(bands.slice(0, -1).map((x) => x[0]), T.BANDS.slice(0, -1).map((x) => x[0]));
});

test('income tax: the calculator in the guide', async (t) => {
  const T = require('../site/js/sg-tax.js');
  const page = await openPage(b, base);
  await page.goto(base + '/blog/singapore-income-tax-for-indians.html');
  assert.equal(await text(page, '#txTax'), 'S$2,720');
  await t.test('spouse and two children on S$8,000', async () => {
    // 96,000 − 1,000 − 2,000 − 8,000 = 85,000: 3,350 + 5,000 × 11.5% = 3,925
    await page.fill('#txSalary', '8000');
    await page.check('#txSpouse');
    await page.selectOption('#txKids', '2');
    assert.equal(await text(page, '#txTax'), 'S$3,925');
    assert.equal(await text(page, '#txCharge'), 'S$85,000');
  });
  await t.test('non-resident: 15%, and the reliefs disappear', async () => {
    await page.selectOption('#txRes', '0');
    assert.equal(await text(page, '#txTax'), 'S$14,400');
    assert.equal(await page.locator('#txReliefs').isVisible(), false);
  });
  await t.test('the salary table matches the calculator', async () => {
    const rows = await page.locator('table:has(th:text-is("Tax for the year")) tr:has(td)').evaluateAll((rs) => rs.map((r) => [...r.cells].map((c) => c.textContent)));
    assert.equal(rows.length, 7);
    for (const [salary, tax, , share] of rows) {
      const r = T.estimate({ salary: +salary.replace(/\D/g, ''), months: 12, resident: true });
      assert.equal(tax, 'S$' + Math.round(r.tax).toLocaleString('en-SG'), salary);
      assert.equal(share, (r.tax / r.income * 100).toFixed(1) + '%', salary);
    }
  });
  assert.deepEqual(page.errors, []);
});

test('income tax: the Hindi guide', async () => {
  const T = require('../site/js/sg-tax.js');
  const page = await openPage(b, base);
  await page.goto(base + '/blog/singapore-tax-hindi.html');
  assert.equal(await text(page, '#txTax'), 'S$2,720');
  assert.match(await text(page, '#txInr'), /^करीब ₹1,90,400/); assert.match(await text(page, '#txNote'), /अलग रखें/);
  await page.selectOption('#txRes', '0'); assert.match(await text(page, '#txNote'), /नॉन-रेज़िडेंट/);
  const rows = await page.locator('table:has(th:text-is("साल का टैक्स")) tr:has(td)').evaluateAll((rs) => rs.map((r) => [...r.cells].map((c) => c.textContent)));
  assert.equal(rows.length, 9);
  for (const [salary, tax, , share] of rows) {
    const r = T.estimate({ salary: +salary.replace(/\D/g, ''), months: 12, resident: true });
    assert.equal(tax, 'S$' + Math.round(r.tax).toLocaleString('en-SG'), salary); assert.equal(parseFloat(share), +(r.tax / r.income * 100).toFixed(1), salary);
  }
  assert.deepEqual(page.errors, []);
});
