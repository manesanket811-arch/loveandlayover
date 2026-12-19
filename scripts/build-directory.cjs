// Build "Made by Indians in Singapore": site/singapore-directory.html from data/directory.json.
// Only listings with the owner's consent and a checked date are shown. With no listings the page
// is not written (and any old copy is removed), so an empty list publishes nothing.
// Usage: node scripts/build-directory.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const SITE = 'https://www.loveandlayover.in';
const OUT = path.join(ROOT, 'singapore-directory.html');
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const REQUIRED = ['name', 'area', 'category', 'what', 'ournote', 'checked'];

const data = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'directory.json'), 'utf8'));
const errors = [];
const listings = [];
for (const [i, l] of (data.listings || []).entries()) {
  const where = `listing ${i + 1} (${l.name || 'no name'})`;
  for (const k of REQUIRED) if (!l[k]) errors.push(`${where}: missing ${k}`);
  if (l.consent !== true) errors.push(`${where}: no consent from the owner`);
  if (l.checked && !/^\d{4}-\d{2}-\d{2}$/.test(l.checked)) errors.push(`${where}: checked must be YYYY-MM-DD`);
  if (l.website && !/^https:\/\//.test(l.website)) errors.push(`${where}: website must be an https link`);
  if (l.video && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(l.video)) errors.push(`${where}: video must be a YouTube https link`);
  if (!errors.some((e) => e.startsWith(where))) listings.push(l);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

if (!listings.length) {
  if (fs.existsSync(OUT)) fs.unlinkSync(OUT);
  console.log('directory: no listings yet, page not written');
  process.exit(0);
}

const card = (l) => `<article class="dcard">
  <div class="dtop"><span class="tag">${esc(l.category)}</span><span class="area">${esc(l.area)}</span></div>
  <h2>${esc(l.name)}</h2>
  <p class="what">${esc(l.what)}</p>
  <p class="note"><strong>Our take:</strong> ${esc(l.ournote)}</p>
  ${l.hours ? `<p class="meta">Hours: ${esc(l.hours)}</p>` : ''}
  ${l.address ? `<p class="meta">${esc(l.address)}</p>` : ''}
  <div class="dlinks">${l.website ? `<a href="${esc(l.website)}" rel="noopener">Visit website</a>` : ''}${l.video ? `<a href="${esc(l.video)}" rel="noopener">Watch our visit</a>` : ''}</div>
  <p class="checked">Details checked ${esc(l.checked)}</p>
</article>`;

const jsonld = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: 'Made by Indians in Singapore',
  itemListElement: listings.map((l, i) => ({ '@type': 'ListItem', position: i + 1, name: l.name })),
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Made by Indians in Singapore: local business picks | Love &amp; Layovers</title>
<meta name="description" content="Indian-run businesses in Singapore that we have visited and can vouch for: food, services and more, with our own notes.">
<link rel="canonical" href="${SITE}/singapore-directory.html">
${FONTS || ''}
<style>
  .dgrid { display: grid; gap: 18px; grid-template-columns: 1fr; }
  @media (min-width: 720px) { .dgrid { grid-template-columns: 1fr 1fr; } }
  .dcard { background: var(--card, #fff); border: 1px solid var(--line, #e5e7eb); border-radius: 18px; padding: 20px; }
  .dcard h2 { font-size: 1.2rem; margin: 8px 0 6px; }
  .dtop { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .dcard .area { font-size: .85rem; color: var(--ink-soft, #555); }
  .dcard .what, .dcard .note { margin: 6px 0; }
  .dcard .meta, .dcard .checked { font-size: .85rem; color: var(--ink-soft, #555); margin: 4px 0; }
  .dlinks { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
  .dlinks a { font-weight: 700; }
</style>
${HEAD_LINKS}
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${header('news')}
<main id="main">
<section class="mh"><div class="wrap">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/singapore-news.html">Singapore News</a> › Made by Indians in Singapore</nav>
  <span class="kick">Local picks</span>
  <h1>Made by Indians in Singapore</h1>
  <p>Indian-run businesses in Singapore that we have visited or used, with our own notes. Every listing has the owner's consent, and we re-check the details regularly.</p>
</div></section>
<section class="mlayout"><div class="wrap">
  <div class="dgrid">
${listings.map(card).join('\n')}
  </div>
</div></section>
</main>
${footer()}
${SCRIPT}
${GA}
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log(`directory: ${listings.length} listing(s), wrote ${path.relative(REPO, OUT)}`);
