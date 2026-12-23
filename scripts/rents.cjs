// HDB rents by area (data/areas.json) for guide text, so guides and the area finder always agree (issue #100).
// In a post's body or FAQ answers:
//   {{rent:table}}                      every area with its 3-room and 4-room rent and MRT lines, lowest first
//   {{rent:woodlands:4}}                one area's rent (area id, rooms)     {{rent:all:4}}  the whole of Singapore
//   {{rent:gap:woodlands:queenstown}}   difference for a 4-room flat         {{rent:gapinr:…}}  the same in rupees
//   {{rent:lowest}}                     the four cheapest areas for a 4-room {{rent:lowestrange}}  their rents
//   {{rent:months}}                     the months the rents cover
const D = require('../data/areas.json');
const { LINES } = require('./mrt-network.cjs');
const INR = 70; // S$1 in rupees, as in the rest of the site's guides

const sgd = (n) => 'S$' + Math.round(n).toLocaleString('en-US');
const month = (m, y) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', ...(y ? { year: 'numeric' } : {}), timeZone: 'UTC' });
const list = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]);
// "June to November 2026", or "August 2026 to January 2027"
const period = ([a, b] = D.months) => `${month(a, a.slice(0, 4) !== b.slice(0, 4))} to ${month(b, true)}`;
const area = (id) => { const a = D.areas.find((x) => x.id === id); if (!a) throw new Error('rents: no area ' + id); return a; };
const cheap = (rooms = '4') => D.areas.filter((a) => a.rents[rooms]).sort((a, b) => a.rents[rooms] - b.rents[rooms]);
const lines = (a) => LINES.filter((l) => [l, l.branch].filter(Boolean).some((p) => p.stations.some((s) => a.stations.includes(s[1])))).map((l) => l.name.replace(/ Line$/, '')).join(', ');
const cell = (n) => (n ? sgd(n) : 'Too few flats');

const table = () => `<div class="table-wrap"><table>
<tr><th>Area</th><th>3-room HDB flat</th><th>4-room HDB flat</th><th>MRT lines</th></tr>
${cheap().map((a) => `<tr><td><strong>${a.name}</strong></td><td>${cell(a.rents['3'])}</td><td>${cell(a.rents['4'])}</td><td>${lines(a)}</td></tr>`).join('\n')}
</table></div>`;

function fill(text) {
  return text.replace(/\{\{rent:([^}]+)\}\}/g, (m, k) => {
    const [a, b, c] = k.split(':'), gap = () => area(c).rents['4'] - area(b).rents['4'], low = cheap().slice(0, 4);
    if (a === 'table') return table();
    if (a === 'months') return period();
    if (a === 'lowest') return list(low.map((x) => x.name));
    if (a === 'lowestrange') { const [x, y] = [low[0].rents['4'], low.at(-1).rents['4']]; return x === y ? sgd(x) : `${sgd(x)} to ${sgd(y)}`; }
    if (a === 'gap') return sgd(gap());
    if (a === 'gapinr') return '₹' + (gap() * INR).toLocaleString('en-IN');
    const n = a === 'all' ? D.all[b] : area(a).rents[b];
    if (!n) throw new Error('rents: nothing for ' + m);
    return sgd(n);
  });
}
module.exports = { D, fill, table, period, cheap, sgd, list };
