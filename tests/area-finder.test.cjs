// Area finder: train times against published ones, rents against the area guide, the matching rules, and the page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { DATA, travel, suggest } = require('../scripts/area-finder.cjs');
const { areas } = require('../data/areas.json');
const guide = require('../data/posts/where-to-live-in-singapore-for-indians.json').body;
const { serve, browser, openPage } = require('./helpers.cjs');
const ix = (n) => DATA.names.indexOf(n);
const ride = (a, b) => travel(DATA, ix(a))[ix(b)];
const go = (o) => suggest({ size: '4', budget: 3400, offices: ['Raffles Place'], max: 45, care: [], ...o }, DATA);

test('train times are close to the published ones', () => {
  // [from, to, official or published minutes, allowed difference]: SBS Transit timetable, SMRT (airport), route planners
  for (const [a, b, min, d] of [['Punggol', 'HarbourFront', 33, 3], ['Bukit Panjang', 'Upper Changi', 66, 9], ['Tanah Merah', 'Changi Airport', 7, 1], ['Pasir Ris', 'Raffles Place', 35, 2], ['Boon Lay', 'Raffles Place', 35.5, 2], ['Woodlands North', 'Bayshore', 58, 3], ['Woodlands', 'Raffles Place', 43, 5]]) assert.ok(Math.abs(ride(a, b)[0] - min) <= d, `${a} to ${b}: ${ride(a, b)[0].toFixed(1)}`);
  assert.equal(ride('Punggol', 'HarbourFront')[1], 0); assert.equal(ride('Tampines', 'Changi Airport')[1], 1);
  assert.equal(Object.keys(travel(DATA, ix('Tuas Link'))).length, DATA.names.length, 'every station can be reached');
  assert.ok(Math.abs(ride('Tampines', 'one-north')[0] - ride('one-north', 'Tampines')[0]) < 0.01, 'same time both ways');
});
test('rents match the area guide', () => {
  let n = 0;
  for (const m of guide.matchAll(/<tr><td><strong>(.*?)<\/strong><\/td><td>S\$([\d,]+)<\/td><td>S\$([\d,]+)<\/td>/g)) {
    if (/Kallang/.test(m[1])) continue; // the finder takes the Little India streets out of this town
    const a = areas.find((x) => x.town === m[1].toUpperCase()); assert.ok(a, m[1]);
    assert.deepEqual([a.rents['3'], a.rents['4']], [m[2], m[3]].map((x) => +x.replace(',', '')), m[1]); n++;
  }
  assert.equal(n, 18);
});
test('matching rules', () => {
  const all = go({}); assert.equal(all.length, 26); assert.ok(all[0].fits);
  const cut = all.findIndex((r) => !r.fits); assert.ok(all.slice(cut).every((r) => !r.fits), 'areas that fit come first');
  for (const r of all) assert.equal(r.fits, r.rent <= 3400 && r.worst <= 45, r.name);
  assert.equal(go({ budget: 2000 }).filter((r) => r.fits).length, 0);
  assert.equal(go({ budget: 3500, offices: ['Woodlands'], care: ['jb'] })[0].id, 'woodlands');
  assert.equal(go({ budget: 5000, offices: [], care: ['food'] }).find((r) => r.id === 'little-india').food, 0);
  assert.equal(go({ size: 'share', budget: 1300 }).find((r) => r.id === 'bukit-panjang').rent, 1000);
  assert.ok(go({ offices: ['Expo', 'one-north'] })[0].rides.length === 2); assert.ok(go({ offices: ['Nowhere'] }).every((r) => !r.rides.length));
  const s = go({ budget: 3500, care: ['school'], offices: ['Punggol'] })[0]; assert.ok(['punggol', 'sengkang'].includes(s.id), s.id); assert.equal(s.school[0], 'GIIS'); // both stations are about 2 km from GIIS
});
test('the page', async () => {
  const srv = await serve(), b = await browser();
  try {
    const page = await openPage(b, srv.base), text = (s) => page.locator(s).innerText();
    await page.goto(srv.base + '/singapore-area-finder.html');
    assert.equal(await page.locator('.ar').count(), 3); assert.equal(await page.locator('#allB tr').count(), 26); assert.match(await text('#sumP'), /areas fit S\$3,400/);
    await page.check('[name="care"][value="temple"]'); assert.match(await text('#cards'), /Temple/); await page.waitForURL(/c=temple/);
    await page.click('label:has([value="share"])'); assert.equal(await text('#budgetN'), 'S$1,200');
    await page.click('#more'); assert.equal(await text('#budgetN'), 'S$1,250');
    await page.selectOption('#o2', 'one-north'); assert.match(await text('#cards'), /To one-north/);
    const url = page.url(), top = await text('#sumT'); await page.goto(url); assert.equal(await text('#sumT'), top, 'the link gives the same result');
    await page.goto(srv.base + '/singapore-area-finder.html?h=4&r=1000&o=Raffles+Place'); assert.match(await text('#sumT'), /Nothing fits/); assert.match(await text('#sumP'), /lowest rent for a 4-room flat is S\$3,000, in Bukit Panjang/);
    await page.goto(srv.base + '/singapore-area-finder.html?h=9&r=zz&o=Mars&m=7&c=x-y'); assert.equal(await page.locator('.ar').count(), 3);
    const html = fs.readFileSync(path.join(__dirname, '..', 'site', 'blog', 'where-to-live-in-singapore-for-indians.html'), 'utf8');
    for (const id of Object.values(await page.evaluate(() => JSON.parse(document.documentElement.innerHTML.match(/var ANCHOR = (\{.*?\})/)[1])))) assert.ok(html.includes(`id="${id}"`), id);
    assert.deepEqual(page.errors, []);
  } finally { await b.close(); srv.server.close(); }
});
