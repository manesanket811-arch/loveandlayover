// Videos page (videos.html): a player with a "start here" list, a row for each topic, Shorts, and a
// searchable library. Built from videos-data.json so every video is in the HTML (fast, and readable
// by search engines). Topics and their order: data/video-topics.json. Styles: src/css/videos.css.
// Player list, row arrows, filters and search: src/js/videos.js. SEO head: data/videos-head.html.
// Usage: node scripts/build-videos-index.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const chrome = require('./site-chrome.cjs');

const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8')).slice().sort((a, b) => b.published.localeCompare(a.published));
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));
const topicData = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'video-topics.json'), 'utf8'));
const head = fs.readFileSync(path.join(REPO, 'data', 'videos-head.html'), 'utf8');

const SUBSCRIBE = 'https://www.youtube.com/@LoveAndLayover?sub_confirmation=1';
const ROW = 8;      // videos in a topic row before "See all"
const PAGE = 12;    // library cards shown before "Show more" (also in src/js/videos.js)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isShort = (v) => v.duration === '< 1 min';
const clean = (t) => t.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s*\|\s*$/, '').replace(/\s{2,}/g, ' ').trim() || t;
// Card titles: no hashtags, and nothing after the first "|" (YouTube titles carry extra search words).
// Emoji go too; one in the middle of a title separates two parts, so it becomes a colon.
const EMOJI_RUN = /\s*(?:[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u200d\ufe0f]\s*)+/gu;
const name = (v) => {
  const full = clean(v.title), s = full.split(/\s+\|\s+/)[0]
    .replace(EMOJI_RUN, (m, at, str) => (!at || at + m.length === str.length ? '' : /[?!:,.…]$/.test(str.slice(0, at)) ? ' ' : ': '))
    .replace(/^[\s.,:|-]+/, '').replace(/\s{2,}/g, ' ').trim();
  return s.length > 3 ? s : full;
};
const thumb = (v) => `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const floorK = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}K+` : String(n));
const byId = Object.fromEntries(videos.map((v) => [v.id, v]));

const longs = videos.filter((v) => !isShort(v));
const shorts = videos.filter(isShort);
const latest = longs[0];

// ---------- Topics ----------
const TOPICS = Object.fromEntries(topicData.topics.map((t) => [t.id, { ...t, re: new RegExp(t.match, 'i') }]));
const topicOf = (v) => (topicData.topics.find((t) => t.lead.includes(v.id)) || Object.values(TOPICS).find((t) => t.re.test(v.title)) || TOPICS.us).id;
const topicVideos = (id) => {
  const { lead } = TOPICS[id];
  const pos = (v) => (lead.includes(v.id) ? lead.indexOf(v.id) : lead.length);
  return longs.filter((v) => topicOf(v) === id).sort((a, b) => pos(a) - pos(b));   // the rest stay newest first
};

