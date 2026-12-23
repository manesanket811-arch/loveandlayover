// Official average prices for data/prices.json, shown in the "Grocery prices" guide (issue #111).
// Run on the 27th of each month by .github/workflows/update-prices.yml.
// Source: Average Retail Prices of Selected Consumer Items, Singapore Department of Statistics
// (SingStat Table Builder, table M213761), updated around the 23rd with the month before.
// It stops without writing anything if the table looks wrong; ALLOW_BIG_CHANGE=1 accepts a price that moved over 40% in a month.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'prices.json');
const GUIDE = path.join(__dirname, '..', 'data', 'posts', 'singapore-grocery-prices-in-rupees.json');
const API = 'https://tablebuilder.singstat.gov.sg/api/table';
const TABLE = 'M213761';
const TITLE = 'Average Retail Prices Of Selected Consumer Items, Monthly';
const JUMP = 0.4;
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const toKey = (s) => { const [y, m] = String(s).split(' '), i = M.indexOf(m); if (!/^\d{4}$/.test(y) || i < 0) throw new Error('Not a month: ' + s); return `${y}-${String(i + 1).padStart(2, '0')}`; };
const toText = (k) => `${k.slice(0, 4)} ${M[+k.slice(5) - 1]}`;
const back = (k, n) => { const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5) - 1 - n, 1)); return d.toISOString().slice(0, 7); };

// table rows + current data + newest month → new data, or an error
function compute(rows, d, month, allowJump = false) {
  if (d.month && month < d.month) throw new Error(`The table ends in ${month}, earlier than what we have (${d.month})`);
  const by = Object.fromEntries(rows.map((r) => [r.rowText, r]));
  const yearAgo = back(month, 12);
  const items = d.items.map((it) => {
    const r = by[it.source];
    if (!r) throw new Error('No longer in the table: ' + it.source);
    const at = (k) => { const c = r.columns.find((x) => x.key === toText(k)), n = c ? Number(c.value) : NaN; return n > 0 ? n : null; };
    const now = at(month);
    if (!now) throw new Error(`No ${month} price for ${it.source}`);
    if (!allowJump && it.now && Math.abs(now / it.now - 1) > JUMP) throw new Error(`${it.name}: ${it.now} → ${now} is a jump of over 40%. Check it, then run with ALLOW_BIG_CHANGE=1`);
    return { ...it, now, year: at(yearAgo) };
  });
  return { ...d, month, items };
}
module.exports = { compute, toKey, toText, back };

if (require.main === module) (async () => {
  const get = async (u) => {
    const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`SingStat answered ${r.status}`);
    return (await r.json()).Data;
  };
  const meta = (await get(`${API}/metadata/${TABLE}`)).records;
  if (meta.title !== TITLE) throw new Error('The table has changed: ' + meta.title);
  const month = toKey(meta.endPeriod), q = [month, back(month, 12)].map((k) => encodeURIComponent(toText(k))).join(',');
  const { row } = await get(`${API}/tabledata/${TABLE}?limit=2000&timeFilter=${q}`);
  const d = JSON.parse(fs.readFileSync(FILE, 'utf8')), before = JSON.stringify(d);
  const n = compute(row, d, month, process.env.ALLOW_BIG_CHANGE === '1');
  if (JSON.stringify(n) === before) return console.log(`Prices are up to date (${month})`);
  fs.writeFileSync(FILE, JSON.stringify(n, null, 1).replace(/\{\n\s+"id"[\s\S]*?\}/g, (m) => m.replace(/\n\s+/g, ' ')) + '\n');
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  if (fs.existsSync(GUIDE)) fs.writeFileSync(GUIDE, fs.readFileSync(GUIDE, 'utf8').replace(/"modified": "[\d-]+"/, `"modified": "${today}"`));
  console.log(`Prices now cover ${month}: ${n.items.filter((x, i) => x.now !== d.items[i].now).length} of ${n.items.length} changed.`);
})().catch((e) => { console.error('Prices not updated: ' + e.message); process.exit(1); });
