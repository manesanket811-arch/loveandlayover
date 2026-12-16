// Add an "EN | हिंदी" language switch under the header of every blog page that has a
// translation (pages with <link rel="alternate" hreflang="hi"> and hreflang="en"), and
// remove the older "यह गाइड हिंदी में पढ़ें" line. Between <!-- lang-switch --> markers so
// re-running updates it. No dependencies; part of build-all (after the pages are built).
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const DIR = path.join(ROOT, 'blog');
const SITE = 'https://www.loveandlayover.in';
const OLD_LINE = /\n?<p lang="hi" style="margin-top:-8px"><a href="[^"]+">यह गाइड हिंदी में पढ़ें →<\/a><\/p>/g;
const BLOCK = /\n?[ \t]*<!-- lang-switch -->[\s\S]*?<!-- \/lang-switch -->/g;  // with its indent
const STYLE = '<style>.lang-switch{display:inline-flex;margin-top:14px;padding:3px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(6px)}.lang-switch a{padding:5px 14px;border-radius:999px;font-size:.85rem;font-weight:700;color:#fff;text-decoration:none}.lang-switch a[aria-current]{background:var(--card, #fff);color:var(--ink, #0a1628)}.lang-switch a:not([aria-current]):hover{background:rgba(255,255,255,.18)}</style>';

let pages = 0, changed = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.html'))) {
  const p = path.join(DIR, f);
  let h = fs.readFileSync(p, 'utf8');
  const before = h;
  h = h.replace(OLD_LINE, '').replace(BLOCK, '');
  const en = (h.match(/<link rel="alternate" hreflang="en" href="([^"]+)">/) || [])[1];
  const hi = (h.match(/<link rel="alternate" hreflang="hi" href="([^"]+)">/) || [])[1];
  const lang = (h.match(/<html lang="([a-z]+)"/) || [])[1] || 'en';
  if (en && hi && h.includes('<div class="post-meta-row">')) {
    const cur = (l) => (l === lang ? ' aria-current="true"' : '');
    const sw = `<!-- lang-switch -->${STYLE}<nav class="lang-switch" aria-label="Language"><a href="${en.replace(SITE, '')}" lang="en" hreflang="en"${cur('en')}>EN</a><a href="${hi.replace(SITE, '')}" lang="hi" hreflang="hi"${cur('hi')}>हिंदी</a></nav><!-- /lang-switch -->`;
    // right after the meta row's closing </div>
    const i = h.indexOf('<div class="post-meta-row">');
    const j = h.indexOf('</div>', i) + 6;
    h = h.slice(0, j) + '\n    ' + sw + h.slice(j);
    pages++;
  }
  if (h !== before) { fs.writeFileSync(p, h); changed++; }
}
console.log(`language switch on ${pages} pages (${changed} files changed)`);
