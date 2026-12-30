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
