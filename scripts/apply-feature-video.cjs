// Put the latest (non-Short) video's thumbnail straight into videos.html at build time, so
// the big featured player shows its picture immediately instead of waiting for the page's
// JavaScript to download videos-data.json (the page's slowest-painting element on phones).
// The page script still fills in the title, upgrades the thumbnail and handles play.
// Updates the featurePlayer button and a preload between <!-- feature-video --> markers.
// No dependencies; part of build-all (after the video data is fetched).
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8'));
const videos = Array.isArray(data) ? data : data.videos || [];
const v = videos.find(x => x.duration !== '< 1 min') || videos[0];
const file = path.join(ROOT, 'videos.html');
let h = fs.readFileSync(file, 'utf8');
const before = h;
if (v) {
  const img = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  h = h.replace(/<button class="player( skeleton)?" id="featurePlayer"( style="[^"]*")? type="button"/,
    `<button class="player" id="featurePlayer" style="background-image: url('${img}')" type="button"`);
  h = h.replace(/\n?<!-- feature-video -->[\s\S]*?<!-- \/feature-video -->/, '');
  h = h.replace('</head>', `<!-- feature-video --><link rel="preconnect" href="https://i.ytimg.com">\n<link rel="preload" as="image" href="${img}"><!-- /feature-video -->\n</head>`);
}
if (h !== before) fs.writeFileSync(file, h);
console.log(v ? `videos.html feature thumbnail: ${v.id}${h !== before ? '' : ' (unchanged)'}` : 'no videos');
