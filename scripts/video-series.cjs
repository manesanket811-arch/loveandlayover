// Which series each long video belongs to, and in what order (data/video-series.json, issue #33).
// Shorts aren't in a series. Used by build-video-pages, build-videos-index and build-home.
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const read = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8'));
const videos = read(ROOT, 'videos-data.json');
const topics = read(REPO, 'data', 'video-topics.json').topics;
const DATA = read(REPO, 'data', 'video-series.json').series;

const isShort = (v) => v.duration === '< 1 min';
const byId = Object.fromEntries(videos.map((v) => [v.id, v]));
const placed = {};
DATA.forEach((s) => s.episodes.forEach(([id]) => { placed[id] = s; }));

const topicOf = (v) => (topics.find((t) => t.lead.includes(v.id)) || topics.find((t) => new RegExp(t.match, 'i').test(v.title)) || { id: 'us' }).id;
const seriesFor = (v) => placed[v.id] || DATA.find((s) => s.match && new RegExp(s.match, 'i').test(v.title)) || DATA.find((s) => s.topic === topicOf(v)) || DATA[DATA.length - 1];

const longs = videos.filter((v) => !isShort(v)).sort((a, b) => a.published.localeCompare(b.published));
// A hand-placed video that has left the channel is skipped; new ones follow, oldest first
const series = DATA.map((s) => ({
  ...s,
  url: `/videos/${s.slug}.html`,
  items: [
    ...s.episodes.filter(([id]) => byId[id]).map(([id, line]) => ({ v: byId[id], line })),
    ...longs.filter((v) => !placed[v.id] && seriesFor(v) === s).map((v) => ({ v, line: '' })),
  ],
})).filter((s) => s.items.length);

// { series, i } for a video: its place in the series, or null for a Short
const placeOf = (v) => { for (const s of series) { const i = s.items.findIndex((x) => x.v.id === v.id); if (i >= 0) return { series: s, i }; } return null; };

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

module.exports = { series, placeOf, clean, name };
