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
  if (!p.source || !p.source.label || !/^https:\/\/[^/]+\/.+/.test(p.source.href || '')) errors.push(`place ${i + 1} (${p.name}): needs a source page (not just a site's homepage)`);
  if (/\b(open|opens|closes?)\b.*\b\d{1,2}(:\d{2})?\s*(am|pm)\b/i.test(p.what + ' ' + (p.tip || ''))) errors.push(`place ${i + 1}: keep opening hours out of the text`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const card = (p) => `<article class="pcard">
  <h2>${esc(p.name)}</h2>
  <p class="area">${esc(p.area)}</p>
  <p>${esc(p.what)}</p>
  <p class="mrt"><strong>Nearest MRT:</strong> ${esc(p.mrt)}</p>
  ${p.tip ? `<p class="tip"><strong>Tip:</strong> ${esc(p.tip)}</p>` : ''}
  <p class="plinks">${p.link ? `<a href="${esc(p.link.href)}">${esc(p.link.label)}</a>` : ''}<a href="${esc(p.source.href)}" target="_blank" rel="noopener">More: ${esc(p.source.label)}</a></p>
</article>`;

const jsonld = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: 'Indian places in Singapore',
  itemListElement: data.places.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name })),
};

const TITLE = 'Indian Places in Singapore: Little India, Temples, Mustafa';
const DESC = 'Little India, Tekka Centre, Mustafa Centre and three historic Hindu temples in Singapore: what each one is, the nearest MRT and what to know before you go.';
const URL_ = `${SITE}/singapore-indian-places.html`;
const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Singapore guide', item: `${SITE}/destinations/singapore.html` },
  { '@type': 'ListItem', position: 3, name: 'Indian places in Singapore', item: URL_ }] };
const checked = new Date(`${data.checked}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(TITLE)}</title>
<meta name="description" content="${esc(DESC)}">
<link rel="canonical" href="${URL_}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(TITLE)}">
<meta property="og:description" content="${esc(DESC)}">
<meta property="og:url" content="${URL_}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${SITE}/images/og/singapore.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(TITLE)}">
<meta name="twitter:description" content="${esc(DESC)}">
<meta name="twitter:image" content="${SITE}/images/og/singapore.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=11">
<style>
  .mh { background: var(--deep, #0b1526) url('/images/destinations/little-india-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .mh { background-image: url('/images/destinations/m/little-india-hero.webp'); } }
  .mh::before { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,22,40,.93), rgba(10,22,40,.6)); }
  .mh .wrap { position: relative; padding-top: 50px; padding-bottom: 42px; }
  .mh nav { font-size: .85rem; color: rgba(255,255,255,.8); } .mh nav a { color: #fff; font-weight: 600; }
  .mh .kick { display: inline-block; margin-top: 14px; font-size: .78rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #f0a559; }
  .mh h1 { font-size: clamp(2rem, 4.4vw, 3.2rem); font-weight: 900; margin: 8px 0 10px; }
  .mh p { color: rgba(255,255,255,.86); max-width: 720px; font-size: 1.05rem; }
  .pbody { padding-top: 40px; padding-bottom: 72px; }
  .pgrid { display: grid; gap: 18px; grid-template-columns: 1fr; }
  @media (min-width: 760px) { .pgrid { grid-template-columns: 1fr 1fr; } }
  .pcard { background: var(--card, #fff); border: 1px solid var(--line, #e5e7eb); border-radius: 18px; padding: 20px; }
  .pcard h2 { font-size: 1.25rem; margin: 0 0 2px; }
  .pcard p { margin: 8px 0; } .pcard .area { margin-top: 0; }
  .pcard .area, .pcard .mrt, .pcard .tip, .pnote { font-size: .92rem; color: var(--ink-soft, #555); }
  .plinks a, .prelated a { display: inline-block; margin: 4px 16px 4px 0; font-weight: 700; color: var(--accent-ink, #b5561a); text-decoration: underline; }
  .pnote { margin-top: 22px; }
  .prelated { margin-top: 32px; } .prelated h2 { font-size: 1.3rem; margin-bottom: 8px; }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${header('live')}
<main id="main">
<section class="mh"><div class="wrap">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/destinations/singapore.html">Singapore guide</a> › Indian places in Singapore</nav>
  <span class="kick">Singapore for Indians</span>
  <h1>Indian places in Singapore</h1>
  <p>${esc(data.intro)}</p>
</div></section>
<section class="pbody"><div class="wrap">
  <div class="pgrid">
${data.places.map(card).join('\n')}
  </div>
  <p class="pnote">Details last checked on ${checked}. Opening hours change, so check before you go.</p>
  <div class="prelated">
    <h2>Plan your trip</h2>
    ${data.related.map((r) => `<a href="${r.href}">${esc(r.label)}</a>`).join('\n    ')}
  </div>
</div></section>
</main>
${footer()}
${SCRIPT}
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log(`indian places: ${data.places.length} places, wrote ${path.relative(REPO, OUT)}`);
