// Generate the static video pages from videos-data.json:
//   videos/<id>.html              one indexable page per video
//   videos/<series>.html          one page per series, from data/video-series.json (issue #33)
//   videos/life-in-singapore.html forwards to videos.html (the 30-day series was retired)
//   sitemap_videos.xml            Google video sitemap pointing at those pages
// Run by .github/workflows/update-videos.yml after fetch-videos.cjs; safe to re-run.
const fs = require('fs');
const path = require('path');
const chrome = require('./site-chrome.cjs');
const { loadGuides, fmt, VISA } = require('./guide-data.cjs');
const { DATA: KLOOK, klookUrl } = require('./affiliates.cjs');

const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');  // ROOT = the published site folder
const SITE = 'https://www.loveandlayover.in';
const CHANNEL = 'https://www.youtube.com/@LoveAndLayover';
const SUBSCRIBE = `${CHANNEL}?sub_confirmation=1`;
const OUT_DIR = path.join(ROOT, 'videos');
const { series: SERIES, placeOf, name: shortTitle } = require('./video-series.cjs');

const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8'));

// ---------- helpers ----------
const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const isShort = (v) => v.duration === '< 1 min';
const pageUrl = (v) => `/videos/${v.id}.html`;
const thumb = (v) => `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
const watchUrl = (v) => isShort(v) ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Hashtags stripped, for headings and meta tags
const cleanTitle = (t) => t.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s*\|\s*$/, '').replace(/\s{2,}/g, ' ').trim() || t;

// <title> within ~60 chars: keep the brand suffix when it fits, else trim the title at a word
function pageTitle(t) {
  const full = `${t} | Love and Layovers`;
  if (full.length <= 60) return full;
  if (t.length <= 60) return t;
  return t.slice(0, 58).replace(/\s+\S*$/, '').replace(/[\s|,:;—-]+$/, '') + '…';
}

// Chapters from description timestamps ("00:00 – Intro", "1:02:03 Finale"). Like YouTube,
// only counted when they start at 0:00 and there are at least three.
const STAMP = /^\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.+)$/;
const toSeconds = (t) => t.split(':').reduce((acc, n) => acc * 60 + parseInt(n, 10), 0);
function chapters(v) {
  if (isShort(v)) return [];
  const list = (v.fullDescription || '').split(/\n/).map(l => l.trim().match(STAMP)).filter(Boolean)
    .map(m => ({ stamp: m[1], start: toSeconds(m[1]), label: m[2].trim() }));
  if (list.length < 3 || list[0].start !== 0) return [];
  return list.filter((c, i) => i === 0 || c.start > list[i - 1].start);
}

// Description lines minus comma-separated tag dumps ("reach, feed, foryoupage, ...") and,
// when the video has chapters, minus the timestamp lines (shown as a chapter list instead)
function descriptionLines(v) {
  // Our channel handle changed; older descriptions still mention the old one
  const text = (v.fullDescription || v.description || '').replace(/@nikita_sanket_mane/gi, '@LoveAndLayover').replace(/instagram\.com\/nikitalagaskar\b/gi, 'instagram.com/nikita.lagaskar');
  const hasChapters = chapters(v).length > 0;
  return text.split(/\n+/).map(l => l.trim()).filter(l => l && (l.match(/,/g) || []).length < 6)
    .filter(l => !hasChapters || (!STAMP.test(l) && !/^timestamps?:?$/i.test(l)));
}

// ---------- guide catalog (for "related guides" links) ----------
const STOP = new Set(['guide', 'itinerary', 'food', 'budget', 'travel', 'day', 'tips', 'first', 'timer', 'layover', 'index']);
const ALIASES = {
  singapore: ['singapore', 'marina bay', 'sentosa', 'changi', 'hawker'],
  malaysia: ['malaysia', 'genting', 'kuala lumpur', 'penang', 'langkawi', 'malacca', 'batu caves'],
  'south korea': ['korea', 'seoul'],
  'southeast asia': ['southeast asia', 'singapore', 'malaysia', 'genting', 'thailand', 'vietnam', 'bali'],
  india: ['india', 'marathi', 'ganpati', 'mumbai', 'pune'],
  japan: ['japan', 'tokyo', 'kyoto'],
};

function readTitle(file) {
  const m = fs.readFileSync(file, 'utf8').match(/<title>([^<]+)<\/title>/);
  return m ? m[1].split(/\s[-—|]\s/)[0].replace(/&amp;/g, '&').trim() : path.basename(file, '.html');
}

const guides = [];
for (const dir of ['destinations', 'blog']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.html') && f !== 'index.html')) {
    const slug = f.replace('.html', '');
    const place = slug.split('-').filter(w => !STOP.has(w) && !/^\d+$/.test(w)).join(' ');
    guides.push({
      url: `/${dir}/${f}`,
      place,
      title: readTitle(path.join(ROOT, dir, f)),
      terms: ALIASES[place] || [place],
      isDestination: dir === 'destinations',
    });
  }
}

// Videos about jobs and work passes link to our career guides first (and get no
// "Plan this trip" box, which is for travel videos)
const JOB_GUIDES = ['/blog/how-to-get-a-job-in-singapore.html', '/blog/living-in-singapore-as-an-indian.html'];
const isJobVideo = (v) => /\b(jobs?|employment pass|work (visa|pass)|career|call cent(er|re)|tech job|ep rule|s pass)\b/i.test(v.title);

// Guides chosen by topic (data/video-guides.json); the general match below is only for the rest
const TOPICS = require('../data/video-guides.json');
const SITE_PAGES = {};
const sitePage = (url) => SITE_PAGES[url] ||= guides.find(g => g.url === url) || { url, title: readTitle(path.join(ROOT, url)), terms: [], isDestination: false, isTool: !url.startsWith('/blog/') };
function topicGuides(v, limit = 4) {
  const urls = [...(TOPICS.ids[v.id] || []), ...TOPICS.rules.filter(r => new RegExp(r.match, 'i').test(v.title)).flatMap(r => r.links)];
  return [...new Set(urls)].slice(0, limit).map(sitePage);
}

function relatedGuides(v, limit = 4) {
  if (isJobVideo(v)) {
    const first = JOB_GUIDES.map(u => guides.find(g => g.url === u)).filter(Boolean);
    return first.length ? first.slice(0, limit) : [];
  }
  const text = `${v.title} ${v.fullDescription || v.description || ''}`.toLowerCase();
  return guides
    // Whole words only, so "Indian couple" doesn't count as a mention of India
    .map(g => ({ g, score: g.terms.filter(t => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)).length + (g.isDestination ? 0.5 : 0) }))
    .filter(x => x.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.g);
}

// "Plan this trip" card: the destination this video is about, with its budget, best
// time, visa label and (where we have them) one or two Klook picks
const DEST = Object.fromEntries(loadGuides().map(d => [d.slug, d]));
function planBox(related, v) {
  // The place named in the title, then Singapore, then anything the description mentions
  const dests = related.filter(x => x.isDestination), title = v.title.toLowerCase();
  const g = dests.find(x => x.place !== 'india' && x.terms.some(t => title.includes(t))) || dests.find(x => x.place === 'singapore') || dests[0];
  const d = g && DEST[g.url.replace(/^\/destinations\/|\.html$/g, '')];
  if (!d) return '';
  const budget = d.inr ? `${fmt(d.inr.lo)}–${fmt(d.inr.hi).slice(1)}/day` : d.budget;
  const picks = KLOOK.aid ? (KLOOK.guides[d.slug] || []).slice(0, 2).map(k => [k, KLOOK.products[k]]).filter(([, p]) => p) : [];
  return `<section class="vp-plan" aria-label="Plan this trip">
  <a class="vp-plan-img" href="/destinations/${d.slug}.html" tabindex="-1" aria-hidden="true"><img src="${d.thumb}" alt="" loading="lazy" width="640" height="400"></a>
  <div class="vp-plan-body">
    <p class="vp-plan-kicker">Plan this trip</p>
    <h2>${esc(d.name)}: free guide &amp; itinerary</h2>
    <ul class="vp-plan-facts"><li><b>Budget</b> ${esc(budget)}</li><li><b>Best time</b> ${esc(d.best.replace(/\s*\(.*\)/, ''))}</li><li><b>Visa</b> ${esc(VISA[d.visaType].label)}</li></ul>
    <div class="vp-plan-cta">
      <a class="btn btn-primary" href="/destinations/${d.slug}.html#itineraries" data-plan="guide">See the ${d.plans ? d.plans.join(', ').replace(/, (\d+)$/, ' & $1') : d.days}-day plan →</a>
