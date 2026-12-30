// Write the saved SGD→INR rate (data/fx.json) into the transfer calculator page, so it
// shows a recent rate even before the browser fetches a fresher one.
// Usage: node scripts/build-transfer-calc.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const PAGE = path.join(ROOT, 'sgd-to-inr-transfer-calculator.html');
const fx = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'fx.json'), 'utf8'));
let html = fs.readFileSync(PAGE, 'utf8');
const re = /data-fx-rate="[^"]*" data-fx-date="[^"]*"/;
if (!re.test(html)) throw new Error('transfer calculator: data-fx attributes not found');
let next = html.replace(re, `data-fx-rate="${fx.sgdInr}" data-fx-date="${fx.date}"`)
  .replace(/(<p class="rate-line" id="rateLine">Mid-market rate: <b>1 SGD = ₹)[\d.]+/, `$1${Number(fx.sgdInr).toFixed(2)}`);
// Table of common amounts: people search for these ("15000 sgd to inr")
const AMOUNTS = [100, 300, 500, 1000, 1600, 1900, 2100, 3000, 5000, 6500, 8000, 9000, 10000, 12500, 15000, 20000, 24000, 28000, 35000, 50000, 70000, 80000, 90000, 100000, 200000, 500000];
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const words = (n) => (n >= 1e7 ? `${(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `${(n / 1e5).toFixed(2)} lakh` : '');
const when = new Date(`${fx.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const table = `<h2 id="amounts">SGD to INR: common amounts</h2>
    <p>At the mid-market rate of ₹${Number(fx.sgdInr).toFixed(2)} for S$1 (${when}). A bank or app will usually give you a little less.</p>
    <div style="overflow-x:auto;margin:12px 0 28px"><table class="tbl-light" style="width:100%;border-collapse:collapse;margin:0"><thead><tr><th>Singapore dollars</th><th>Indian rupees</th></tr></thead><tbody>${AMOUNTS.map((a) => `<tr><td>S$${a.toLocaleString('en-US')}</td><td><strong>${inr(a * fx.sgdInr)}</strong>${words(a * fx.sgdInr) ? ` <small>(${words(a * fx.sgdInr)})</small>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
if (!/<!-- amounts:start -->[\s\S]*?<!-- amounts:end -->/.test(next)) throw new Error('transfer calculator: amounts markers not found');
next = next.replace(/<!-- amounts:start -->[\s\S]*?<!-- amounts:end -->/, () => `<!-- amounts:start -->${table}<!-- amounts:end -->`);
if (next !== html) fs.writeFileSync(PAGE, next);
console.log(`transfer calculator: SGD→INR ${fx.sgdInr} (${fx.date})`);
