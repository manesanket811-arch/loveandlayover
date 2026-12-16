// Videos page (videos.html) on the v2 design system, built from videos-data.json so every video
// card is in the HTML (fast, and readable by search engines). Filters and search run in the
// browser (js/site.js). Keeps the SEO head from data/videos-head.html.
// Usage: node scripts/build-videos-index.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const chrome = require('./site-chrome.cjs');

const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8')).slice().sort((a, b) => b.published.localeCompare(a.published));
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));
const head = fs.readFileSync(path.join(REPO, 'data', 'videos-head.html'), 'utf8');

const SUBSCRIBE = 'https://www.youtube.com/@LoveAndLayover?sub_confirmation=1';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isShort = (v) => v.duration === '< 1 min';
const clean = (t) => t.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s*\|\s*$/, '').replace(/\s{2,}/g, ' ').trim() || t;
const thumb = (v) => `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const seriesDay = (v) => { const m = v.title.match(/(?:^|\D)(\d{1,2})\s*\/\s*30\b/) || `${v.fullDescription || v.description || ''}`.match(/\bday (\d{1,2}) of (?:my|our) daily vlog series/i); return m ? parseInt(m[1], 10) : null; };
const floorK = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}K+` : String(n));

// Topic tags from the title (the data's own "type" is mostly just "Travel")
const TAGS = [
  ['series', (v) => seriesDay(v) !== null],
  ['singapore', (v) => /singapore|sentosa|marina|changi|hdb|condo|mrt|hawker|sg\b/i.test(v.title)],
  ['trips', (v) => /trip|travel|bali|bintan|malaysia|genting|thailand|vietnam|dubai|japan|india|goa|pune|mumbai|kerala|resort|day trip|itinerary/i.test(v.title) || /Day Trip|Destination Guide/.test(v.type)],
  ['food', (v) => /food|eat|biryani|bhaji|cafe|café|restaurant|street food|cook|recipe|dosa|chai|dinner|lunch|breakfast/i.test(v.title) || v.type === 'Food Tour'],
  ['festivals', (v) => /diwali|deepavali|ganesh|ganpati|navratri|holi|independence day|christmas|new year|birthday|anniversary|festival|ganeshotsav/i.test(v.title)],
  ['shorts', isShort],
];
const tagsOf = (v) => TAGS.filter(([, f]) => f(v)).map(([t]) => t).join(' ');
const COUNT = Object.fromEntries(TAGS.map(([t, f]) => [t, videos.filter(f).length]));

const card = (v) => `<a class="vcard2${isShort(v) ? ' is-short' : ''}" href="/videos/${v.id}.html" data-tags="${tagsOf(v)}" data-q="${esc(clean(v.title).toLowerCase())}"><span class="vc-thumb"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"><i aria-hidden="true">▶</i></span><span class="vc-body"><b>${esc(clean(v.title))}</b><small>${seriesDay(v) !== null ? `Day ${seriesDay(v)} · ` : ''}${isShort(v) ? 'Short' : 'Video'} · ${esc(fmtDate(v.published))}</small></span></a>`;

const latest = videos.find((v) => !isShort(v));
const series = videos.filter((v) => seriesDay(v) !== null).sort((a, b) => seriesDay(a) - seriesDay(b));
const maxDay = series.length ? Math.max(...series.map(seriesDay)) : 0;
const shorts = videos.filter(isShort).slice(0, 6);
const longs = videos.filter((v) => !isShort(v));

