// Build site/singapore-indian-places.html from data/singapore-indian-places.json.
// Public landmarks only (no owner consent needed). Keep facts to what can be checked.
// Usage: node scripts/build-indian-places.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const SITE = 'https://www.loveandlayover.in';
const OUT = path.join(ROOT, 'singapore-indian-places.html');
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const data = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'singapore-indian-places.json'), 'utf8'));
const errors = [];
for (const [i, p] of data.places.entries()) {
  for (const k of ['name', 'area', 'what', 'mrt']) if (!p[k]) errors.push(`place ${i + 1} (${p.name || '?'}): missing ${k}`);
  if (p.official && !/^https:\/\//.test(p.official)) errors.push(`place ${i + 1}: official must be an https link`);
  if (/\b(open|opens|closes?)\b.*\b\d{1,2}(:\d{2})?\s*(am|pm)\b/i.test(p.what + ' ' + (p.tip || ''))) errors.push(`place ${i + 1}: keep opening hours out of the text`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const card = (p) => `<article class="pcard">
  <h2>${esc(p.name)}</h2>
  <p class="area">${esc(p.area)}</p>
  <p>${esc(p.what)}</p>
  <p class="mrt"><strong>Nearest MRT:</strong> ${esc(p.mrt)}</p>
  ${p.tip ? `<p class="tip"><strong>Tip:</strong> ${esc(p.tip)}</p>` : ''}
  ${p.official ? `<p><a href="${esc(p.official)}" rel="noopener">Official site</a></p>` : ''}
</article>`;

const jsonld = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: 'Indian places in Singapore',
  itemListElement: data.places.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name })),
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Indian places in Singapore: Little India, temples and markets | Love &amp; Layovers</title>
<meta name="description" content="The Indian places in Singapore people ask about most: Little India, Tekka Centre, Mustafa Centre and the Hindu temples, with nearest MRT stations and tips.">
<link rel="canonical" href="${SITE}/singapore-indian-places.html">
${FONTS || ''}
<link rel="stylesheet" href="/css/core.css?v=9">
<style>
  .pgrid { display: grid; gap: 18px; grid-template-columns: 1fr; }
  @media (min-width: 720px) { .pgrid { grid-template-columns: 1fr 1fr; } }
  .pcard { background: var(--card, #fff); border: 1px solid var(--line, #e5e7eb); border-radius: 18px; padding: 20px; }
  .pcard h2 { font-size: 1.2rem; margin: 0 0 4px; }
  .pcard .area, .pcard .mrt, .pcard .tip { font-size: .92rem; color: var(--ink-soft, #555); margin: 6px 0; }
  .prelated { margin-top: 32px; }
  .prelated a { display: inline-block; margin: 4px 10px 4px 0; font-weight: 700; }
</style>
${HEAD_LINKS}
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${header('news')}
<main id="main">
<section class="mh"><div class="wrap">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/singapore-news.html">Singapore News</a> › Indian places in Singapore</nav>
  <span class="kick">Singapore for Indians</span>
  <h1>Indian places in Singapore</h1>
  <p>${esc(data.intro)}</p>
  <p class="hours-note">Opening hours and prices change, so check the official websites before you go.</p>
</div></section>
<section class="mlayout"><div class="wrap">
  <div class="pgrid">
${data.places.map(card).join('\n')}
  </div>
  <div class="prelated">
    <h2>Plan your trip</h2>
    ${data.related.map((r) => `<a href="${r.href}">${esc(r.label)}</a>`).join('\n    ')}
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
console.log(`indian places: ${data.places.length} places, wrote ${path.relative(REPO, OUT)}`);
