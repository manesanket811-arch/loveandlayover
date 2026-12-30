// Generate sitemap.xml, with <lastmod> = the day the page's own words last changed. A new menu,
// footer or style file touches every page but isn't news, and Google stops trusting dates that
// change every day (issue #153). data/page-dates.json remembers each page's text (as a short
// hash) and its date; a page whose text is different gets today's date.
// Video pages live in sitemap_videos.xml (scripts/build-video-pages.cjs).
// Pages with <meta name="robots" content="noindex…"> are left out.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');  // ROOT = the published site folder
const SITE = 'https://www.loveandlayover.in';
const SKIP = new Set(['404.html', 'itinerary-builder.html', 'faq.html', 'resources.html', 'newsletter.html', 'testimonials.html', 'googlea392d90b0eaf0e6a.html', 'googledfb7c43a42441c71.html']);

function pages() {
  const list = fs.readdirSync(ROOT).filter(f => f.endsWith('.html'));
  for (const dir of ['destinations', 'blog', 'singapore-events']) {
    if (!fs.existsSync(path.join(ROOT, dir))) continue;
    for (const f of fs.readdirSync(path.join(ROOT, dir))) if (f.endsWith('.html')) list.push(`${dir}/${f}`);
  }
  for (const s of require('./video-series.cjs').series) list.push(s.url.slice(1));   // videos/<series>.html
  return list.filter((f) => {
    if (SKIP.has(f)) return false;
    const h = fs.readFileSync(path.join(ROOT, f), 'utf8'), canon = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    // A copy that points to another page ("this month" -> the dated page) stays out
    return !/<meta name="robots" content="noindex/i.test(h) && (!canon || canon === url(f));
  });
}

const { ownText } = require('./indexnow.cjs');
const LEDGER = path.join(REPO, 'data', 'page-dates.json');
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);  // Singapore date
const dates = fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : {};
const seen = {};
function lastmod(file) {
  const h = crypto.createHash('sha1').update(ownText(fs.readFileSync(path.join(ROOT, file), 'utf8'))).digest('hex').slice(0, 12);
  const old = dates[file];
  return (seen[file] = old && old.startsWith(h) ? old : `${h} ${today}`).slice(13);
}

function url(file) {
  if (file === 'index.html') return `${SITE}/`;
  if (file.endsWith('/index.html')) return `${SITE}/${file.slice(0, -'index.html'.length)}`;
  return `${SITE}/${file}`;
}

function priority(file) {
  if (file === 'index.html') return '1.0';
  if (file === 'destinations/index.html' || file === 'work-with-us.html') return '0.9';
  if (file.startsWith('destinations/') || file.startsWith('blog/')) return '0.8';
  return '0.7';
}

const order = (f) => (f === 'index.html' ? 0 : f.startsWith('destinations/') ? 1 : f.startsWith('blog') ? 2 : 3);
const entries = pages()
  .sort((a, b) => order(a) - order(b) || (a.endsWith('index.html') ? -1 : b.endsWith('index.html') ? 1 : a.localeCompare(b)))
  .map(f => `  <url>\n    <loc>${url(f)}</loc>\n    <lastmod>${lastmod(f)}</lastmod>\n    <priority>${priority(f)}</priority>\n  </url>`);

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`);
fs.writeFileSync(LEDGER, JSON.stringify(Object.fromEntries(Object.entries(seen).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
console.log(`sitemap.xml: ${entries.length} pages`);
