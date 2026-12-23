// The monthly HDB rents job: medians, the months it picks, and everything that must stop it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { compute } = require('../scripts/update-area-rents.cjs');
const { fill, period } = require('../scripts/rents.cjs');
const { dueJobs } = require('../api/clock.mjs');
const DATA = require('../data/areas.json');

const HEAD = 'rent_approval_date,town,block,street_name,flat_type,monthly_rent';
const MONTHS = ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07'];
const TOWNS = [['BEDOK', 'BEDOK NTH RD'], ['CENTRAL', 'UPP CROSS ST'], ['CENTRAL', 'BUFFALO RD'], ['KALLANG/WHAMPOA', 'RACE COURSE RD']];
const cur = (rent = 3000) => ({ littleIndiaStreets: ['BUFFALO RD', 'RACE COURSE RD'], months: ['2026-12', '2027-05'], areas: [['bedok', 'BEDOK'], ['city', 'CENTRAL'], ['li', 'LITTLE INDIA']].map(([id, town]) => ({ id, name: id, town, rents: { 4: rent } })) });
// Five 4-room flats per street and month: 2,800 to 3,200
const make = (f = () => 5) => [HEAD, ...MONTHS.flatMap((m) => TOWNS.flatMap(([t, s]) => Array.from({ length: f(m, t) }, (_, i) => `${m},${t},1,${s},4-ROOM,${2800 + (i % 5) * 100}`))), ...MONTHS.flatMap((m) => ['3-ROOM', '5-ROOM'].map((x) => `${m},BEDOK,1,BEDOK NTH RD,${x},2500`))].join('\n');

test('medians and months', () => {
  const r = compute(make(), cur(), '2027-08');
  assert.deepEqual(r.months, ['2027-02', '2027-07']); assert.deepEqual(r.areas.map((a) => a.rents), [{ 4: 3000 }, { 4: 3000 }, { 4: 3000 }]); assert.deepEqual(r.all, { 3: 2500, 4: 3000, 5: 2500 });
  assert.deepEqual(compute(make(), cur(), '2027-07').months, ['2027-01', '2027-06'], 'the current month is left out');
  assert.deepEqual(compute(make((m) => (m === '2027-07' ? 1 : 5)), cur(), '2027-08').months, ['2027-01', '2027-06'], 'a half-filled newest month is left out');
});
test('it stops when something looks wrong', () => {
  assert.throws(() => compute(make().replace('monthly_rent', 'rent'), cur(), '2027-08'), /file has changed/);
  assert.throws(() => compute('<html>Sorry</html>', cur(), '2027-08'), /file has changed/);
  assert.throws(() => compute(make((m, t) => (t === 'BEDOK' ? 0 : 5)), cur(), '2027-08'), /Too few 4-room rents for bedok/);
  assert.throws(() => compute(make(), cur(2000), '2027-08'), /jump of over 25%/); assert.doesNotThrow(() => compute(make(), cur(2000), '2027-08', true));
  assert.throws(() => compute(make(), { ...cur(), months: ['2027-04', '2027-09'] }, '2027-08'), /earlier than what we have/);
  assert.throws(() => compute(make().replaceAll(',2800', ',n/a'), cur(), '2027-08'), /not a number/);
});
test('rents in guide text', () => {
  assert.equal(period(['2026-06', '2026-11']), 'June to November 2026'); assert.equal(period(['2026-08', '2027-01']), 'August 2026 to January 2027');
  assert.match(fill('{{rent:all:4}} {{rent:woodlands:4}} {{rent:gapinr:woodlands:queenstown}}'), /^S\$[\d,]+ S\$[\d,]+ ₹[\d,]+$/);
  assert.throws(() => fill('{{rent:mars:4}}'), /no area/); assert.equal(DATA.areas.length, 26);
});
test('the backup clock starts it on the 5th', () => {
  assert.ok(dueJobs(new Date('2027-01-05T03:17:00Z')).includes('update-rents.yml')); assert.ok(!dueJobs(new Date('2027-01-06T03:17:00Z')).includes('update-rents.yml'));
});
