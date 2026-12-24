// The electricity and gas rates: reading SP's page, everything that must stop it, and the guide text.
const test = require('node:test');
const assert = require('node:assert/strict');
const { compute } = require('../scripts/update-tariffs.cjs');
const { D, fill, total } = require('../scripts/tariffs.cjs');

const cur = { from: '2026-10-01', to: '2026-12-31', electricity: 31.16, gas: 23.38 };
const page = ({ e = '33.29', en = '30.54', g = '24.00', gn = '22.02', dates = '1 Jan - 31 Mar 27' } = {}) => `<div><b>${e} cents/kWh</b> <span>${en} cents/kWh (w/o GST)</span> <p>ELECTRICITY TARIFF</p> (wef ${dates})</div><div>${g} cents/kWh ${gn} cents/kWh (w/o GST) GAS TARIFF (wef ${dates})</div>`;

test('new rates', () => {
  assert.deepEqual(compute(page(), cur, '2027-01-05'), { from: '2027-01-01', to: '2027-03-31', electricity: 33.29, gas: 24 });
  assert.deepEqual(compute(page({ e: '31.16', en: '28.59', g: '23.38', gn: '21.45', dates: '1 Oct - 31 Dec 26' }), cur, '2026-12-24'), cur);
});
test('it stops when something looks wrong', () => {
  assert.throws(() => compute('<p>Sorry</p>', cur, '2027-01-05'), /no longer where it was/);
  assert.throws(() => compute(page({ e: '39.00' }), cur, '2027-01-05'), /plus 9% GST/);
  assert.throws(() => compute(page({ e: '54.50', en: '50.00' }), cur, '2027-01-05'), /jump of over 40%/); assert.doesNotThrow(() => compute(page({ e: '54.50', en: '50.00' }), cur, '2027-01-05', true));
  assert.throws(() => compute(page(), { ...cur, to: '2027-06-30' }, '2027-01-05'), /earlier than what we have/);
  assert.throws(() => compute(page({ dates: '1 Oct - 31 Dec 26' }), cur, '2027-01-05'), /rates that ended/);
});
test('rates in guide text', () => {
  assert.match(fill('{{bill:power}} {{bill:gas}} {{bill:until}} {{bill:kwh:391}} {{bill:kwh:391:inr}} {{bill:total:391:3}}'), /^\d\d\.\d\d cents \d\d\.\d\d cents \d+ \w+ 20\d\d S\$\d+ ₹[\d,]+ S\$\d+$/);
  assert.match(fill('{{bill:homes}}'), /4-room HDB flat/); assert.ok(total(546, 4) > total(285, 2)); assert.ok(D.from < D.to);
  assert.throws(() => fill('{{bill:oil}}'), /tariffs:/); assert.throws(() => fill('{{bill:kwh:x}}'), /tariffs:/);
});
