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
const next = html.replace(re, `data-fx-rate="${fx.sgdInr}" data-fx-date="${fx.date}"`)
  .replace(/(<p class="rate-line" id="rateLine">Mid-market rate: <b>1 SGD = ₹)[\d.]+/, `$1${Number(fx.sgdInr).toFixed(2)}`);
if (next !== html) fs.writeFileSync(PAGE, next);
console.log(`transfer calculator: SGD→INR ${fx.sgdInr} (${fx.date})`);
