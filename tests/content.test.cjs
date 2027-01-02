// Content checks: the JSON files the site is built from (daily briefings, posts, guides).
// Catches a bad automatic briefing or a typo in a post before it reaches the live site.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json'))
  .map((f) => [f, JSON.parse(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'))]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TOPICS = ['Visas & passes', 'Transport', 'Events', 'Jobs & money', 'Travel', 'Rules', 'Singapore'];
const exists = (p) => fs.existsSync(path.join(ROOT, 'site', p));
const heroes = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/images/destinations/credits.json'), 'utf8'));

test('daily briefings', async (t) => {
  for (const [f, d] of read('data/news-daily')) {
    await t.test(f, () => {
      assert.equal(d.date + '.json', f, 'date matches the file name');
      assert.ok(Array.isArray(d.items) && d.items.length >= 1 && d.items.length <= 12, '1 to 12 items');
      for (const it of d.items) {
        const where = `"${(it.headline || '').slice(0, 50)}"`;
        assert.ok(TOPICS.includes(it.topic), `${where}: topic "${it.topic}" is one of the allowed topics`);
        assert.ok(it.headline && it.headline.length <= 100, `${where}: headline present, at most 100 characters`);
        assert.ok(it.summary && it.summary.length >= 40, `${where}: summary present`);
        assert.ok(!/—/.test(it.headline + it.summary), `${where}: no em dashes`);
        assert.match(it.url || '', /^https:\/\//, `${where}: links to the original article`);
        assert.ok(it.source, `${where}: names the source`);
        if (it.related) assert.ok(exists(it.related), `${where}: related page ${it.related} exists`);
      }
    });
  }
});

test('blog posts', async (t) => {
  for (const [f, p] of read('data/posts')) {
    await t.test(f, () => {
      for (const k of ['slug', 'title', 'description', 'h1', 'hero', 'published', 'body', 'related', 'faq']) assert.ok(p[k] !== undefined && p[k] !== '', `has ${k}`);
      assert.equal(p.slug + '.json', f, 'slug matches the file name');
      assert.ok(p.title.length <= 60, `title at most 60 characters (is ${p.title.length})`);
      assert.ok(p.description.length <= 160, `description at most 160 characters (is ${p.description.length})`);
      assert.ok(!/—/.test(p.title + p.description), 'no em dashes in title or description');
      assert.match(p.published, DATE, 'published is YYYY-MM-DD');
      if (p.modified) { assert.match(p.modified, DATE, 'modified is YYYY-MM-DD'); assert.ok(p.modified >= p.published, 'modified is not before published'); }
      assert.ok(heroes[p.hero], `hero image "${p.hero}" exists`);
      for (const s of p.related) assert.ok(fs.existsSync(path.join(ROOT, 'data/posts', s + '.json')) || exists(`/blog/${s}.html`), `related post ${s} exists`);
      for (const href of (p.body.match(/href="\/[^"#?]*"/g) || [])) {
        const u = href.slice(6, -1);
        assert.ok(exists(u.endsWith('/') ? u + 'index.html' : u), `internal link ${u} exists`);
      }
      if (p.news) assert.ok(TOPICS.includes(p.newsTopic), 'news post has an allowed newsTopic');
    });
  }
});

test('destination guides', async (t) => {
  const slugs = new Set(read('data/guides').map(([f]) => f.replace('.json', '')));
  for (const [f, g] of read('data/guides')) {
    await t.test(f, () => {
      assert.equal(g.slug + '.json', f, 'slug matches the file name');
      assert.ok(g.title.length <= 60, `title at most 60 characters (is ${g.title.length})`);
      assert.ok(g.description.length <= 160, `description at most 160 characters (is ${g.description.length})`);
      assert.match(g.dateModified, DATE, 'dateModified is YYYY-MM-DD');
      assert.ok(['free', 'arrival', 'evisa', 'visa'].includes(g.badges.visaType), `visaType "${g.badges.visaType}" is valid`);
      assert.ok(g.badges.visa, 'has a visa badge');
      for (const s of g.related) assert.ok(slugs.has(s), `related guide ${s} exists`);
      assert.ok(/visa/i.test(JSON.stringify(g.sections)), 'the guide covers visas somewhere');
    });
  }
});

test('videos page: every long video is in one topic, and the hand-picked ids exist', () => {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
  const videos = read('site/videos-data.json'), topics = read('data/video-topics.json');
  const ids = new Set(videos.map((v) => v.id));
  const leads = topics.topics.flatMap((t) => t.lead);
  for (const id of [...topics.start, ...leads]) assert.ok(ids.has(id), `video ${id} is on the channel`);
  assert.equal(new Set(leads).size, leads.length, 'no video leads two topics');
  assert.deepEqual([...topics.order].sort(), topics.topics.map((t) => t.id).sort());
  const html = fs.readFileSync(path.join(__dirname, '..', 'site/videos.html'), 'utf8');
  for (const v of videos) assert.equal(html.split(`href="/videos/${v.id}.html" data-topic=`).length - 1, 1, `${v.title} is in the library once`);
});

test('video series: every long video is in exactly one, and each video page points onward', () => {
  const ROOT = path.join(__dirname, '..');
  const { series } = require('../scripts/video-series.cjs');
  const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/videos-data.json'), 'utf8'));
  const longs = videos.filter((v) => v.duration !== '< 1 min').map((v) => v.id);
  const inSeries = series.flatMap((s) => s.items.map((x) => x.v.id));
  assert.deepEqual([...inSeries].sort(), [...longs].sort());
  for (const s of series) {
    assert.notEqual(s.slug.length, 11, `${s.slug}: 11 characters looks like a video page`);
    const page = fs.readFileSync(path.join(ROOT, 'site', s.url), 'utf8');
    s.items.forEach(({ v }, i) => {
      assert.ok(page.includes(`href="/videos/${v.id}.html"`), `${s.slug} lists ${v.id}`);
      const html = fs.readFileSync(path.join(ROOT, 'site/videos', `${v.id}.html`), 'utf8');
      const next = s.items[i + 1];
      const link = (html.match(/<a class="vnext" href="([^"]+)"/) || [])[1];
      if (next) assert.equal(link, `/videos/${next.v.id}.html`, `${v.id} leads to the next video`);
      else assert.ok(series.some((o) => o !== s && o.url === link), `${v.id} leads to another series`);
    });
    for (const [, u] of s.guides) assert.ok(fs.existsSync(path.join(ROOT, 'site', u)), `${u} exists`);
  }
});

// The most visited guides open with a matching video of ours, after the written answer (#33)
const OPENERS = {
  'christmas-new-year-singapore-2026': 'g3-jSlIxVFU',
  'cost-of-living-in-singapore': 'y-SjCYGPm3w',
  'good-salary-in-singapore': 'DXe-inHBlNk',
  'singapore-salary-hindi': 'DXe-inHBlNk',
  'singapore-changes-2027-for-indians': '3ty3Mv5qGQs',
  'singapore-malaysia-7-day-itinerary': '3tBmUOTjOSc',
  'singapore-to-malaysia-by-bus-or-train': '3tBmUOTjOSc',
  'moving-to-singapore-hindi': '2DB5GgR9MHA',
  'indian-restaurants-singapore': '7VXheUWFG3U',
  'work-permit-s-pass-hindi': '3ty3Mv5qGQs',
  'moving-to-singapore-from-india': '2DB5GgR9MHA',
  'living-in-singapore-as-an-indian': 'g8bN_mP0w34',
  'singapore-in-december': 'g3-jSlIxVFU',
  'what-to-buy-in-singapore': 'rMDfbVHHZyc',
  'how-to-get-a-job-in-singapore': '2DB5GgR9MHA',
  'bintan-trip-from-singapore': '6irl1Bz9CHQ',
  'singapore-job-hindi': '2DB5GgR9MHA',
  'it-jobs-in-singapore-for-indians': 'ltKE9hrigj0',
  'places-to-visit-in-singapore': 'gGgsgnf12TQ',
  'renting-a-flat-in-singapore': 'ZeGnnENHk5g',
  'singapore-cost-of-living-hindi': 'y-SjCYGPm3w',
};
test('top guides: each opens with its video, once, before the first section', () => {
  for (const [slug, id] of Object.entries(OPENERS)) {
    const html = fs.readFileSync(path.join(__dirname, '..', `site/blog/${slug}.html`), 'utf8');
    const lead = html.indexOf('<p class="lead">'), at = html.indexOf(`data-video="${id}"`), h2 = html.indexOf('<h2 id=', lead);
    assert.ok(lead > 0 && at > lead && at < h2, `${slug}: ${id} comes after the lead and before the first heading`);
    assert.equal(html.split(`data-video="${id}"`).length - 1, 1, `${slug}: ${id} is shown once`);
  }
});

test('SGD to INR page: tables follow the saved rate, with no tokens left over', () => {
  const fx = require('../scripts/fx.cjs'), { sgdInr } = require('../data/fx.json');
  const html = fs.readFileSync(path.join(__dirname, '..', 'site/blog/sgd-to-inr-singapore-dollar-to-rupee.html'), 'utf8');
  assert.ok(!html.includes('{{fx'), 'every rate token is filled');
  assert.ok(html.includes(`data-rate="${sgdInr.toFixed(2)}"`), 'the converter uses the saved rate');
  assert.ok(html.includes(`<td>S$1,000</td><td>${fx.inr(1000)}</td>`), 'S$1,000 row matches the rate');
  assert.ok(Math.abs(Number(fx.inr(15000).replace(/[^\d]/g, '')) / (15000 * sgdInr) - 1) < 0.001, 'rounding stays close');
  assert.throws(() => fx.fill('{{fx:nope:1}}'), /unknown/);
});

test('destination guides: every guide says how to fly there, and the Singapore-resident visa table stays', () => {
  const { guides } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/guide-extras.json'), 'utf8'));
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'data/guides')).filter((x) => x.endsWith('.json'))) {
    const fly = (guides[f.replace('.json', '')] || {}).fly || {};
    assert.ok(fly.sg || fly.in, `${f}: has a "getting there" line`);
    assert.ok(!/undefined|null/.test(`${fly.sg || ''}${fly.in || ''}`), `${f}: line is clean`);
  }
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'site/blog/visa-free-countries-for-indians.html'), 'utf8'), /Extra options if you live in Singapore/);
});