${picks.map(([k, p]) => `      <a class="btn btn-secondary" href="${esc(klookUrl(p.url))}" target="_blank" rel="sponsored noopener" data-klook="${esc(k)}">${esc(p.name)}</a>`).join('\n')}
    </div>
${picks.length ? '    <p class="vp-plan-note"><a class="partner-tag" href="/about.html#affiliate-disclosure" style="font-size:.72rem;font-weight:600;letter-spacing:.04em;color:var(--muted, #6b7280);text-decoration:none">Partner links</a></p>' : ''}
  </div>
</section>`;
}

// ---------- shared layout (v2 design system: css/hub.css + css/chrome.css) ----------
// hidden = keep the page for visitors but ask Google not to list it
function layout({ title, description, canonical, image, head = '', body, hidden = false }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${canonical}">
<meta property="og:type" content="video.other">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${image}">
<meta property="og:url" content="${SITE}${canonical}">
<meta property="og:site_name" content="Love and Layovers">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="${hidden ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://i.ytimg.com">
${chrome.FONTS}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/hub.css?v=20">
${chrome.HEAD_LINKS}
${chrome.GA}
${head}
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
}

// Video card (grid) and compact row ("Up next")
function card(v, label) {
  return `<a class="vcard2${isShort(v) ? ' is-short' : ''}" href="${pageUrl(v)}"><span class="vc-thumb"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"><i aria-hidden="true">▶</i></span><span class="vc-body"><b>${esc(cleanTitle(v.title))}</b><small>${label || (isShort(v) ? 'Short' : 'Video')} · ${esc(fmtDate(v.published))}</small></span></a>`;
}
function rowCard(v, label) {
  return `<a class="vrow" href="${pageUrl(v)}"><span class="vr-thumb${isShort(v) ? ' is-short' : ''}"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"></span><span><b>${esc(cleanTitle(v.title))}</b><small>${label || esc(fmtDate(v.published))}</small></span></a>`;
}
// Click-to-play player: a poster with a play button; the YouTube iframe loads only when pressed
function lite(v, { cls = '' } = {}) {
  return `<button type="button" class="lite${isShort(v) ? ' is-short' : ''}${cls ? ' ' + cls : ''}" data-yt="${esc(v.id)}" data-short="${isShort(v) ? 1 : 0}" style="background-image:url('${thumb(v)}')" aria-label="Play video: ${esc(cleanTitle(v.title))}"><span class="lite-play" aria-hidden="true"></span><span class="lite-label">${isShort(v) ? 'Play Short' : 'Play video'}</span></button>`;
}
// The real player, in the page from the start. Google only indexes a video it can see without a click
// ("Cannot determine video position and size" in Search Console), so each long video's own page uses this.
function realPlayer(v) {
  return `<div class="lite on" data-yt="${esc(v.id)}" data-short="0" style="background-image:url('${thumb(v)}')"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?rel=0&amp;playsinline=1&amp;enablejsapi=1" title="${esc(cleanTitle(v.title))}" width="1280" height="720" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;
}
const WA_SHARE = (v) => `https://wa.me/?text=${encodeURIComponent(`${cleanTitle(v.title)} ${SITE}${pageUrl(v)}`)}`;

function videoLd(v, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.title,
    description: (descriptionLines(v).join(' ') || v.title).slice(0, 500),
    thumbnailUrl: [thumb(v)],
    uploadDate: v.published,
    // no contentUrl: that must be the video file itself, and YouTube doesn't give one
    embedUrl: `https://www.youtube.com/embed/${v.id}`,
    url,
    // Google needs an endOffset on every Clip. We don't know the video's exact length,
    // so the last chapter (usually the outro) stays on the page but not in the Clip list.
    ...(chapters(v).length ? { hasPart: chapters(v).slice(0, -1).map((c, i, all) => ({
      '@type': 'Clip',
      name: c.label,
      startOffset: c.start,
      endOffset: chapters(v)[i + 1].start,
      url: `https://www.youtube.com/watch?v=${v.id}&t=${c.start}s`,
    })) } : {}),
    publisher: { '@type': 'Organization', name: 'Love and Layovers', logo: { '@type': 'ImageObject', url: `${SITE}/public/images/brand/logo-512.png` } },
  };
}

