// Shared YouTube embed for articles: a tap-to-play player plus VideoObject structured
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

const STYLE = '<style>.post-video{margin:28px 0}.pv-frame{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:var(--deep, #0a1628);box-shadow:0 12px 30px rgba(10,22,40,.18)}.pv-frame iframe,.pv-play,.pv-play img{position:absolute;inset:0;width:100%;height:100%;border:0}.pv-play{display:block}.pv-play img{object-fit:cover}.pv-play::before{content:"";position:absolute;inset:0;z-index:1;background:rgba(0,0,0,.18);transition:background .2s ease}.pv-play:hover::before{background:rgba(0,0,0,.05)}.pv-play::after{content:"";position:absolute;z-index:2;left:50%;top:50%;width:72px;height:72px;transform:translate(-50%,-50%);border-radius:50%;background:#fff url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Cpath d=\'M8.5 5.5v13l10-6.5z\' fill=\'%23b5561a\'/%3E%3C/svg%3E") center/40px no-repeat;box-shadow:0 10px 30px rgba(0,0,0,.35)}.pv-play:focus-visible{outline:3px solid var(--gold, #f0a559);outline-offset:-3px}.post-video figcaption{margin-top:8px;font-size:.88rem;color:var(--muted, #5b6472)}</style>';

// A picture of the video; src/js/site.js puts the real player in when it's tapped. YouTube's player is
// about 1 MB, too much to load for every reader on a phone. Without JavaScript the link opens YouTube.
function player(v) {
  const t = cleanTitle(v.title), id = esc(v.id), img = (n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`;
  return `<figure class="post-video">
<div class="pv-frame"><a class="pv-play" href="https://www.youtube.com/watch?v=${id}" data-video="${id}" target="_blank" rel="noopener" aria-label="Play video: ${esc(t)}"><picture><source media="(min-width: 761px)" srcset="${img('sddefault')}"><img src="${img('hqdefault')}" alt="" width="480" height="360" loading="lazy" decoding="async"></picture></a></div>
<figcaption>▶ ${esc(t)} · <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Watch on YouTube</a> · <a href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a></figcaption>
</figure>`;
}

function videoObject(v, pageUrl) {
  const t = cleanTitle(v.title);
  return { '@context': 'https://schema.org', '@type': 'VideoObject', name: t, description: (v.description || t).slice(0, 500),
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`], uploadDate: v.published,
    contentUrl: `https://www.youtube.com/watch?v=${v.id}`, embedUrl: `https://www.youtube.com/embed/${v.id}`, url: pageUrl };
}

module.exports = { VIDEOS, getVideo, player, videoObject, STYLE };
