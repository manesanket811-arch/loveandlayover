// Month-by-month climate for each destination guide's main city (issue #61), from the Open-Meteo
// historical weather API (ERA5 reanalysis, free, no key). Ten full years (2015–2024) of daily data
// become monthly averages: typical daytime high, rainfall and rainy days, plus the city's time zone.
// Writes data/climate.json. Existing cities are kept; pass slugs to refresh only those.
// Usage: node scripts/fetch-climate.cjs [slug…]
const fs = require('fs');
const path = require('path');
const https = require('https');
const { CITY } = require('./guide-data.cjs');
const { REPO } = require('./paths.cjs');

const OUT = path.join(REPO, 'data', 'climate.json');
const YEARS = [2015, 2024];

const get = (url) => new Promise((resolve, reject) => {
  https.get(url, { headers: { 'User-Agent': 'LoveAndLayoversSite/1.0 (+https://www.loveandlayover.in)' } }, (res) => {
    let body = ''; res.on('data', (c) => { body += c; });
    res.on('end', () => (res.statusCode === 200 ? resolve(JSON.parse(body)) : reject(new Error(`${res.statusCode} ${body.slice(0, 200)}`))));
  }).on('error', reject);
});

async function climate([city, lat, lon]) {
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${YEARS[0]}-01-01&end_date=${YEARS[1]}-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
  const d = await get(url);
  const m = Array.from({ length: 12 }, () => ({ hi: [], lo: [], rain: 0, wet: 0 }));
  d.daily.time.forEach((t, i) => {
    const k = +t.slice(5, 7) - 1;
    const hi = d.daily.temperature_2m_max[i], lo = d.daily.temperature_2m_min[i], p = d.daily.precipitation_sum[i];
    if (hi != null) m[k].hi.push(hi);
    if (lo != null) m[k].lo.push(lo);
    if (p != null) { m[k].rain += p; if (p >= 1) m[k].wet++; }
  });
  const years = YEARS[1] - YEARS[0] + 1;
  const avg = (a) => Math.round(a.reduce((s, x) => s + x, 0) / a.length);
  return {
    city, tz: d.timezone,
    months: m.map((x) => ({ hi: avg(x.hi), lo: avg(x.lo), rain: Math.round(x.rain / years), wet: Math.round(x.wet / years) })),
  };
}

(async () => {
  const data = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const only = process.argv.slice(2);
  const slugs = Object.keys(CITY).filter((s) => (only.length ? only.includes(s) : !data.cities || !data.cities[s]));
  data._readme = `Monthly climate per guide city: average daily high/low (°C), monthly rainfall (mm) and days with 1 mm+ of rain, ${YEARS[0]}–${YEARS[1]}. Source: Open-Meteo historical weather API (ERA5). Built by scripts/fetch-climate.cjs.`;
  data.cities = data.cities || {};
  for (const s of slugs) {
    try { data.cities[s] = await climate(CITY[s]); console.log(`✓ ${s} (${CITY[s][0]})`); }
    catch (e) { console.error(`✗ ${s}: ${e.message}`); process.exitCode = 1; }
    await new Promise((r) => setTimeout(r, 2500));
  }
  data.cities = Object.fromEntries(Object.entries(data.cities).sort());
  fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n');
  console.log(`climate.json: ${Object.keys(data.cities).length} cities`);
})();
