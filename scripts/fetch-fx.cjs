// Save today's SGD→INR reference rate (European Central Bank, via the free Frankfurter API)
// to data/fx.json for the transfer calculator. The page also tries a fresh rate in the
// browser; this keeps a recent one built in. A failed fetch keeps the last saved rate.
// Usage: node scripts/fetch-fx.cjs
const fs = require('fs');
const path = require('path');
const https = require('https');

const OUT = path.join(__dirname, '..', 'data', 'fx.json');
const URL = 'https://api.frankfurter.dev/v1/latest?base=SGD&symbols=INR';

https.get(URL, (res) => {
  let body = '';
  res.setEncoding('utf8');
  res.on('data', (c) => { body += c; });
  res.on('end', () => {
    try {
      if (res.statusCode !== 200) throw new Error(`HTTP ${res.statusCode}`);
      const d = JSON.parse(body);
      const rate = d.rates && d.rates.INR;
      if (!(rate > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) throw new Error('unexpected response');
      fs.writeFileSync(OUT, JSON.stringify({ date: d.date, sgdInr: rate, source: 'European Central Bank reference rates via frankfurter.dev' }, null, 2) + '\n');
      console.log(`SGD→INR ${rate} (${d.date})`);
    } catch (e) { console.log(`::warning::FX rate not refreshed: ${e.message}`); }
  });
}).on('error', (e) => console.log(`::warning::FX rate not refreshed: ${e.message}`));
