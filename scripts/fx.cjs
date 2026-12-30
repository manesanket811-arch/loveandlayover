// Fills SGD→INR amounts into posts from the saved rate (data/fx.json), so the tables follow
// the daily rate instead of going stale:
//   {{fx:rate}}        71.96
//   {{fx:date}}        29 December 2026
//   {{fx:inr:15000}}   ₹10,79,400 (rounded to a sensible step)
//   {{fx:lakh:15000}}  ₹10.8 lakh (or crore)
//   {{fx:sgd:100000}}  S$1,390 (rupees back to dollars)
const fs = require('fs');
const path = require('path');
const { REPO } = require('./paths.cjs');

const { sgdInr: RATE, date } = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'fx.json'), 'utf8'));
const when = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const step = (v) => (v < 1000 ? 1 : v < 100000 ? 10 : v < 1000000 ? 100 : 1000);
const round = (v) => Math.round(v / step(v)) * step(v);
const short = (v, d) => String(Number(v.toFixed(d)));

const inr = (s) => `₹${round(s * RATE).toLocaleString('en-IN')}`;
const lakh = (s) => { const v = s * RATE; return v >= 9995000 ? `₹${short(v / 1e7, 2)} crore` : `₹${short(v / 1e5, 1)} lakh`; };
const sgd = (r) => `S$${round(r / RATE).toLocaleString('en-US')}`;

function fill(html) {
  return html.replace(/\{\{fx:(\w+)(?::(\d+))?\}\}/g, (m, kind, n) => {
    if (kind === 'rate') return RATE.toFixed(2);
    if (kind === 'date') return when;
    const f = { inr, lakh, sgd }[kind];
    if (!f || !n) throw new Error(`unknown exchange rate token ${m}`);
    return f(Number(n));
  });
}

module.exports = { fill, inr, lakh, sgd, RATE };
