// Adds a "Book a free call" button to the end-of-article "Follow our life in Singapore"
// box (div.post-follow) on every blog post, generated or hand-written. The button sits
// between <!-- call-cta --> and <!-- /call-cta --> markers, so re-running updates it.
// Wording follows data/shop.json: "free" mode says "Book a free call", other modes
// "Book a call". Set "showCallCta": false in shop.json to remove the buttons everywhere.
// Run after build-posts (build-all does this).
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const shop = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'shop.json'), 'utf8'));
const show = shop.showCallCta !== false;
const label = shop.checkout === 'free' ? 'Book a free call with us' : 'Book a call with us';
const CTA = `<!-- call-cta --><a class="btn" href="/ask-us.html" style="background:var(--card, #fff);color:var(--ink, #0a1628)">📞 ${label}</a><!-- /call-cta -->`;
const OLD = /^[ \t]*<!-- call-cta -->[\s\S]*?<!-- \/call-cta -->[ \t]*\n/gm;  // the whole line it sits on

const dir = path.join(ROOT, 'blog');
let added = 0, pages = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) {
  const p = path.join(dir, f);
  let h = fs.readFileSync(p, 'utf8');
  const before = h;
  h = h.replace(OLD, '');
  const i = h.indexOf('<div class="post-follow">');
  if (i >= 0 && show) {
    // put the button at the end of the box's button row
    const row = h.indexOf('<div class="row">', i);
    const end = row >= 0 ? h.indexOf('</div>', row) : -1;
    if (end > 0 && end < h.indexOf('</div>', i) + 2000) {
      const lineStart = h.lastIndexOf('\n', end) + 1;   // own line, just above the row's closing </div>
      h = h.slice(0, lineStart) + '    ' + CTA + '\n' + h.slice(lineStart);
      added++;
    }
  }
  if (h !== before) { fs.writeFileSync(p, h); pages++; }
}
console.log(`call button on ${added} posts (${pages} files changed)`);
