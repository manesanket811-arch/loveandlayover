// Shared YouTube embed for articles: a real (lazy-loaded) player plus VideoObject structured
// data, so Google can show the page in video results. Used by build-posts.cjs (generated
// posts, via {{video:ID}} in the body) and build-page-videos.cjs (hand-written pages, via
// <!-- video:ID --><!-- /video:ID --> markers). Videos must exist in site/videos-data.json.
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const VIDEOS = (() => { try { const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8')); return Array.isArray(d) ? d : d.videos || []; } catch { return []; } })();
const cleanTitle = (t) => t.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s*\|\s*$/, '').replace(/\s{2,}/g, ' ').trim() || t;

function getVideo(id, where) {
  const v = VIDEOS.find(x => x.id === id);
  if (!v) throw new Error(`${where}: video ${id} is not in videos-data.json`);
  return v;
}

const STYLE = '<style>.post-video{margin:28px 0}.pv-frame{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:var(--deep, #0a1628);box-shadow:0 12px 30px rgba(10,22,40,.18)}.pv-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.post-video figcaption{margin-top:8px;font-size:.88rem;color:var(--muted, #5b6472)}</style>';

// A real embedded player. loading="lazy" keeps the page fast: the iframe only loads near the viewport.
function player(v) {
  const t = cleanTitle(v.title);
  return `<figure class="post-video">
<div class="pv-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?rel=0" title="${esc(t)}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
<figcaption>▶ ${esc(t)} · <a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">Watch on YouTube</a> · <a href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a></figcaption>
</figure>`;
}

function videoObject(v, pageUrl) {
  const t = cleanTitle(v.title);
  return { '@context': 'https://schema.org', '@type': 'VideoObject', name: t, description: (v.description || t).slice(0, 500),
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`], uploadDate: v.published,
    contentUrl: `https://www.youtube.com/watch?v=${v.id}`, embedUrl: `https://www.youtube.com/embed/${v.id}`, url: pageUrl };
}

module.exports = { VIDEOS, getVideo, player, videoObject, STYLE };
