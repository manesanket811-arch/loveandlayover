// What can I do today: the places, start times, the planner's rules, and the page with dry, wet and missing weather.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { T, DATA, FROM, slot, plan } = require('../scripts/today-plan.cjs');
const { serve, browser, openPage, slowTest } = require('./helpers.cjs');
const P = Object.fromEntries(T.places.map((p) => [p.id, p]));
const go = (o) => plan({ start: 540, hours: 9, day: 3, date: '2027-12-01', rain: 0, who: 0, budget: 999, from: 0, like: [], skip: [], ...o }, DATA);
const ids = (r) => r.stops.map((x) => x.id);

test('the places are complete', () => {
  assert.equal(new Set(T.places.map((p) => p.id)).size, T.places.length);
  for (const p of T.places) {
    assert.ok(p.name && p.why && p.st && p.area && p.mins > 0 && p.a >= 0 && [0, 1, 2].includes(p.w) && p.who.length === 4, p.id);
    assert.ok(p.shows ? p.shows.length : p.open.every(([a, b]) => a < b && b <= 1440), p.id); if (p.meal) assert.ok(p.food, p.id);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', p.link)), p.link);
  }
});
test('start times', () => {
  assert.deepEqual(slot('now', 600), [615, 0]); assert.deepEqual(slot('now', 300), [540, 0]); assert.deepEqual(slot('now', 1300), [540, 1]);
  assert.deepEqual(slot('morning', 480), [540, 0]); assert.deepEqual(slot('morning', 700), [540, 1]); assert.deepEqual(slot('evening', 700), [1020, 0]); assert.deepEqual(slot('evening', 1200), [1020, 1]);
});
test('every plan keeps to the hours, the budget and the weather', () => {
  for (const start of [540, 780, 1020]) for (const hours of [3, 9]) for (const who of [0, 1, 2, 3]) for (const rain of [0, 2]) for (const budget of [0, 50, 999]) {
    const r = go({ start, hours, who, rain, budget }), at = JSON.stringify({ start, hours, who, rain, budget });
    assert.ok(r, 'a plan for ' + at); let t = start, sum = 0;
    for (const x of r.stops) {
      const p = P[x.id]; assert.ok(x.start >= t + x.go && x.end >= x.start + p.mins, at); t = x.end; sum += x.a;
      if (p.shows) assert.ok([...p.shows, p.late].includes(x.start)); else assert.ok(p.open.some(([a, b]) => x.start >= a && x.end <= b), `${x.id} is open, ${at}`);
      if (rain === 2) assert.ok(p.w > 0, `${x.id} is covered`); assert.ok(p.who[who] > 0); if (x.b) assert.equal(P[x.b].w, 2);
    }
    assert.equal(sum, r.a); assert.ok(r.a <= budget, at); assert.ok(t <= start + hours * 60 + 20, at); assert.equal(new Set(ids(r)).size, r.stops.length);
    if (hours === 9 && start === 540) assert.ok(r.stops.some((x) => (P[x.id].meal || P[x.id].eat) && x.start <= 870), 'lunch, ' + at);
  }
});
test('closed days, the Christmas closure and swaps', () => {
  const li = { from: 1, who: 3, like: ['culture'], hours: 5 };
  assert.ok(ids(go(li)).includes('heritage')); assert.ok(!ids(go({ ...li, day: 1 })).includes('heritage'), 'closed on Mondays');
  const eve = { start: 1020, hours: 3, from: 5, budget: 0, like: ['nature'] };
  assert.ok(ids(go(eve)).includes('supertree')); const xmas = go({ ...eve, date: '2026-12-26', like: ['views'] });
  assert.ok(!ids(xmas).includes('supertree')); for (const x of xmas.stops) if (x.id === 'rhapsody') assert.match(x.note, /World of Plants/);
  const a = go({}), b = go({ skip: ids(a) }); assert.ok(!ids(a).some((i) => ids(b).includes(i))); assert.equal(go({ skip: T.places.map((p) => p.id) }), null);
  assert.equal(go({ start: 1275, hours: 2, day: 5, from: 5, like: ['views'], skip: T.places.map((p) => p.id).filter((i) => i !== 'spectra') }).stops[0].start, 1320, 'the 10pm show on Friday');
});
slowTest('the page', async () => {
  const srv = await serve(), b = await browser();
  const period = (text) => ({ timePeriod: { start: '2020-01-01T00:00:00+08:00', end: '2099-01-01T00:00:00+08:00' }, regions: { south: { text } } });
  const open = async (two, day) => {
    const page = await openPage(b, srv.base);
    await page.route('https://api-open.data.gov.sg/**', (r) => (!two ? r.fulfill({ status: 503, body: '' }) : r.fulfill({ json: r.request().url().includes('two-hr') ? { data: { items: [{ forecasts: [{ area: 'City', forecast: two }] }] } } : { data: { records: [{ periods: [period(day)] }] } } })));
    return page;
  };
  try {
    let page = await open('Fair', 'Partly Cloudy (Day)'); const text = (s) => page.locator(s).innerText(), url = srv.base + '/singapore-today.html';
    await page.goto(url + '?t=morning&h=9'); await page.waitForFunction(() => /Forecast: Partly Cloudy\./.test(document.getElementById('wx').textContent));
    assert.ok(await page.locator('.st').count() >= 3); assert.match(await text('#sumP'), /^From 9am to about .*S\$|No tickets/);
    const first = await page.locator('.st h3').first().innerText(); await page.locator('[data-skip]').first().click(); assert.ok(!(await page.locator('.st h3').allInnerTexts()).includes(first)); assert.match(page.url(), /x=/);
    await page.click('#reset'); assert.equal(await page.locator('.st h3').first().innerText(), first);
    await page.click('label:has([name="budget"][value="0"])'); assert.match(await text('#sumP'), /No tickets to buy/);
    await page.click('label:has([name="rain"][value="2"])'); assert.ok(!(await page.locator('.st .fx').allInnerTexts()).some((t) => t.includes('Outdoors')));
    const link = page.url(), plan1 = await text('#cards'); await page.goto(link); assert.equal(await text('#cards'), plan1, 'the link gives the same plan');
    for (let i = 0; i < 25; i++) await page.click('#again'); assert.ok(await page.locator('.st').count() > 0, 'it starts again after running out');
    assert.match(decodeURIComponent(await page.getAttribute('#wa', 'href')), /Our plan for (today|tomorrow) in Singapore/); assert.deepEqual(page.errors, []);
    page = await open('Thundery Showers', 'Thundery Showers'); await page.goto(url + '?t=evening'); await page.waitForFunction(() => /more indoor places/.test(document.getElementById('wx').textContent)); assert.deepEqual(page.errors, []);
    page = await open(''); await page.goto(url + '?t=zz&h=99&o=Mars&x=nope'); await page.waitForFunction(() => /can't reach the weather/.test(document.getElementById('wx').textContent)); assert.ok(await page.locator('.st').count() > 0);
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
test('the ready plans and the FAQ are in the page itself', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'site', 'singapore-today.html'), 'utf8'); assert.equal(FROM.length, 13);
  assert.equal((html.match(/<th>Time<\/th>/g) || []).length, 6); for (const p of T.places) if (!p.meal) assert.ok(html.includes(`<strong>${p.name}</strong><br>`), p.name);
});
