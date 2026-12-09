// Fill the numbers block on media-kit.html (between <!-- KIT-STATS --> markers) from real data:
// - YouTube: data/channel-stats.json (written daily by fetch-channel-stats.cjs when the
//   YT_API_KEY secret exists, or edited by hand: same format, set "updated" to the date)
// - This website: counts of videos, guides, Hindi guides, destination guides and free tools
// Numbers are shown as rounded floors ("12.3K+") so they never overstate.
// Usage: node scripts/build-media-kit.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const PAGE = path.join(ROOT, 'media-kit.html');
const STATS = path.join(REPO, 'data', 'channel-stats.json');

const floorFmt = (n) => {
  if (n == null || !isFinite(n)) return null;
  if (n < 1000) return String(n);
  if (n < 10000) return `${Math.floor(n / 100) / 10}K+`.replace('.0K', 'K');
  if (n < 1e6) return `${Math.floor(n / 1000)}K+`;
  return `${Math.floor(n / 1e5) / 10}M+`.replace('.0M', 'M');
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

// ---- site counts ----
const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8'));
const posts = fs.readdirSync(path.join(REPO, 'data', 'posts')).map((f) => JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'posts', f), 'utf8')));
const guides = fs.readdirSync(path.join(ROOT, 'blog')).filter((f) => f.endsWith('.html')).length;
const hindi = posts.filter((p) => p.lang === 'hi').length;
const destinations = fs.readdirSync(path.join(ROOT, 'destinations')).filter((f) => f.endsWith('.html') && f !== 'index.html').length;
const tools = (fs.readFileSync(path.join(ROOT, 'tools.html'), 'utf8').match(/<a class="tool" href="\/(?!ask-us)[^"]+"/g) || []).length;

// ---- YouTube ----
let yt = null, updated = null, geo = null;
if (fs.existsSync(STATS)) {
  const s = JSON.parse(fs.readFileSync(STATS, 'utf8'));
  if (s.youtube && s.updated) { yt = s.youtube; updated = s.updated; }
  // "geo": { "asOf": "YYYY-MM-DD", "period": "last 90 days", "top": [{ "country": "India", "share": 52.3 }, ...] }
  if (s.geo && s.geo.asOf && Array.isArray(s.geo.top) && s.geo.top.length) geo = s.geo;
}
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const geoBlock = geo ? `
    <div class="kit-group">
      <h3>Where our YouTube viewers are</h3>
      <div class="kit-geo">
${geo.top.slice(0, 6).map((g) => `        <div class="geo-row"><span>${esc(g.country)}</span><i style="--w:${Math.max(2, Math.min(100, g.share))}%"></i><b>${Math.floor(g.share)}%</b></div>`).join('\n')}
      </div>
      <p class="kit-asof">Share of views by country from YouTube Analytics${geo.period ? `, ${esc(geo.period)}` : ''} · as of ${longDate(geo.asOf)}</p>
    </div>` : '';

const tile = (value, label, sub) => `      <div class="kit-stat"><b>${value}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;

const ytTiles = yt ? [
  yt.views != null && tile(floorFmt(yt.views), 'YouTube views, all time'),
  yt.videos != null && tile(floorFmt(yt.videos), 'Videos and Shorts published'),
  yt.recentAvgViews != null && tile(floorFmt(yt.recentAvgViews), 'Average views per video', `last ${yt.recentCount} long videos`),
].filter(Boolean) : [tile(floorFmt(videos.length), 'Videos and Shorts on our site', `${videos.filter((v) => v.duration === '< 1 min').length} of them Shorts`)];

const block = `<!-- KIT-STATS -->
    <div class="kit-group">
      <h3>YouTube <a href="https://www.youtube.com/@LoveAndLayover" target="_blank" rel="noopener">@LoveAndLayover</a></h3>
      <div class="kit-stats">
${ytTiles.join('\n')}
      </div>
      <p class="kit-asof">${updated ? `Live from YouTube · as of ${longDate(updated)}` : 'Channel numbers are being connected. Ask us for current figures.'}</p>
    </div>${geoBlock}
    <div class="kit-group">
      <h3>Community</h3>
      <div class="kit-stats">
${tile('45K+', 'Community reach across our spaces')}
${tile('14+', 'Brand partners so far')}
${tile('4', 'Channels', 'YouTube + 3 Instagram accounts')}
      </div>
    </div>
    <div class="kit-group">
      <h3>This website <a href="/">loveandlayover.in</a></h3>
      <div class="kit-stats">
${tile(guides, 'Guides and articles', `${hindi} in Hindi`)}
${tile(destinations, 'Destination guides')}
${tile(tools, 'Free tools', 'salary, COMPASS, trip cost, layovers')}
${tile('Daily', 'Singapore news briefing')}
      </div>
      <p class="kit-asof">Counted from the site itself every time it is rebuilt.</p>
    </div>
    <!-- /KIT-STATS -->`;

let html = fs.readFileSync(PAGE, 'utf8');
const re = /<!-- KIT-STATS -->[\s\S]*?<!-- \/KIT-STATS -->/;
if (!re.test(html)) throw new Error('media-kit.html: KIT-STATS markers not found');
const next = html.replace(re, block);
if (next !== html) fs.writeFileSync(PAGE, next);
console.log(`media-kit.html: ${yt ? `YouTube as of ${updated}` : 'no YouTube stats yet'}, ${guides} guides, ${destinations} destinations, ${tools} tools`);
