// Tag every page's header with the journey it belongs to (move, live, travel, brands), so the
// site colours that part of the site and highlights the right menu item.
// Runs after the page builders (see build-all.cjs). Idempotent.
// Usage: node scripts/apply-journey.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const blog = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'blog.json'), 'utf8'));
const SECTION = { moving: 'move', living: 'live', 'visit-singapore': 'travel', asia: 'travel', plan: 'travel' };
const byUrl = {};
for (const s of blog.sections) {
  const j = SECTION[s.id];
  if (j) for (const u of s.posts) if (!byUrl[u]) byUrl[u] = j;
}
const HINDI = { 'singapore-cost-of-living-hindi': 'move', 'places-to-visit-in-singapore-hindi': 'travel', 'batam-trip-hindi': 'travel', 'singapore-jankari-hindi': 'travel', 'singapore-job-hindi': 'move', 'work-permit-s-pass-hindi': 'move', 'singapore-pr-hindi': 'move', 'renting-in-singapore-hindi': 'move', 'send-money-to-india-hindi': 'live', 'bank-account-singapore-hindi': 'move', 'driving-in-singapore-hindi': 'move', 'moving-to-singapore-hindi': 'move', 'singapore-salary-hindi': 'move', 'singapore-tax-hindi': 'move', 'singapore-trip-cost-hindi': 'travel', 'singapore-visa-hindi': 'travel', 'malaysia-visa-hindi': 'travel', 'gold-limit-hindi': 'live', 'singapore-flights-hindi': 'travel', 'singapore-to-malaysia-hindi': 'travel', 'singapore-5-day-itinerary-hindi': 'travel', 'what-not-to-bring-singapore-hindi': 'travel', 'singapore-shopping-hindi': 'travel' };
const PAGES = {
  'move.html': 'move', 'singapore-salary-calculator.html': 'move', 'compass-score-calculator.html': 'move', 'singapore-move-planner.html': 'move', 'singapore-salary-by-job.html': 'move', 'singapore-area-finder.html': 'move',
  'live.html': 'live', 'sgd-to-inr-transfer-calculator.html': 'live', 'singapore-news.html': 'live', 'singapore-this-month.html': 'live', 'singapore-leave-planner.html': 'live',
  'travel.html': 'travel', 'singapore-trip-cost-calculator.html': 'travel', 'changi-layover-planner.html': 'travel', 'visa-checker.html': 'travel', 'trip-finder.html': 'travel', 'singapore-today.html': 'travel', 'malaysia-trip-checker.html': 'travel',
  'media-kit.html': 'brands', 'work-with-us.html': 'brands', 'indian-creators-singapore.html': 'brands',
  'tools.html': 'tools',
};

function journey(rel) {
  if (PAGES[rel]) return PAGES[rel];
  if (rel.startsWith('destinations/')) return 'travel';
  if (rel.startsWith('singapore-events/')) return 'live';
  if (rel.startsWith('blog/')) {
    const slug = rel.slice(5, -5);
    if (HINDI[slug]) return HINDI[slug];
    if (byUrl[`/${rel}`]) return byUrl[`/${rel}`];
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (html.includes('"NewsArticle"')) return 'live';
    return '';
  }
  return '';
}

const files = [];
for (const f of fs.readdirSync(ROOT)) if (f.endsWith('.html')) files.push(f);
for (const dir of ['blog', 'destinations', 'singapore-events', 'videos']) {
  const d = path.join(ROOT, dir);
  if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (f.endsWith('.html')) files.push(`${dir}/${f}`);
}

let changed = 0;
for (const rel of files) {
  const full = path.join(ROOT, rel);
  const html = fs.readFileSync(full, 'utf8');
  if (!html.includes('<header class="hdr" id="hdr"')) continue;
  const j = journey(rel);
  let next = html.replace(/<header class="hdr" id="hdr"(?: data-journey="[a-z]*")?>/, `<header class="hdr" id="hdr"${j ? ` data-journey="${j}"` : ''}>`);
  // Highlight the journey in the menu when the page didn't set a current item itself
  if (['move', 'live', 'travel'].includes(j)) {
    const nav = next.match(/<nav class="site-nav"[\s\S]*?<\/nav>/);
    if (nav && !nav[0].includes('aria-current')) {
      next = next.replace(nav[0], nav[0].replace(`<a class="nv-a" href="/${j}.html">`, `<a class="nv-a" href="/${j}.html" aria-current="page">`));
    }
  }
  if (next !== html) { fs.writeFileSync(full, next); changed++; }
}
console.log(`journey tags: ${changed} pages updated`);
