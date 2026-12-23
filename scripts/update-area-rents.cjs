// Median HDB rents by area for the area finder (issue #99): writes "rents" and "months" in data/areas.json.
// Source: "Renting Out of Flats", HDB, data.gov.sg (Singapore Open Data Licence).
//   node scripts/update-area-rents.cjs              download the file and use the latest six full months
//   node scripts/update-area-rents.cjs rent.csv     use a file you already have
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'areas.json');
const ID = 'd_c9f57187485a850908655db0e8cfe651';
const MIN = 15; // fewer approvals than this: no figure
const FLATS = { '3-ROOM': '3', '4-ROOM': '4', '5-ROOM': '5' };

(async () => {
  let csv;
  if (process.argv[2]) csv = fs.readFileSync(process.argv[2], 'utf8');
  else {
    const r = await (await fetch(`https://api-open.data.gov.sg/v1/public/api/datasets/${ID}/poll-download`)).json();
    if (!r.data || !r.data.url) throw new Error('data.gov.sg gave no download link');
    csv = await (await fetch(r.data.url)).text();
  }
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  if (head !== 'rent_approval_date,town,block,street_name,flat_type,monthly_rent') throw new Error('The file has changed: ' + head);
  const rows = lines.map((l) => l.split(','));
  const months = [...new Set(rows.map((r) => r[0]))].sort().filter((m) => m < new Date().toISOString().slice(0, 7)).slice(-6);
  const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const streets = new Set(d.littleIndiaStreets), g = {};
  for (const [m, town, , street, flat, rent] of rows) {
    if (!months.includes(m) || !FLATS[flat]) continue;
    const t = ['CENTRAL', 'KALLANG/WHAMPOA'].includes(town) && streets.has(street) ? 'LITTLE INDIA' : town;
    ((g[t] ??= {})[FLATS[flat]] ??= []).push(+rent);
  }
  const median = (a) => { a.sort((x, y) => x - y); const h = a.length >> 1; return Math.round(a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2); };
  for (const a of d.areas) {
    if (!g[a.town]) throw new Error('No rents for ' + a.town);
    a.rents = {}; for (const k of ['3', '4', '5']) if ((g[a.town][k] || []).length >= MIN) a.rents[k] = median(g[a.town][k]);
  }
  d.months = [months[0], months.at(-1)];
  fs.writeFileSync(FILE, JSON.stringify(d, null, 1) + '\n');
  console.log(`areas.json: ${d.areas.length} areas, ${months[0]} to ${months.at(-1)}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
