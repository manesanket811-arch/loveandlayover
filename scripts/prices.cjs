// Official average prices (data/prices.json, refreshed monthly by update-prices.cjs) for guide text (issue #111).
// In a post's body or FAQ answers:
//   {{price:milk}}  S$3.71      {{price:milk:inr}}  ₹260      {{price:petrol:year}}  the price a year earlier
//   {{price:table:veg}}  a table of one group: basics, veg, meat, out, home
//   {{price:movers}}  what rose and fell most in a year      {{price:month}}  the month the prices are for
//   {{price:basket}}  the example monthly basket             {{price:basket:one}}, {{price:basket:four:inr}}  its totals
const D = require('../data/prices.json');
const INR = 70; // S$1 in rupees, as in the rest of the site's guides

const sgd = (n) => 'S$' + n.toFixed(2);
const inr = (n) => '₹' + Math.round(n * INR).toLocaleString('en-IN');
const month = (k = D.month) => new Date(k + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const item = (id) => { const x = D.items.find((i) => i.id === id); if (!x) throw new Error('prices: no item ' + id); return x; };
const pct = (i) => (i.year ? Math.round((i.now / i.year - 1) * 100) : null);
const change = (i) => { const p = pct(i); return p === null ? '–' : Math.abs(p) < 1 ? 'Same' : (p > 0 ? '+' : '−') + Math.abs(p) + '%'; };
const wrap = (rows) => `<div class="table-wrap"><table style="min-width:0">\n${rows.join('\n')}\n</table></div>`;

const table = (group) => {
  const l = D.items.filter((i) => i.group === group);
  if (!l.length) throw new Error('prices: no group ' + group);
  return wrap(['<tr><th>Item</th><th>Price</th><th>In rupees</th><th>1-year change</th></tr>',
    ...l.map((i) => `<tr><td><strong>${i.name}</strong><br>${i.unit}</td><td>${sgd(i.now)}</td><td>${inr(i.now)}</td><td>${change(i)}</td></tr>`)]);
};
function movers(d = D) {
  const l = d.items.filter((i) => i.year).sort((a, b) => b.now / b.year - a.now / a.year);
  const up = l.filter((i) => pct(i) >= 5).slice(0, 5), down = l.filter((i) => pct(i) <= -3).reverse().slice(0, 5);
  const row = (i) => `<li><strong>${i.name}</strong> (${i.unit}): ${sgd(i.year)} → ${sgd(i.now)}, ${change(i)}</li>`;
  return [up.length ? `<h3>Went up the most</h3>\n<ul>\n${up.map(row).join('\n')}\n</ul>` : '<p>Nothing on our list rose by 5% or more in the past year.</p>',
    down.length ? `<h3>Got cheaper</h3>\n<ul>\n${down.map(row).join('\n')}\n</ul>` : '<p>Nothing on our list fell by 3% or more.</p>'].join('\n');
}
// "0.5 × 5 kg" → "2.5 kg"; "2 × 10" eggs → "20"
const amount = (n, unit) => { const [, q, u = ''] = unit.match(/^([\d.]+)\s*(.*)$/) || [0, 1, '']; let v = +(n * q).toFixed(2), w = u; if (w === 'kg' && v < 1) { v = Math.round(v * 1000); w = 'g'; } if (w === 'g' && v >= 1000) { v = +(v / 1000).toFixed(2); w = 'kg'; } if (w === 'litre' && v !== 1) w = 'litres'; return `${v}${w ? ' ' + w : ''}`; };
const total = (who) => D.basket.reduce((s, b) => s + item(b[0]).now * b[who === 'one' ? 1 : 2], 0);
const basket = () => wrap(['<tr><th>Item</th><th>One person</th><th>Family of four</th></tr>',
  ...D.basket.map(([id, one, four]) => { const i = item(id); return `<tr><td>${i.name}</td>${[one, four].map((n) => `<td>${amount(n, i.unit)}: ${sgd(i.now * n)}</td>`).join('')}</tr>`; }),
  `<tr><td><strong>Total</strong></td>${['one', 'four'].map((w) => `<td><strong>${sgd(total(w))}</strong> (${inr(total(w))})</td>`).join('')}</tr>`]);

function fill(text) {
  return text.replace(/\{\{price:([^}]+)\}\}/g, (m, k) => {
    const [a, b, c] = k.split(':');
    if (a === 'table') return table(b);
    if (a === 'month') return month();
    if (a === 'movers') return movers();
    if (a === 'basket') { if (!b) return basket(); if (!['one', 'four'].includes(b)) throw new Error('prices: ' + m); return c === 'inr' ? inr(total(b)) : 'S$' + Math.round(total(b)); }
    const i = item(a);
    if (b === 'inr') return inr(i.now);
    if (b === 'year') return sgd(i.year);
    if (b) throw new Error('prices: ' + m);
    return sgd(i.now);
  });
}
module.exports = { D, fill, movers, amount, total, month };