const row = (id) => {
  const t = TOPICS[id], list = topicVideos(id);
  if (!list.length) return '';
  return `<div class="vt" style="--c:${t.color}">
      <div class="vt-stub"><h3>${esc(t.label)}</h3><p>${esc(t.text)}</p>
        <ul>${t.links.map(([n, u]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ul>
        <div class="vt-nav" hidden><button type="button" data-dir="-1" aria-label="${esc(t.label)}: earlier videos" disabled>‹</button><button type="button" data-dir="1" aria-label="${esc(t.label)}: more videos">›</button></div>
      </div>
      <div class="vt-row">${list.slice(0, ROW).map((v) => `<a class="vt-card" href="/videos/${v.id}.html"><span class="vt-img"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"></span><b>${esc(name(v))}</b><small>${esc(fmtDate(v.published))}</small></a>`).join('')}${list.length > ROW ? `<a class="vt-card vt-all" href="#all" data-show="${id}"><b>See all ${list.length}</b></a>` : ''}</div>
    </div>`;
};

const start = topicData.start.map((id) => byId[id]).filter((v) => v && v.id !== latest.id);
const qItem = (v, label) => `<li><a class="vq" href="/videos/${v.id}.html" data-play="${v.id}"${label ? ' aria-current="true"' : ''}><img src="${thumb(v)}" alt="" width="480" height="360"${label ? '' : ' loading="lazy"'}><span>${label ? `<small>${label}</small>` : ''}<b>${esc(name(v))}</b></span></a></li>`;

const card = (v, i) => `<a class="vl-card${isShort(v) ? ' is-short' : ''}" href="/videos/${v.id}.html" data-topic="${isShort(v) ? 'shorts' : topicOf(v)}" data-q="${esc(clean(v.title).toLowerCase())}"${i >= PAGE ? ' hidden' : ''}><span class="vl-img"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"></span><span class="vl-body"><b>${esc(name(v))}</b><small>${esc(fmtDate(v.published))}</small></span></a>`;
const lib = (title, list, cls) => `<div class="vl" data-vlib><h3>${title} <span data-vcount>${list.length}</span></h3><div class="vl-grid${cls}" data-vgrid>${list.map(card).join('')}</div><button type="button" class="btn btn-ghost vl-more" data-vmore${list.length > PAGE ? '' : ' hidden'}>Show more</button></div>`;

const body = `
<section class="vh vs" style="--bg:url('${thumb(latest)}')">
  <div class="wrap">
    <div class="vs-top">
      <div><span class="kicker">Our YouTube channel</span><h1>Real life in Singapore, <em>on film</em></h1><p class="vh-lead">How we moved, what things cost, where we go, and who wins the arguments. An Indian couple, filming it as it happens.</p></div>
      <div class="vs-side"><p><b>${floorK(stats.youtube.views)}</b> views</p><p><b>${videos.length}</b> videos</p><a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener">▶ Subscribe</a></div>
    </div>
    <div class="vs-grid">
      <div class="vh-player"><button type="button" class="lite" data-yt="${esc(latest.id)}" data-short="0" style="background-image:url('${thumb(latest)}')" aria-label="Play video: ${esc(name(latest))}"><span class="lite-play" aria-hidden="true"></span></button>
        <p class="vs-now" aria-live="polite"><b data-now>${esc(name(latest))}</b><a href="/videos/${latest.id}.html" data-now-link>About this video →</a></p></div>
      <div class="vs-list"><h2>New here? Start with these</h2><ol>${qItem(latest, 'Latest video')}${start.map((v) => qItem(v)).join('')}</ol></div>
    </div>
  </div>
</section>

<section class="sec" id="topics">
  <div class="wrap">
    <div class="sec-h"><div><h2>What would you like to watch?</h2></div></div>
    ${topicData.order.map(row).join('\n    ')}
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><h2>Shorts</h2><p>Less than a minute each.</p></div><a class="more" href="#all" data-show="shorts">All ${shorts.length} Shorts →</a></div>
    <div class="shorts-row">${shorts.slice(0, 6).map((v) => `<a class="short-card" href="/videos/${v.id}.html"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"><span>${esc(name(v))}</span></a>`).join('')}</div>
  </div>
</section>

<section class="sec" id="all">
  <div class="wrap">
    <div class="sec-h"><div><h2>Find a video</h2></div></div>
    <div class="vfilters" data-vfind>
      <label class="vf-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Try job, Bintan or Diwali" aria-label="Search videos" data-vq></label>
      <div class="vf-chips" role="toolbar" aria-label="Filter videos">
        <button type="button" aria-pressed="true" data-t="all">All <span>${videos.length}</span></button>${topicData.order.map((id) => `<button type="button" aria-pressed="false" data-t="${id}">${esc(TOPICS[id].short)} <span>${topicVideos(id).length}</span></button>`).join('')}<button type="button" aria-pressed="false" data-t="shorts">Shorts <span>${shorts.length}</span></button>
      </div>
    </div>
    ${lib('Videos', longs, '')}
    ${lib('Shorts', shorts, ' shorts')}
    <p class="vf-empty" data-vempty hidden>No videos match. Try another word or topic.</p>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap vs-follow">
    <div><h2>A new video every week</h2><p>Subscribe on YouTube for the long ones. Daily bits are on Instagram.</p></div>
    <div class="row-btns"><a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener">▶ YouTube</a><a class="btn btn-ig" href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">Instagram</a></div>
  </div>
</section>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
${head}<link rel="preconnect" href="https://i.ytimg.com">
<link rel="preload" as="image" href="${thumb(latest)}">
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/hub.css?v=20">
<link rel="stylesheet" href="/css/videos.css?v=1">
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
<script src="/js/videos.js?v=1" defer></script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'videos.html'), html);
console.log(`videos.html: ${videos.length} videos (${shorts.length} Shorts); ${topicData.order.map((id) => `${id} ${topicVideos(id).length}`).join(', ')}`);
