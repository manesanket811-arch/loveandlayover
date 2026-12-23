// The monthly grocery prices job: the months it reads, everything that must stop it, and the guide text.
const test = require('node:test');
const assert = require('node:assert/strict');
const { compute, toKey, toText, back } = require('../scripts/update-prices.cjs');
const { D, fill, movers, amount, total } = require('../scripts/prices.cjs');
const { dueJobs } = require('../api/clock.mjs');

const cur = (now = 3) => ({ month: '2026-12', items: [{ id: 'milk', name: 'Fresh milk', unit: '1 litre', source: 'Fresh Milk (Per Litre)', now, year: 2.9 }] });
const rows = (now = '3.10', year = '2.95') => [{ rowText: 'Fresh Milk (Per Litre)', columns: [{ key: '2026 Jan', value: year }, { key: '2027 Jan', value: now }] }];

test('months', () => {
  assert.equal(toKey('2026 Nov'), '2026-11'); assert.equal(toText('2027-01'), '2027 Jan'); assert.equal(back('2027-01', 12), '2026-01');
  assert.throws(() => toKey('November'), /Not a month/);
});
test('new prices, and a missing price a year ago', () => {
  assert.deepEqual(compute(rows(), cur(), '2027-01').items.map((i) => [i.now, i.year]), [[3.1, 2.95]]);
  assert.equal(compute(rows('3.10', 'na'), cur(), '2027-01').items[0].year, null);
});
test('it stops when something looks wrong', () => {
  assert.throws(() => compute([], cur(), '2027-01'), /No longer in the table/);
  assert.throws(() => compute(rows('na'), cur(), '2027-01'), /No 2027-01 price/);
  assert.throws(() => compute(rows(), { ...cur(), month: '2027-02' }, '2027-01'), /earlier than what we have/);
  assert.throws(() => compute(rows('9.00'), cur(), '2027-01'), /jump of over 40%/); assert.doesNotThrow(() => compute(rows('9.00'), cur(), '2027-01', true));
});
test('the data is complete and the basket uses real items', () => {
  assert.match(D.month, /^\d{4}-\d\d$/); assert.ok(D.items.every((i) => i.now > 0)); assert.equal(new Set(D.items.map((i) => i.id)).size, D.items.length);
  for (const [id, one, four] of D.basket) { assert.ok(D.items.some((i) => i.id === id), id); assert.ok(one > 0 && four > one, id); }
  assert.ok(total('one') > 0 && total('four') > total('one'));
});
test('prices in guide text', () => {
  assert.match(fill('{{price:milk}} {{price:milk:inr}} {{price:basket:four}} {{price:basket:one:inr}}'), /^S\$\d+\.\d\d ₹[\d,]+ S\$\d+ ₹[\d,]+$/);
  assert.throws(() => fill('{{price:gold}}'), /no item/); assert.throws(() => fill('{{price:table:cars}}'), /no group/); assert.throws(() => fill('{{price:milk:usd}}'), /prices:/);
  assert.equal(amount(0.5, '5 kg'), '2.5 kg'); assert.equal(amount(2, '10'), '20'); assert.equal(amount(3, '400 g'), '1.2 kg'); assert.equal(amount(0.1, '1 kg'), '100 g'); assert.equal(amount(5, '1 litre'), '5 litres'); assert.equal(amount(8, 'one'), '8');
  assert.match(movers({ items: [{ name: 'Rice', unit: '5 kg', now: 14, year: 14 }] }), /Nothing on our list rose.*\n.*Nothing on our list fell/);
});
test('the backup clock starts it on the 27th', () => {
  assert.ok(dueJobs(new Date('2027-01-27T03:17:00Z')).includes('update-prices.yml')); assert.ok(!dueJobs(new Date('2027-01-05T03:17:00Z')).includes('update-prices.yml'));
});