const body = `
<section class="vh" style="--bg:url('${thumb(latest)}')">
  <div class="wrap vh-grid">
    <div class="vh-player"><button type="button" class="lite" data-yt="${esc(latest.id)}" data-short="0" style="background-image:url('${thumb(latest)}')" aria-label="Play video: ${esc(clean(latest.title))}"><span class="lite-play" aria-hidden="true"></span><span class="lite-label">Latest video</span></button></div>
    <div class="vh-info">
      <span class="kicker">YouTube · Love and Layovers</span>
      <h1>Travel films, vlogs &amp; Shorts</h1>
      <p class="vh-lead">Honest trips, day trips and our everyday life in Singapore, from an Indian couple. New videos every week.</p>
      <div class="vh-stats"><div><b data-count>${floorK(stats.youtube.views)}</b><span>views</span></div><div><b data-count>${videos.length}</b><span>videos</span></div><div><b data-count>${COUNT.shorts}</b><span>Shorts</span></div></div>
      <div class="vh-actions"><a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener">▶ Subscribe</a><a class="btn btn-glass" href="/videos/${latest.id}.html">Watch the latest →</a></div>
    </div>
  </div>
</section>

${series.length ? `<section class="sec" style="padding-bottom:0">
  <div class="wrap">
    <a class="vseries" href="/videos/life-in-singapore.html">
      <span class="vs-strip">${series.slice(0, 8).map((v) => `<img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360">`).join('')}</span>
      <span class="vs-body"><small>Series</small><b>Life in Singapore: our 30-day vlog</b><span class="vs-bar"><i style="width:${Math.round(maxDay / 30 * 100)}%"></i></span><em>${maxDay >= 30 ? 'Complete: all 30 days' : `${series.length} episodes so far`} · Watch from day 1 →</em></span>
    </a>
  </div>
</section>` : ''}

<section class="sec" style="padding-bottom:0">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Quick watches</span><h2>Latest Shorts</h2></div></div>
    <div class="shorts-row">${shorts.map((v) => `<a class="short-card" href="/videos/${v.id}.html"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"><span>${esc(clean(v.title).slice(0, 70))}</span></a>`).join('')}</div>
  </div>
</section>

<section class="sec" id="all">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Library</span><h2>All videos</h2></div></div>
    <div class="vfilters" data-vfilters>
      <div class="vf-chips" role="toolbar" aria-label="Filter videos">
        <button type="button" aria-pressed="true" data-t="all">All <span>${videos.length}</span></button>
        ${[['series', 'Life in Singapore'], ['singapore', 'Singapore'], ['trips', 'Trips'], ['food', 'Food'], ['festivals', 'Festivals'], ['shorts', 'Shorts']].filter(([t]) => COUNT[t]).map(([t, n]) => `<button type="button" aria-pressed="false" data-t="${t}">${n} <span>${COUNT[t]}</span></button>`).join('')}
      </div>
      <label class="vf-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Search videos" aria-label="Search videos" data-vq></label>
    </div>
    <div class="vlib" data-vlib><h3 class="vlib-h">Videos <span data-vcount>${longs.length}</span></h3><div class="vgrid2" data-vgrid>${longs.map(card).join('')}</div></div>
    <div class="vlib" data-vlib><h3 class="vlib-h">Shorts <span data-vcount>${COUNT.shorts}</span></h3><div class="vgrid2 shorts" data-vgrid>${videos.filter(isShort).map(card).join('')}</div></div>
    <p class="vf-empty" data-vempty hidden>No videos match. Try another word or filter.</p>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="brand-panel" style="grid-template-columns:1.2fr 1fr">
      <div><span class="kicker">Follow along</span><h2>New videos every week</h2><p>Subscribe on YouTube for vlogs and trip films, and follow on Instagram for daily Reels and Stories.</p>
        <div class="row-btns" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener">▶ YouTube</a><a class="btn btn-ig" href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">Instagram</a></div></div>
      <div class="stats" style="justify-content:flex-start"><div><b data-count>${floorK(stats.youtube.views)}</b><span>YouTube views</span></div><div><b data-count>45K+</b><span>Community</span></div></div>
    </div>
  </div>
</section>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
${head}<link rel="preconnect" href="https://i.ytimg.com">
<link rel="preload" as="image" href="${thumb(latest)}">
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/hub.css?v=19">
${chrome.HEAD_LINKS}
${head.includes(chrome.GA_ID) ? '' : chrome.GA}
</head>
<body>
<a class="skip-link" href="#main" style="position:absolute;left:-999px">Skip to content</a>
${chrome.header('videos')}
<main id="main">
${body}
</main>
${chrome.footer()}
${chrome.SCRIPT}
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'videos.html'), html);
console.log(`videos.html: ${videos.length} videos (${COUNT.shorts} Shorts), series ${series.length}`);