// The groceries guide: a finder and a table built from data/grocery-shops.json (issue #153)
test('grocery finder: every shop is complete, in Singapore and on the page', () => {
  const { data } = require('../scripts/grocery.cjs');
  const page = fs.readFileSync(path.join(__dirname, '../site/blog/indian-groceries-in-singapore.html'), 'utf8');
  assert.match(page, new RegExp(`<title>[^<]*\\b${data.shops.length} Shops`), 'the title has the right number of shops');
  assert.doesNotMatch(page, /\{\{grocery/);
  for (const s of data.shops) {
    assert.match(s.postcode, /^\d{6}$/, s.name);
    assert.ok(s.lat > 1.2 && s.lat < 1.48 && s.lng > 103.6 && s.lng < 104.05, `${s.name}, ${s.addr}: position is in Singapore`);
    assert.ok(page.includes(s.addr), `${s.addr} is on the page`);
  }
  // Every MRT station in the list has a shop within 5 km
  for (const [n, [y, x]] of Object.entries(data.areas)) {
    const km = Math.min(...data.shops.map((s) => Math.hypot((y - s.lat) * 110.6, (x - s.lng) * 111.3)));
    assert.ok(km < 5, `${n}: nearest shop is ${km.toFixed(1)} km away`);
  }
});

// Public holidays guide: the phone calendar file matches the table (issue #153)
test('holiday calendar file has every 2027 holiday in the guide', () => {
  const ics = fs.readFileSync(path.join(__dirname, '../site/files/singapore-public-holidays-2027.ics'), 'utf8');
  const { body } = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/posts/singapore-public-holidays-2027.json'), 'utf8'));
  const M = { Jan: '01', Feb: '02', Mar: '03', May: '05', Aug: '08', Oct: '10', Dec: '12' };
  const list = body.slice(body.indexOf('id="list"'), body.indexOf('id="is-it-a-holiday"'));
  const dates = [...list.matchAll(/<td>\w{3} (\d+) (\w{3})\*?<\/td>/g)].map(([, d, m]) => `2027${M[m]}${d.padStart(2, '0')}`);
  assert.equal(dates.length, 11);
  for (const d of [...dates, '20270208']) assert.ok(ics.includes(`DTSTART;VALUE=DATE:${d}`), d);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 12);
});

// The first thing a reader (or an AI answer) sees must be the answer, not an introduction to the page.
test('guide openings answer the question first', () => {
  const dir = path.join(__dirname, '../data/posts');
  const vague = /opens more doors than|is the question we get most|Here's what to know, whether|most popular first|Now what\?/;
  for (const f of fs.readdirSync(dir)) {
    const { slug, body } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (slug === 'thailand-food-guide') continue; // opens with its overview heading
    const lead = body.match(/^<p class="lead">([\s\S]*?)<\/p>/);
    assert.ok(lead, `${slug}: starts with the lead paragraph`);
    assert.doesNotMatch(lead[1], vague, `${slug}: opening is a general introduction`);
    assert.ok(!/^<strong>/.test(lead[1]) || !/^\s*<div class="tip"><b>The quick answer/.test(body.slice(lead[0].length)), `${slug}: the quick answer box repeats the opening`);
  }
});

// Readers and AI answers trust a guide more when it points to the official source.
test('guides link to an official source', () => {
  const dir = path.join(__dirname, '../data/posts');
  const official = /^(?:[\w-]+\.)*(?:gov|gov\.[a-z]{2}|go\.[a-z]{2}|nic\.in|visitsingapore\.com|sentosa\.com\.sg|mandai\.com|japan\.travel)$/;
  const without = ['thailand-food-guide']; // a food guide with nothing official to check
  for (const f of fs.readdirSync(dir)) {
    const { slug, body } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (without.includes(slug)) continue;
    const hosts = [...body.matchAll(/href="(https?:[^"]+)"/g)].map((m) => new URL(m[1]).hostname);
    assert.ok(hosts.some((h) => official.test(h)), `${slug}: no link to an official source`);
  }
});
