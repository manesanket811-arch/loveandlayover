// SP Group's electricity and gas rates for data/tariffs.json, shown in the "Bills in Singapore" guide (issue #115).
// Run on the 5th of each month by .github/workflows/update-rents.yml; the rates change on 1 January, April, July and October.
// It stops without writing anything if the page looks wrong; ALLOW_BIG_CHANGE=1 accepts a rate that moved over 40%.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'tariffs.json');
const GUIDE = path.join(__dirname, '..', 'data', 'posts', 'electricity-water-internet-bills-singapore.json');
const PAGE = 'https://www.spgroup.com.sg/our-services/utilities/tariff-information';
const M = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// the page + current data + today (YYYY-MM-DD) → new data, or an error
function compute(html, d, today, allowJump = false) {
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const read = (name) => {
    const m = text.match(new RegExp(`([\\d.]+) cents/kWh ([\\d.]+) cents/kWh \\(w/o GST\\) ${name} TARIFF \\(wef (\\d+) (\\w{3})\\w* ?(\\d\\d)? ?[-–] ?(\\d+) (\\w{3})\\w* (\\d\\d)\\)`, 'i'));
    if (!m) throw new Error(`The ${name.toLowerCase()} rate is no longer where it was on SP's page`);
    const [, gst, net, d1, m1, y1, d2, m2, y2] = m;
    const iso = (y, mo, da) => { const i = M.indexOf(mo.toLowerCase()); if (i < 0) throw new Error('Not a month: ' + mo); return `20${y}-${String(i + 1).padStart(2, '0')}-${da.padStart(2, '0')}`; };
    if (Math.abs(net * 1.09 - gst) > 0.03) throw new Error(`${name}: ${gst} is not ${net} plus 9% GST`);
    return { rate: +gst, from: iso(y1 || y2, m1, d1), to: iso(y2, m2, d2) };
  };
  const e = read('ELECTRICITY'), g = read('GAS');
  if (e.from !== g.from || e.to !== g.to || e.from >= e.to) throw new Error('The dates on the page do not match');
  if (e.to < d.to) throw new Error(`The page ends on ${e.to}, earlier than what we have (${d.to})`);
  if (e.to < today) throw new Error(`The page still shows rates that ended on ${e.to}`);
  for (const [k, n] of [['electricity', e.rate], ['gas', g.rate]]) if (!allowJump && Math.abs(n / d[k] - 1) > 0.4) throw new Error(`${k}: ${d[k]} → ${n} is a jump of over 40%. Check it, then run with ALLOW_BIG_CHANGE=1`);
  return { from: e.from, to: e.to, electricity: e.rate, gas: g.rate };
}
module.exports = { compute };

if (require.main === module) (async () => {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  const r = await fetch(PAGE, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`SP Group answered ${r.status}`);
  const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const n = compute(await r.text(), d, today, process.env.ALLOW_BIG_CHANGE === '1');
  if (JSON.stringify(n) === JSON.stringify(d)) return console.log(`Electricity rates are up to date (until ${d.to})`);
  fs.writeFileSync(FILE, JSON.stringify(n, null, 1) + '\n');
  if (fs.existsSync(GUIDE)) fs.writeFileSync(GUIDE, fs.readFileSync(GUIDE, 'utf8').replace(/"modified": "[\d-]+"/, `"modified": "${today}"`));
  console.log(`Electricity: ${d.electricity} → ${n.electricity} cents, gas: ${d.gas} → ${n.gas} cents, until ${n.to}`);
})().catch((e) => { console.error('Electricity rates not updated: ' + e.message); process.exit(1); });
