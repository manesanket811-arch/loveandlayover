// Embeds YouTube players in hand-written pages (site/blog/*.html that aren't built from
// data/posts). Put an empty marker pair where a player should go:
//   <!-- video:VIDEOID --><!-- /video:VIDEOID -->
// Each run refills the markers with the player (video-embed.cjs), takes out old video data from
// <head> (<!-- video-ld:start/end -->), and removes the JS "related video" box on pages with a player. Safe to run repeatedly.
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const VE = require('./video-embed.cjs');

const DIR = path.join(ROOT, 'blog');
const BLOCK = /<!-- video:([\w-]{11}) -->[\s\S]*?<!-- \/video:\1 -->/g;
const LD = /\n?<!-- video-ld:start -->[\s\S]*?<!-- video-ld:end -->/;
let pages = 0, players = 0;

for (const file of fs.readdirSync(DIR).filter(f => f.endsWith('.html'))) {
  const p = path.join(DIR, file);
  let h = fs.readFileSync(p, 'utf8');
  const ids = [...h.matchAll(BLOCK)].map(m => m[1]);
  if (!ids.length && !LD.test(h)) continue;
  const url = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!url) throw new Error(`${file}: no canonical URL`);
  let first = true;
  h = h.replace(BLOCK, (m, id) => {
    const out = `<!-- video:${id} -->\n${first ? VE.STYLE + '\n' : ''}${VE.player(VE.getVideo(id, file))}\n<!-- /video:${id} -->`;
    first = false; return out;
  });
  h = h.replace(LD, '');
  if (ids.length) {
    h = h.replace(/<aside class="ll-video"[^>]*><\/aside>\n?/, '');
  }
  fs.writeFileSync(p, h);
  pages++; players += ids.length;
}
console.log(`Embedded ${players} videos on ${pages} hand-written pages`);
