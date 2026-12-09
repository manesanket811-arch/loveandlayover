// Refresh data/channel-stats.json with public YouTube channel numbers for the media kit
// (subscribers, total views, video count, average views of recent long videos).
// Needs the YT_API_KEY repository secret (YouTube Data API v3). Without it, or if YouTube
// doesn't answer, the file is left as it is so the page keeps the last good numbers.
// Usage: YT_API_KEY=... node scripts/fetch-channel-stats.cjs
const fs = require('fs');
const path = require('path');
const https = require('https');

const CHANNEL_ID = 'UCUABrODa0CNF5zgkesAlYeA';
const OUT = path.join(__dirname, '..', 'data', 'channel-stats.json');
const VIDEOS = path.join(__dirname, '..', 'site', 'videos-data.json');
const KEY = process.env.YT_API_KEY;

function api(pathAndQuery) {
  const url = `https://www.googleapis.com/youtube/v3/${pathAndQuery}&key=${encodeURIComponent(KEY)}`;
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      res.setEncoding('utf8');
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => {
        if (res.statusCode !== 200) return reject(new Error(`YouTube API ${res.statusCode}: ${body.slice(0, 200)}`));
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function main() {
  if (!KEY) { console.log('No YT_API_KEY set; keeping existing channel-stats.json'); return; }
  const ch = await api(`channels?part=statistics&id=${CHANNEL_ID}`);
  const s = ch.items && ch.items[0] && ch.items[0].statistics;
  if (!s) throw new Error('Channel not found in API response');

  // Average views of the 10 most recent long videos (Shorts excluded), at least 7 days old
  // so a brand-new upload doesn't drag the average down.
  const weekAgo = Date.now() - 7 * 864e5;
  const recent = JSON.parse(fs.readFileSync(VIDEOS, 'utf8'))
    .filter((v) => v.duration !== '< 1 min' && Date.parse(v.published) < weekAgo)
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, 10);
  let recentAvgViews = null;
  if (recent.length) {
    const vs = await api(`videos?part=statistics&id=${recent.map((v) => v.id).join(',')}`);
    const views = (vs.items || []).map((i) => Number(i.statistics.viewCount || 0));
    if (views.length) recentAvgViews = Math.round(views.reduce((a, b) => a + b, 0) / views.length);
  }

  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Singapore date
  // Keep anything else in the file (e.g. "geo" added from YouTube Studio)
  const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const data = {
    ...existing,
    updated: today,
    youtube: {
      subscribers: s.hiddenSubscriberCount ? null : Number(s.subscriberCount),
      views: Number(s.viewCount),
      videos: Number(s.videoCount),
      recentAvgViews,
      recentCount: recent.length,
    },
  };
  fs.writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`Channel stats ${today}: ${JSON.stringify(data.youtube)}`);
}

main().catch((err) => {
  // A failed fetch must not wipe good numbers or fail the daily run
  console.log(`::warning::Channel stats not refreshed: ${err.message}`);
});
