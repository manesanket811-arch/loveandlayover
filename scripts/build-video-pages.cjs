// Generate the static video pages from videos-data.json:
//   videos/<id>.html              one indexable page per video
//   videos/life-in-singapore.html the 30-day "Life in Singapore" vlog series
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
const SERIES_SLUG = 'life-in-singapore';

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

// Day number in the 30-day series ("day 19/30", "Vlog 14/30", "9/30", "day24/30")
// The 30-day "Life in Singapore" series was retired (Dec 2026): episodes are ordinary videos.
function seriesDay() { return null; }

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
  // Series episodes are filmed in Singapore even when the title doesn't say so
  const text = `${v.title} ${v.fullDescription || v.description || ''} ${seriesDay(v) !== null ? 'singapore' : ''}`.toLowerCase();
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
function layout({ title, description, canonical, image, head = '', body }) {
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
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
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
const WA_SHARE = (v) => `https://wa.me/?text=${encodeURIComponent(`${cleanTitle(v.title)} ${SITE}${pageUrl(v)}`)}`;

function videoLd(v, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.title,
    description: (descriptionLines(v).join(' ') || v.title).slice(0, 500),
    thumbnailUrl: [thumb(v)],
    uploadDate: v.published,
    contentUrl: watchUrl(v),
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

const ldScript = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// ---------- per-video pages ----------
const series = videos.filter(v => seriesDay(v) !== null).sort((a, b) => seriesDay(a) - seriesDay(b));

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
  const metaDesc = fullDesc.length <= 155 ? fullDesc : fullDesc.slice(0, 154).replace(/\s+\S*$/, '').replace(/[\s,;:—-]+$/, '') + '…';
  const related = relatedGuides(v);
  const topic = topicGuides(v), reads = topic.length ? topic : related;
  const more = videos.filter(o => o.id !== v.id && isShort(o) === isShort(v)).slice(0, isShort(v) ? 6 : 8);
  const day = seriesDay(v);

  // Up next: the next episodes in the series, else videos about the same place, then the latest
  let upNext;
  if (day !== null) {
    const i = series.findIndex(o => o.id === v.id);
    upNext = [...series.slice(i + 1), ...series.slice(0, i)].slice(0, 6);
  } else {
    const terms = related.flatMap(g => g.terms);
    const same = videos.filter(o => o.id !== v.id && isShort(o) === isShort(v));
    const near = same.filter(o => terms.some(t => o.title.toLowerCase().includes(t)));
    upNext = [...new Set([...near, ...same])].slice(0, 6);
  }
  const prev = day !== null ? series.find(o => seriesDay(o) === day - 1) : null;
  const next = day !== null ? series.find(o => seriesDay(o) === day + 1) : null;
  const chs = chapters(v);
  const kicker = day !== null ? `Life in Singapore · Day ${day} of 30` : isShort(v) ? 'YouTube Short' : esc(v.type);

  const body = `
<section class="vh${isShort(v) ? ' is-short' : ''}" style="--bg:url('${thumb(v)}')">
  <div class="wrap vh-grid">
    <div class="vh-player">${lite(v)}</div>
    <div class="vh-info">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/videos.html">Videos</a>${day !== null ? ` › <a href="/videos/${SERIES_SLUG}.html">Life in Singapore</a>` : ''}</nav>
      <span class="kicker">${kicker}</span>
      <h1>${esc(title)}</h1>
      <div class="vh-chips"><span>${esc(fmtDate(v.published))}</span>${chs.length ? `<span>${chs.length} chapters</span>` : ''}${isShort(v) ? '<span>Under a minute</span>' : ''}</div>
      <div class="vh-actions">
        <a class="btn btn-yt" href="${watchUrl(v)}" target="_blank" rel="noopener">▶ Watch on YouTube</a>
        <a class="btn btn-glass" href="${SUBSCRIBE}" target="_blank" rel="noopener">Subscribe</a>
      </div>
      <div class="vh-share"><span>Share</span><a href="${WA_SHARE(v)}" target="_blank" rel="noopener" data-share="whatsapp">WhatsApp</a><button type="button" data-copy="${SITE}${pageUrl(v)}">Copy link</button></div>
${day !== null ? `      <div class="vh-series">
        <div class="vh-series-bar"><i style="width:${Math.round(day / 30 * 100)}%"></i></div>
        <div class="vh-series-nav">${prev ? `<a href="${pageUrl(prev)}">← Day ${day - 1}</a>` : '<span></span>'}<a href="/videos/${SERIES_SLUG}.html">All episodes</a>${next ? `<a href="${pageUrl(next)}">Day ${day + 1} →</a>` : '<span></span>'}</div>
      </div>` : ''}
    </div>
  </div>
</section>

<section class="sec vbody">
  <div class="wrap vgrid">
    <div class="vmain">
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
        <h2 class="vh2">${day !== null ? 'Next episodes' : 'Up next'}</h2>
        <div class="vrows">${upNext.map(o => rowCard(o, seriesDay(o) !== null && day !== null ? `Day ${seriesDay(o)}` : null)).join('')}</div>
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
    head: `<link rel="preload" as="image" href="${thumb(v)}" fetchpriority="high">\n` + ldScript(videoLd(v, `${SITE}${pageUrl(v)}`)),
    body,
  });
  fs.writeFileSync(path.join(OUT_DIR, `${v.id}.html`), html);
}

// ---------- series page ----------
{
  const latest = series[series.length - 1];
  const first = series[0];
  const body = `
<section class="vh${latest && isShort(latest) ? ' is-short' : ''}" style="--bg:url('${latest ? thumb(latest) : ''}')">
  <div class="wrap vh-grid">
    <div class="vh-player">${latest ? lite(latest) : ''}</div>
    <div class="vh-info">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/videos.html">Videos</a> › Life in Singapore</nav>
      <span class="kicker">${series.some(v => seriesDay(v) === 30) ? `Series complete · ${series.length} episodes` : `${series.length} episodes so far`}</span>
      <h1>Life in Singapore: our 30-day vlog series</h1>
      <p class="vh-lead">Our everyday life as an Indian couple living in Singapore: morning routines, small dates, rainy chai evenings, festivals and weekend plans.</p>
      <div class="vh-actions">
        ${first ? `<a class="btn btn-primary" href="${pageUrl(first)}">Start from day 1 →</a>` : ''}
        <a class="btn btn-glass" href="${SUBSCRIBE}" target="_blank" rel="noopener">Subscribe</a>
      </div>
    </div>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">All episodes</span><h2>Watch in order</h2></div></div>
    <div class="vgrid2 shorts-mix">${series.map(v => card(v, `Day ${seriesDay(v)}`)).join('')}</div>
  </div>
</section>
<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Visiting Singapore?</span><h2>Our Singapore guides</h2></div></div>
    <div class="vp-guides">${guides.filter(g => g.place === 'singapore').map(g => `<a href="${g.url}"><small>${g.isDestination ? 'Destination guide' : 'Guide'}</small><b>${esc(g.title)}</b><i aria-hidden="true">→</i></a>`).join('')}</div>
  </div>
</section>
`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Life in Singapore — 30-Day Vlog Series',
    itemListElement: series.map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}${pageUrl(v)}` })),
  };
  // Old series URL: forward to the videos page
  fs.writeFileSync(path.join(OUT_DIR, `${SERIES_SLUG}.html`), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/videos.html"><link rel="canonical" href="https://www.loveandlayover.in/videos.html"><title>Videos | Love and Layovers</title></head><body><a href="/videos.html">Watch our videos</a></body></html>');
}

// ---------- video sitemap ----------
const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
  <url>
${videos.map(v => `  <url>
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

console.log(`Built ${videos.length} video pages, series page (${series.length} episodes), and sitemap_videos.xml`);
