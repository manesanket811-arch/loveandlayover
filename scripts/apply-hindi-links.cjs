// Adds a "हिंदी में" line under the heading of English pages that have a Hindi guide on the same
// topic but no full translation (data/hindi-links.json, issue #32). Between <!-- hindi-links -->
// markers so re-running updates it. Part of build-all, after the pages are built.
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const { pages } = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'hindi-links.json'), 'utf8'));
const { posts } = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'blog.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const BLOCK = /\n[ \t]*<!-- hindi-links -->[\s\S]*?<!-- \/hindi-links -->/g;

let changed = 0;
for (const [page, slugs] of Object.entries(pages)) {
  const file = path.join(ROOT, page), before = fs.readFileSync(file, 'utf8');
  let h = before.replace(BLOCK, '');
  const links = slugs.map((s) => {
    const p = posts[`/blog/${s}.html`];
    if (!p) throw new Error(`hindi-links.json: ${s} is not in data/blog.json`);
    return `<a href="/blog/${s}.html" hreflang="hi">${esc(p.title)}</a>`;
  }).join('');
  // Guides: after the row under the heading. Tools: after the first paragraph under the heading.
  const h1 = h.indexOf('</h1>'), row = h.indexOf('<div class="post-meta-row">', h1);
  const end = row > 0 ? h.indexOf('</div>', row) + 6 : h.indexOf('</p>', h1) + 4;
  if (h1 < 0 || end < 10) throw new Error(`${page}: no heading to put the Hindi line under`);
  h = `${h.slice(0, end)}\n    <!-- hindi-links --><p class="hi-line" lang="hi"><span>हिंदी में</span>${links}</p><!-- /hindi-links -->${h.slice(end)}`;
  if (h !== before) { fs.writeFileSync(file, h); changed++; }
}
console.log(`Hindi links on ${Object.keys(pages).length} English pages (${changed} files changed)`);
