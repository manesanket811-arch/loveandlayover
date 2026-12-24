// SP Group's electricity and gas rates (data/tariffs.json, refreshed every quarter by update-tariffs.cjs) for guide text (issue #115).
// In a post's body or FAQ answers:
//   {{bill:power}}  31.16 cents        {{bill:gas}}  23.38 cents       {{bill:period}}  1 October to 31 December 2026
//   {{bill:until}}  31 December 2026   {{bill:kwh:391}}  the cost of 391 kWh      {{bill:kwh:391:inr}}  in rupees
//   {{bill:homes}}  typical electricity bill by type of home
//   {{bill:total:391:3}}  a whole month: 391 kWh, water for 3 people and the refuse fee   {{bill:total:391:3:inr}}  in rupees
const D = require('../data/tariffs.json');
const INR = 70;            // S$1 in rupees, as in the rest of the site's guides
const WATER = 3.53;        // S$ per cubic metre with taxes, fees and GST (PUB, since April 2025)
const PERSON = 4.3;        // cubic metres a person uses in a month (PUB: 141 litres a day in 2025)
const REFUSE = 10.64;      // S$ a month for HDB flats and condos (NEA, since July 2026)
// Average monthly use by home that SP quotes with its rates
const HOMES = [['3-room HDB flat', 285], ['4-room HDB flat', 391], ['5-room HDB flat', 461], ['Condo', 546]];

const day = (s, y = true) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}), timeZone: 'UTC' });
const power = (kwh) => kwh * D.electricity / 100;
const total = (kwh, people) => power(kwh) + people * PERSON * WATER + REFUSE;
const sgd = (n) => 'S$' + (n < 10 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));
const inr = (n) => '₹' + (Math.round(n * INR / 10) * 10).toLocaleString('en-IN');
const homes = () => `<div class="table-wrap"><table style="min-width:0">
<tr><th>Home</th><th>Units (kWh)</th><th>Electricity</th><th>Rupees</th></tr>
${HOMES.map(([n, k]) => `<tr><td><strong>${n}</strong></td><td>${k}</td><td>${sgd(power(k))}</td><td>${inr(power(k))}</td></tr>`).join('\n')}
</table></div>`;

function fill(text) {
  return text.replace(/\{\{bill:([^}]+)\}\}/g, (m, k) => {
    const [a, b, c, d] = k.split(':');
    if (a === 'power') return D.electricity.toFixed(2) + ' cents';
    if (a === 'gas') return D.gas.toFixed(2) + ' cents';
    if (a === 'period') return `${day(D.from, D.from.slice(0, 4) !== D.to.slice(0, 4))} to ${day(D.to)}`;
    if (a === 'until') return day(D.to);
    if (a === 'homes') return homes();
    if (a === 'kwh' && +b > 0) return (c === 'inr' ? inr : sgd)(power(+b));
    if (a === 'total' && +b > 0 && +c > 0) return (d === 'inr' ? inr : sgd)(total(+b, +c));
    throw new Error('tariffs: ' + m);
  });
}
module.exports = { D, fill, total };
