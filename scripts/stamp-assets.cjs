// Stamp content-hash cache-busting query strings (?v=<sha256-8>) onto every
// /css/*.css and /js/*.js reference across site/**/*.html (and chat.css/chat.js
// inside site/js/site.js). Deterministic and idempotent: running twice changes nothing.
// Usage: node scripts/stamp-assets.cjs
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const hashOf = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8);

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(entry.name)) out.push(full);
  }
  return out;
}

function collectHashes() {
  const map = new Map();
  for (const folder of ['css', 'js']) {
    const dir = path.join(ROOT, folder);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      const ext = folder === 'css' ? '.css' : '.js';
      if (f.endsWith(ext)) map.set(`/${folder}/${f}`, hashOf(path.join(dir, f)));
    }
  }
  return map;
}

// First keep dynamically loaded chat.css / chat.js hashes current inside site/js/site.js
let changed = 0;
let hashes = collectHashes();
const siteJsPath = path.join(ROOT, 'js', 'site.js');
if (fs.existsSync(siteJsPath)) {
  const before = fs.readFileSync(siteJsPath, 'utf8');
  const after = before.replace(/\/(css\/chat\.css|js\/chat\.js)(?:\?v=[\w-]+)?/g, (m, rel) => {
    const h = hashes.get(`/${rel}`);
    return h ? `/${rel}?v=${h}` : m;
  });
  if (after !== before) {
    fs.writeFileSync(siteJsPath, after);
    changed++;
    hashes = collectHashes(); // re-hash site.js after updating its internal chat refs
  }
}

const ASSET_REF = /((?:href|src)=")(\/(?:css|js)\/[^"?]+\.(?:css|js))(?:\?v=[\w-]+)?(")/g;
for (const file of walkHtml(ROOT)) {
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(ASSET_REF, (m, pre, url, post) => {
    const h = hashes.get(url);
    return h ? `${pre}${url}?v=${h}${post}` : m;
  });
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed++;
  }
}

console.log(`stamped ${hashes.size} assets across ${changed} changed file${changed === 1 ? '' : 's'}`);
