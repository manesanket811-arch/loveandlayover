// Area finder: train times against published ones, rents against the area guide, the matching rules, and the page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { DATA, travel, suggest } = require('../scripts/area-finder.cjs');
const { areas, all: ALL } = require('../data/areas.json'); // refreshed every month, so nothing below may depend on exact rents
const guide = fs.readFileSync(path.join(__dirname, '..', 'site', 'blog', 'where-to-live-in-singapore-for-indians.html'), 'utf8');
const sgd = (n) => 'S$' + n.toLocaleString('en-US'), R = Object.fromEntries(areas.map((a) => [a.id, a.rents['4']])), MID = ALL['4'];
const { serve, browser, openPage } = require('./helpers.cjs');
const ix = (n) => DATA.names.indexOf(n);
const ride = (a, b) => travel(DATA, ix(a))[ix(b)];
const go = (o) => suggest({ size: '4', budget: MID, offices: ['Raffles Place'], max: 45, care: [], ...o }, DATA);

test('train times are close to the published ones', () => {
  // [from, to, official or published minutes, allowed difference]: SBS Transit timetable, SMRT (airport), route planners
  for (const [a, b, min, d] of [['Punggol', 'HarbourFront', 33, 3], ['Bukit Panjang', 'Upper Changi', 66, 9], ['Tanah Merah', 'Changi Airport', 7, 1], ['Pasir Ris', 'Raffles Place', 35, 2], ['Boon Lay', 'Raffles Place', 35.5, 2], ['Woodlands North', 'Bayshore', 58, 3], ['Woodlands', 'Raffles Place', 43, 5]]) assert.ok(Math.abs(ride(a, b)[0] - min) <= d, `${a} to ${b}: ${ride(a, b)[0].toFixed(1)}`);
  assert.equal(ride('Punggol', 'HarbourFront')[1], 0); assert.equal(ride('Tampines', 'Changi Airport')[1], 1);
  assert.equal(Object.keys(travel(DATA, ix('Tuas Link'))).length, DATA.names.length, 'every station can be reached');
  assert.ok(Math.abs(ride('Tampines', 'one-north')[0] - ride('one-north', 'Tampines')[0]) < 0.01, 'same time both ways');
});
test('the area guide shows the same rents', () => {
  for (const a of areas) { const m = guide.match(new RegExp(`<strong>${a.name}</strong></td><td>([^<]*)</td><td>([^<]*)</td>`)); assert.ok(m, a.name); assert.deepEqual([m[1], m[2]], [a.rents['3'] ? sgd(a.rents['3']) : 'Too few flats', sgd(a.rents['4'])], a.name); }
  assert.ok(!guide.includes('{{')); assert.equal((guide.match(/<details>/g) || []).length, 4);
});
test('matching rules', () => {
  const all = go({}); assert.equal(all.length, 26); assert.ok(all[0].fits);
  const cut = all.findIndex((r) => !r.fits); assert.ok(all.slice(cut).every((r) => !r.fits), 'areas that fit come first');
  for (const r of all) assert.equal(r.fits, r.rent <= MID && r.worst <= 45, r.name);
  assert.equal(go({ budget: 1000 }).filter((r) => r.fits).length, 0);
  assert.equal(go({ budget: R.woodlands, offices: ['Woodlands'], care: ['jb'] })[0].id, 'woodlands');
  assert.equal(go({ budget: 5000, offices: [], care: ['food'] }).find((r) => r.id === 'little-india').food, 0);
  assert.equal(go({ size: 'share', budget: 1300 }).find((r) => r.id === 'bukit-panjang').rent, Math.round(R['bukit-panjang'] / 30) * 10);
  assert.ok(go({ offices: ['Expo', 'one-north'] })[0].rides.length === 2); assert.ok(go({ offices: ['Nowhere'] }).every((r) => !r.rides.length));
  const s = go({ budget: 6000, care: ['school'], offices: ['Punggol'] })[0]; assert.ok(['punggol', 'sengkang'].includes(s.id), s.id); assert.equal(s.school[0], 'GIIS'); // both stations are about 2 km from GIIS
});
test('the page', async () => {
  const srv = await serve(), b = await browser();
  try {
    const page = await openPage(b, srv.base), text = (s) => page.locator(s).innerText();
    await page.goto(srv.base + '/singapore-area-finder.html');
    assert.equal(await page.locator('.ar').count(), 3); assert.equal(await page.locator('#allB tr').count(), 26); assert.ok((await text('#sumP')).includes(sgd(Math.round(MID / 50) * 50) + ' for a 4-room flat'));
    await page.check('[name="care"][value="temple"]'); assert.match(await text('#cards'), /Temple/); await page.waitForURL(/c=temple/);
    await page.click('label:has([value="share"])'); const was = +(await page.inputValue('#budget')); assert.ok(was < MID / 2);
    await page.click('#more'); assert.equal(await text('#budgetN'), sgd(was + 50));
    await page.selectOption('#o2', 'one-north'); assert.match(await text('#cards'), /To one-north/);
    const url = page.url(), top = await text('#sumT'); await page.goto(url); assert.equal(await text('#sumT'), top, 'the link gives the same result');
    await page.goto(srv.base + '/singapore-area-finder.html?h=4&r=1000&o=Raffles+Place'); assert.match(await text('#sumT'), /Nothing fits/); assert.ok((await text('#sumP')).includes('lowest rent for a 4-room flat is ' + sgd(Math.min(...Object.values(R)))));
    await page.goto(srv.base + '/singapore-area-finder.html?h=9&r=zz&o=Mars&m=7&c=x-y'); assert.equal(await page.locator('.ar').count(), 3);
    for (const id of Object.values(await page.evaluate(() => JSON.parse(document.documentElement.innerHTML.match(/var ANCHOR = (\{.*?\})/)[1])))) assert.ok(guide.includes(`id="${id}"`), id);
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