const crumbsLd = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Videos', '/videos.html'], ...list].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${u}` })) });

const ldScript = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// ---------- per-video pages ----------
fs.mkdirSync(OUT_DIR, { recursive: true });

// Drop pages for videos that left the data (deleted or made private on YouTube)
{
  const keep = new Set(videos.map(v => `${v.id}.html`));
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (/^[A-Za-z0-9_-]{11}\.html$/.test(f) && !keep.has(f)) fs.unlinkSync(path.join(OUT_DIR, f));
  }
}

for (const v of videos) {
  const title = cleanTitle(v.title);
  const lines = descriptionLines(v);
  // Up to ~155 characters, cut at a word boundary
  const fullDesc = lines.join(' ') || `Watch "${title}" by Love and Layovers.`;
  const cutDesc = fullDesc.length <= 155 ? fullDesc : fullDesc.slice(0, 154).replace(/\s+\S*$/, '').replace(/[\s,;:—-]+$/, '') + '…';
  const metaDesc = cutDesc.length < 70 ? `${cutDesc.replace(/[\s.!?…]*$/, '')}. A video by Sanket and Nikita, an Indian couple in Singapore, with matching guides.`.slice(0, 155) : cutDesc;
  const related = relatedGuides(v);
  const topic = topicGuides(v), reads = topic.length ? topic : related;
  const more = videos.filter(o => o.id !== v.id && isShort(o) === isShort(v)).slice(0, isShort(v) ? 6 : 8);

  // Up next: the rest of its series (then back to the start); a Short gets others about the same place
  const at = placeOf(v), eps = at ? at.series.items : [];
  let upNext;
  if (at) {
    upNext = [...eps.slice(at.i + 1), ...eps.slice(0, at.i)].slice(0, 6).map(x => x.v);
  } else {
    const terms = related.flatMap(g => g.terms);
    const same = videos.filter(o => o.id !== v.id && isShort(o) === isShort(v));
    const near = same.filter(o => terms.some(t => o.title.toLowerCase().includes(t)));
    upNext = [...new Set([...near, ...same])].slice(0, 6);
  }
  const prev = at && at.i > 0 ? eps[at.i - 1].v : null;
  const next = at && at.i < eps.length - 1 ? eps[at.i + 1] : null;
  // After the last video of a series: the first one of the next series
  const after = at && !next ? SERIES[(SERIES.indexOf(at.series) + 1) % SERIES.length] : null;
  const chs = chapters(v);
  const kicker = at ? `${esc(at.series.name)} · ${at.i + 1} of ${eps.length}` : 'YouTube Short';

  const body = `
<section class="vh${isShort(v) ? ' is-short' : ''}" style="--bg:url('${thumb(v)}')">
  <div class="wrap vh-grid">
    <div class="vh-player">${isShort(v) ? lite(v) : realPlayer(v)}</div>
    <div class="vh-info">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/videos.html">Videos</a>${at ? ` › <a href="${at.series.url}">${esc(at.series.name)}</a>` : ''}</nav>
      <span class="kicker">${kicker}</span>
      <h1>${esc(title)}</h1>
      <div class="vh-chips"><span>${esc(fmtDate(v.published))}</span>${chs.length ? `<span>${chs.length} chapters</span>` : ''}${isShort(v) ? '<span>Under a minute</span>' : ''}</div>
      <div class="vh-actions">
        <a class="btn btn-yt" href="${watchUrl(v)}" target="_blank" rel="noopener">▶ Watch on YouTube</a>
        <a class="btn btn-glass" href="${SUBSCRIBE}" target="_blank" rel="noopener">Subscribe</a>
      </div>
      <div class="vh-share"><span>Share</span><a href="${WA_SHARE(v)}" target="_blank" rel="noopener" data-share="whatsapp">WhatsApp</a><button type="button" data-copy="${SITE}${pageUrl(v)}">Copy link</button></div>
${at ? `      <div class="vh-series">
        <div class="vh-series-bar"><i style="width:${Math.round((at.i + 1) / eps.length * 100)}%"></i></div>
        <div class="vh-series-nav">${prev ? `<a href="${pageUrl(prev)}" rel="prev">← Previous</a>` : '<span></span>'}<a href="${at.series.url}">All ${eps.length} videos</a>${next ? `<a href="${pageUrl(next.v)}" rel="next">Next →</a>` : `<a href="${after.url}">Next series →</a>`}</div>
      </div>` : ''}
    </div>
  </div>
</section>

<section class="sec vbody">
  <div class="wrap vgrid">
    <div class="vmain">
${next ? `      <a class="vnext" href="${pageUrl(next.v)}" data-next><img src="${thumb(next.v)}" alt="" loading="lazy" width="480" height="360"><span><small>Watch next in ${esc(at.series.name)}</small><b>${esc(shortTitle(next.v))}</b>${next.line ? `<em>${esc(next.line)}</em>` : ''}</span><i aria-hidden="true">→</i></a>` : after ? `      <a class="vnext" href="${after.url}" data-next><img src="${thumb(after.items[0].v)}" alt="" loading="lazy" width="480" height="360"><span><small>That was the last one. Next series</small><b>${esc(after.name)}</b><em>${esc(after.text)}</em></span><i aria-hidden="true">→</i></a>` : ''}
${chs.length ? `      <h2 class="vh2">Chapters</h2>
      <ol class="vp-chapters" data-chapters>${chs.map(c => `<li><a href="https://www.youtube.com/watch?v=${v.id}&amp;t=${c.start}s" data-t="${c.start}" target="_blank" rel="noopener"><span class="vp-stamp">${esc(c.stamp)}</span><span>${esc(c.label)}</span></a></li>`).join('')}</ol>` : ''}
${lines.length ? `      <h2 class="vh2">About this video</h2>
      <div class="vp-desc">${lines.map(l => `<p>${esc(l)}</p>`).join('\n')}</div>` : ''}
${isJobVideo(v) ? '' : planBox(related, v)}
      <h2 class="vh2">${isJobVideo(v) || topic.length ? 'Read next' : 'Plan your own trip'}</h2>
      <div class="vp-guides">${(reads.length ? reads.map(g => [g.title, g.url, g.isDestination ? 'Destination guide' : g.isTool ? 'Free tool' : 'Guide']) : [['Browse all destination guides', '/destinations/', 'Destinations'], ['Take the trip finder quiz', '/trip-finder.html', 'Free tool'], ['Read the blog', '/blog.html', 'Guides']]).map(([t, u, k]) => `<a href="${u}"><small>${k}</small><b>${esc(t)}</b><i aria-hidden="true">→</i></a>`).join('')}</div>
    </div>
    <aside class="vside">
      <div class="vside-in">
        <h2 class="vh2">${at ? 'More in this series' : 'Up next'}</h2>
        <div class="vrows">${upNext.map(o => rowCard(o, at ? `Video ${eps.findIndex(x => x.v.id === o.id) + 1} of ${eps.length}` : null)).join('')}</div>
        <a class="vside-sub" href="${SUBSCRIBE}" target="_blank" rel="noopener"><b>New videos every week</b><span>Subscribe to Love and Layovers on YouTube →</span></a>
      </div>
    </aside>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Keep watching</span><h2>More ${isShort(v) ? 'Shorts' : 'videos'}</h2></div><a class="more" href="/videos.html">All videos →</a></div>
    <div class="vgrid2${isShort(v) ? ' shorts' : ''}">${more.map(o => card(o)).join('')}</div>
  </div>
</section>
`;

  const html = layout({
    title: pageTitle(title),
    description: metaDesc,
    canonical: pageUrl(v),
    image: thumb(v),
    hidden: isShort(v),  // one Short and little text: 2 of 320 clicks came from these pages (issue #153)
    head: `<link rel="preload" as="image" href="${thumb(v)}" fetchpriority="high">\n` + ldScript(videoLd(v, `${SITE}${pageUrl(v)}`)) + ldScript(crumbsLd([...(at ? [[at.series.name, at.series.url]] : []), [title, pageUrl(v)]])),
    body,
  });
  fs.writeFileSync(path.join(OUT_DIR, `${v.id}.html`), html);
}

