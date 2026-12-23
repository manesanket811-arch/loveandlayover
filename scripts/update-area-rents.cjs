// Median HDB rents by area, for the area finder and the "Where to live" guide (issues #99 and #100): writes the
// rents and months in data/areas.json. Run on the 5th of each month by .github/workflows/update-rents.yml.
// Source: "Renting Out of Flats", HDB, data.gov.sg (Singapore Open Data Licence), updated around the 2nd.
//   node scripts/update-area-rents.cjs              download the file and use the latest six full months
//   node scripts/update-area-rents.cjs rent.csv     use a file you already have
// It stops without writing anything if the file looks wrong; ALLOW_BIG_CHANGE=1 accepts a rent that moved over 25%.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'areas.json');
const GUIDE = path.join(__dirname, '..', 'data', 'posts', 'where-to-live-in-singapore-for-indians.json');
const ID = 'd_c9f57187485a850908655db0e8cfe651';
const HEAD = 'rent_approval_date,town,block,street_name,flat_type,monthly_rent';
const FLATS = { '3-ROOM': '3', '4-ROOM': '4', '5-ROOM': '5' };
const MIN = 15; // fewer approvals than this: no figure
const JUMP = 0.25;

const median = (a) => { a.sort((x, y) => x - y); const h = a.length >> 1; return Math.round(a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2); };

// csv text + current data → new { areas, all, months }, or an error
function compute(csv, d, now = new Date().toISOString().slice(0, 7), allowJump = false) {
  const [head, ...rest] = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  if (head !== HEAD) throw new Error('The file has changed: ' + head.slice(0, 200));
  const rows = rest.map((l) => l.split(',').map((x) => x.replace(/^"|"$/g, '')));
  const count = {}; for (const r of rows) count[r[0]] = (count[r[0]] || 0) + 1;
  let months = Object.keys(count).filter((m) => /^\d{4}-\d\d$/.test(m) && m < now).sort();
  const usual = median(months.slice(-13, -1).map((m) => count[m]));
  if (count[months.at(-1)] < usual * 0.6) months.pop(); // the newest month isn't complete yet
  months = months.slice(-6);
  if (months.length < 6) throw new Error('Fewer than six months of data');
  if (d.months[1] && months.at(-1) < d.months[1]) throw new Error(`The file ends in ${months.at(-1)}, earlier than what we have (${d.months[1]})`);
  const streets = new Set(d.littleIndiaStreets), g = {}, all = {};
  for (const [m, town, , street, flat, rent] of rows) {
    const k = FLATS[flat]; if (!months.includes(m) || !k) continue;
    if (!(+rent > 0)) throw new Error('A rent is not a number: ' + rent);
    const t = ['CENTRAL', 'KALLANG/WHAMPOA'].includes(town) && streets.has(street) ? 'LITTLE INDIA' : town;
    ((g[t] ??= {})[k] ??= []).push(+rent); (all[k] ??= []).push(+rent);
  }
  const areas = d.areas.map((a) => {
    const rents = {};
    for (const k of ['3', '4', '5']) {
      const l = (g[a.town] || {})[k] || [];
      if (l.length >= MIN) rents[k] = median(l); else if (k === '4') throw new Error(`Too few 4-room rents for ${a.name}: ${l.length}`);
      if (!allowJump && rents[k] && a.rents[k] && Math.abs(rents[k] / a.rents[k] - 1) > JUMP) throw new Error(`${a.name}, ${k}-room: ${a.rents[k]} → ${rents[k]} is a jump of over 25%. Check it, then run with ALLOW_BIG_CHANGE=1`);
    }
    return { ...a, rents };
  });
  return { areas, all: Object.fromEntries(['3', '4', '5'].map((k) => [k, median(all[k])])), months: [months[0], months.at(-1)] };
}
module.exports = { compute };

if (require.main === module) (async () => {
  let csv;
  if (process.argv[2]) csv = fs.readFileSync(process.argv[2], 'utf8');
  else {
    const get = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`data.gov.sg answered ${r.status}`); return r; };
    const r = await (await get(`https://api-open.data.gov.sg/v1/public/api/datasets/${ID}/poll-download`)).json();
    if (!r.data || !r.data.url) throw new Error('data.gov.sg gave no download link');
    csv = await (await get(r.data.url)).text();
  }
  const d = JSON.parse(fs.readFileSync(FILE, 'utf8')), before = JSON.stringify(d);
  const n = compute(csv, d, undefined, process.env.ALLOW_BIG_CHANGE === '1');
  const moved = n.areas.flatMap((a, i) => ['3', '4', '5'].filter((k) => a.rents[k] !== d.areas[i].rents[k]).map((k) => `${a.name} ${k}-room: ${d.areas[i].rents[k] || '–'} → ${a.rents[k] || '–'}`));
  Object.assign(d, n);
  if (JSON.stringify(d) === before) return console.log(`Rents are up to date (${n.months.join(' to ')})`);
  fs.writeFileSync(FILE, JSON.stringify(d, null, 1) + '\n');
  // The guide shows these rents, so its "Updated" date moves too
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  fs.writeFileSync(GUIDE, fs.readFileSync(GUIDE, 'utf8').replace(/"modified": "[\d-]+"/, `"modified": "${today}"`));
  console.log(`Rents now cover ${n.months.join(' to ')}. ${moved.length} changed:\n${moved.join('\n')}`);
})().catch((e) => { console.error('Rents not updated: ' + e.message); process.exit(1); });
