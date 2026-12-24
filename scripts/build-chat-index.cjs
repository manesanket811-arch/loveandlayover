// Build chat-index.json for the site chat helper (src/js/chat.js, issue #124).
// Every question and answer already on our pages (the FAQ structured data), plus the
// title, summary and headings of every page. No AI: the helper only searches this file,
// in the visitor's browser. Run after build-search-index.
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'search-index.json'), 'utf8')).filter((p) => p.y !== 'Video');
const clean = (t) => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const tidy = (t) => clean(t).replace(/ :/g, ':');
// Keep whole sentences, up to about 340 characters
function short(t, max = 340) {
  if (t.length <= max) return t;
  const parts = t.match(/[^.!?।]+[.!?।]+(?=\s|$)|[^.!?।]+$/g) || [t];
  let out = '';
  for (const s of parts) { if (out && (out + s).length > max) break; out += s; }
  return out.trim();
}
const p = [], q = [], seen = new Set();
for (const pg of pages) {
  const file = path.join(ROOT, pg.u.endsWith('/') ? `${pg.u}index.html` : pg.u);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8'), at = p.length;
  const hi = /<html[^>]*lang="hi"/.test(html) ? 1 : 0;
  p.push([pg.u, tidy(pg.t), pg.y, pg.d || '', (pg.h || '').slice(0, 600), hi]);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== 'object') return;
      if (o['@type'] === 'FAQPage') for (const x of [].concat(o.mainEntity || [])) {
        const ask = clean(x.name), ans = short(clean((x.acceptedAnswer || {}).text || '')), key = `${ask.toLowerCase()}|${at}`;
        if (ask && ans && !seen.has(key)) { seen.add(key); q.push([at, ask, ans]); }
      }
      Object.values(o).forEach(walk);
    };
    walk(j);
  }
}
const out = JSON.stringify({ p, q });
fs.writeFileSync(path.join(ROOT, 'chat-index.json'), out);
console.log(`chat-index.json: ${q.length} questions, ${p.length} pages, ${Math.round(out.length / 1024)} KB`);