// ---------- series pages ----------
for (const f of fs.readdirSync(OUT_DIR)) {   // a series that was renamed or removed
  if (!/^[A-Za-z0-9_-]{11}\.html$/.test(f) && f.endsWith('.html') && f !== 'life-in-singapore.html' && !SERIES.some(s => s.url.endsWith(`/${f}`))) fs.unlinkSync(path.join(OUT_DIR, f));
}
for (const s of SERIES) {
  const first = s.items[0].v, n = s.items.length;
  const body = `
<section class="vh vs vser" style="--bg:url('${thumb(first)}');--c:${s.color}">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/videos.html">Videos</a> › ${esc(s.name)}</nav>
    <div class="vs-top">
      <div><span class="kicker">Video series · ${n} videos</span><h1>${s.h1}</h1><p class="vh-lead">${esc(s.lead)}</p></div>
      <div class="vs-side"><a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener">▶ Subscribe</a></div>
    </div>
    <div class="vs-grid">
      <div class="vh-player">${lite(first)}
        <p class="vs-now" aria-live="polite"><b data-now>${esc(shortTitle(first))}</b><a href="${pageUrl(first)}" data-now-link>About this video →</a></p></div>
      <div class="vs-list"><h2>Watch in order</h2><ol>${s.items.map(({ v }, i) => `<li><a class="vq" href="${pageUrl(v)}" data-play="${v.id}"${i ? '' : ' aria-current="true"'}><img src="${thumb(v)}" alt="" width="480" height="360"${i > 4 ? ' loading="lazy"' : ''}><span><small>${i + 1}</small><b>${esc(shortTitle(v))}</b></span></a></li>`).join('')}</ol></div>
    </div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><h2>What each video is about</h2><p>Our videos are mostly in Marathi.</p></div></div>
${s.note ? `    <div class="callout" style="margin-bottom:24px"><div><b>Good to know</b><p>${esc(s.note)}</p></div><a class="btn btn-primary" href="${s.guides[0][1]}">${esc(s.guides[0][0])} →</a></div>` : ''}
    <ol class="veps">${s.items.map(({ v, line }, i) => `<li><a href="${pageUrl(v)}"><span class="ve-n">${i + 1}</span><span class="ve-img"><img src="${thumb(v)}" alt="" loading="lazy" width="480" height="360"></span><span class="ve-t"><b>${esc(shortTitle(v))}</b>${line ? `<em>${esc(line)}</em>` : ''}<small>${esc(fmtDate(v.published))}</small></span></a></li>`).join('')}</ol>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><h2>Read the details</h2></div></div>
    <div class="vp-guides">${s.guides.map(([t, u]) => `<a href="${u}"><small>${u.startsWith('/blog/') ? 'Guide' : u === '/about.html' ? 'About us' : 'Free tool'}</small><b>${esc(t)}</b><i aria-hidden="true">→</i></a>`).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><h2>Our other series</h2></div><a class="more" href="/videos.html">All videos →</a></div>
    <div class="vgrid2">${SERIES.filter(o => o !== s).map(o => `<a class="vcard2" href="${o.url}"><span class="vc-thumb"><img src="${thumb(o.items[0].v)}" alt="" loading="lazy" width="480" height="360"><i aria-hidden="true">▶</i></span><span class="vc-body"><b>${esc(o.name)}</b><small>${o.items.length} videos</small></span></a>`).join('')}</div>
  </div>
</section>
`;
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: s.title, description: s.description, url: `${SITE}${s.url}`,
    mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListElement: s.items.map(({ v }, i) => ({ '@type': 'ListItem', position: i + 1, name: shortTitle(v), url: `${SITE}${pageUrl(v)}` })) } };
  fs.writeFileSync(path.join(ROOT, s.url), layout({
    title: s.title, description: s.description, canonical: s.url, image: thumb(first),
    head: `<link rel="preload" as="image" href="${thumb(first)}" fetchpriority="high">\n<link rel="stylesheet" href="/css/videos.css?v=1">\n` + ldScript(ld) + ldScript(crumbsLd([[s.name, s.url]])),
    body,
  }).replace('</body>', '<script src="/js/videos.js?v=1" defer></script>\n</body>'));
}
// Old 30-day series URL: forward to the videos page
fs.writeFileSync(path.join(OUT_DIR, 'life-in-singapore.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/videos.html"><link rel="canonical" href="https://www.loveandlayover.in/videos.html"><title>Videos | Love and Layovers</title></head><body><a href="/videos.html">Watch our videos</a></body></html>');

// ---------- video sitemap (longer videos only, Shorts pages are noindex) ----------
const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${videos.filter(v => !isShort(v)).map(v => `  <url>
    <loc>${SITE}${pageUrl(v)}</loc>
    <video:video>
      <video:thumbnail_loc>${thumb(v)}</video:thumbnail_loc>
      <video:title>${xmlEsc(v.title)}</video:title>
      <video:description>${xmlEsc((descriptionLines(v).join(' ') || v.title).slice(0, 2000))}</video:description>
      <video:player_loc>https://www.youtube.com/embed/${v.id}</video:player_loc>
      <video:publication_date>${v.published}</video:publication_date>
    </video:video>
  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap_videos.xml'), sitemap);

console.log(`Built ${videos.length} video pages, ${SERIES.length} series pages (${SERIES.map(s => s.items.length).join(' + ')} videos), and sitemap_videos.xml`);
