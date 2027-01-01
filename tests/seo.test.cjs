// SEO checks on the built site (site/): titles, descriptions, language, canonical links,
// noindex, structured data and the sitemap. Protects search traffic from accidental changes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://www.loveandlayover.in';
// Pages that are deliberately kept out of search results
const NOINDEX_OK = new Set(['/404.html', '/ask-us-thanks.html', '/contact.html', '/credits.html', '/links.html', '/privacy.html', '/refund-policy.html', '/terms.html']);
// Same title on purpose: "this month" mirrors the current month's events page
const SAME_TITLE_OK = [['/singapore-this-month.html', /^\/singapore-events\/\d{4}-\d{2}\.html$/]];

const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) files.push(p); } })(SITE);
const pages = files.map((f) => ({ url: f.slice(SITE.length).split(path.sep).join('/'), html: fs.readFileSync(f, 'utf8') }))
  .filter((p) => !/http-equiv="refresh"/i.test(p.html) && !/^\/google[0-9a-f]+\.html$/.test(p.url));
const get = (h, re) => (h.match(re) || [])[1];
const fileFor = (u) => path.join(SITE, u.endsWith('/') ? u + 'index.html' : u);
const noindex = (h) => /<meta name="robots" content="[^"]*noindex/.test(h);

test('every page has a title, description and language', async (t) => {
  for (const p of pages) await t.test(p.url, () => {
    assert.ok(get(p.html, /<title>([^<]+)<\/title>/), 'has a <title>');
    assert.ok(get(p.html, /<meta name="description" content="([^"]+)"/), 'has a meta description');
    assert.match(p.html, /<html lang="[a-z-]+"/, 'has <html lang>');
  });
});

// A page with one YouTube Short and little text: open to visitors, not listed in Google (#153)
const isShortPage = (p) => p.url.startsWith('/videos/') && p.html.includes(`youtube.com/shorts/${path.basename(p.url, '.html')}"`);

test('Shorts pages are hidden from Google, longer videos and series are not', () => {
  const videoPages = pages.filter((p) => p.url.startsWith('/videos/')), shorts = videoPages.filter(isShortPage);
  assert.ok(shorts.length > 20 && videoPages.length - shorts.length > 20, 'both kinds of page exist');
  for (const p of videoPages) assert.equal(noindex(p.html), isShortPage(p), p.url);
  const xml = fs.readFileSync(path.join(SITE, 'sitemap_videos.xml'), 'utf8');
  for (const p of shorts) assert.ok(!xml.includes(p.url), `${p.url} is not in the video sitemap`);
});

test('noindex only on the pages meant to be hidden', () => {
  const hidden = pages.filter((p) => noindex(p.html) && !isShortPage(p)).map((p) => p.url);
  assert.deepEqual(hidden.filter((u) => !NOINDEX_OK.has(u)), [], 'unexpected noindex pages');
});

test('indexable pages have a canonical link to a real page', async (t) => {
  for (const p of pages.filter((x) => !noindex(x.html))) await t.test(p.url, () => {
    const c = get(p.html, /<link rel="canonical" href="([^"]+)"/);
    assert.ok(c, 'has a canonical link');
    assert.ok(c.startsWith(ORIGIN + '/'), `canonical is on ${ORIGIN}`);
    assert.ok(fs.existsSync(fileFor(c.slice(ORIGIN.length))), `canonical target ${c} exists`);
  });
});

test('structured data is valid JSON', async (t) => {
  for (const p of pages) {
    const blocks = [...p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (blocks.length) await t.test(p.url, () => { for (const [, j] of blocks) assert.doesNotThrow(() => JSON.parse(j)); });
  }
});

test('no two indexable pages share a title', () => {
  const byTitle = {};
  for (const p of pages.filter((x) => !noindex(x.html))) (byTitle[get(p.html, /<title>([^<]+)<\/title>/)] ||= []).push(p.url);
  const dups = Object.entries(byTitle).filter(([, us]) => us.length > 1)
    .filter(([, us]) => !(us.length === 2 && SAME_TITLE_OK.some(([a, re]) => us.includes(a) && us.some((u) => re.test(u)))));
  assert.deepEqual(dups, [], 'duplicate titles');
});

test('Hindi posts are marked as Hindi', async (t) => {
  for (const f of fs.readdirSync(path.join(ROOT, 'data/posts'))) {
    const post = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/posts', f), 'utf8'));
    if (post.lang === 'hi') await t.test(post.slug, () => {
      assert.match(fs.readFileSync(path.join(SITE, 'blog', post.slug + '.html'), 'utf8'), /<html lang="hi"/);
    });
  }
});

test('sitemap lists only real, indexable pages', () => {
  const xml = fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 50, `sitemap has pages (${locs.length})`);
  const bad = locs.filter((l) => {
    const f = fileFor(l.slice(ORIGIN.length) || '/');
    return !l.startsWith(ORIGIN) || !fs.existsSync(f) || noindex(fs.readFileSync(f, 'utf8'));
  });
  assert.deepEqual(bad, [], 'sitemap entries that are missing or noindex');
});

// A stray <url> once made Google reject the whole video sitemap (#151)
test('sitemap files are well-formed: every tag closed, and only allowed inside its parent', async (t) => {
  const PARENT = { urlset: '', sitemapindex: '', url: 'urlset', sitemap: 'sitemapindex', 'video:video': 'url' };
  const files = fs.readdirSync(SITE).filter((f) => /^sitemap.*\.xml$/.test(f));
  assert.ok(files.includes('sitemap_videos.xml'));
  for (const f of files) await t.test(f, () => {
    const xml = fs.readFileSync(path.join(SITE, f), 'utf8').replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '');
    const stack = [];
    for (const [, close, tag] of xml.matchAll(/<(\/?)([\w:]+)[^>]*>/g)) {
      if (close) assert.equal(stack.pop(), tag, `closing </${tag}> matches its opening tag`);
      else {
        if (tag in PARENT) assert.equal(stack[stack.length - 1] || '', PARENT[tag], `<${tag}> is inside <${PARENT[tag]}>`);
        stack.push(tag);
      }
    }
    assert.deepEqual(stack, [], 'no unclosed tags');
    assert.doesNotMatch(xml, /&(?!amp;|lt;|gt;|quot;|apos;|#)/, 'no bare &');
  });
});

// Google stops trusting lastmod when every page "changes" every day (#153)
test('sitemap dates come from the page-dates list, and copies stay out', () => {
  const xml = fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8');
  const dates = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/page-dates.json'), 'utf8'));
  for (const [, loc, mod] of xml.matchAll(/<loc>https:\/\/www\.loveandlayover\.in\/([^<]*)<\/loc>\s*<lastmod>([^<]+)/g)) {
    const file = loc === '' ? 'index.html' : loc.endsWith('/') ? loc + 'index.html' : loc;
    assert.equal((dates[file] || '').slice(13), mod, `${file}: date matches data/page-dates.json`);
  }
  assert.ok(!xml.includes('singapore-this-month.html'), 'the "this month" copy is not listed');
});

test('language versions point to each other', () => {
  const alts = (f) => [...fs.readFileSync(path.join(SITE, f), 'utf8').matchAll(/hreflang="(?:en|hi)" href="https:\/\/www\.loveandlayover\.in\/([^"]+)"/g)].map((m) => m[1]);
  for (const n of fs.readdirSync(path.join(SITE, 'blog')).filter((x) => x.endsWith('.html'))) {
    const f = 'blog/' + n;
    for (const other of alts(f)) assert.ok(alts(other).includes(f), `${other} points back to ${f}`);
  }
});

test('trip finder lists every destination guide, and no guide table is broken', () => {
  const finder = fs.readFileSync(path.join(SITE, 'trip-finder.html'), 'utf8');
  for (const n of fs.readdirSync(path.join(SITE, 'destinations')).filter((x) => x.endsWith('.html') && x !== 'index.html')) {
    assert.ok(finder.includes(`href="/destinations/${n}"`), `trip finder links to ${n}`);
    const table = (fs.readFileSync(path.join(SITE, 'destinations', n), 'utf8').match(/<th>[^<]* in<\/th><th>Where you go<\/th>[\s\S]*?<\/table>/) || [''])[0];
    assert.doesNotMatch(table, /undefined|NaN|<td><\/td>|plus <\/td>/, `${n}: plan table is complete`);
  }
});

test('every job that rebuilds the sitemap also saves the page dates', () => {
  const dir = path.join(__dirname, '..', '.github/workflows');
  for (const f of fs.readdirSync(dir)) {
    const y = fs.readFileSync(path.join(dir, f), 'utf8');
    if (!/build-sitemap|build-all/.test(y) || !/git commit/.test(y)) continue;
    assert.ok(/git add (-A|.*data\/page-dates\.json)/.test(y), `${f} commits data/page-dates.json`);
  }
});

test('Google can see the video on every long video page without a click', () => {
  const map = fs.readFileSync(path.join(SITE, 'sitemap_videos.xml'), 'utf8');
  const urls = [...map.matchAll(/<loc>https:\/\/www\.loveandlayover\.in(\/videos\/([^<]+)\.html)<\/loc>/g)];
  assert.ok(urls.length > 30);
  for (const [, url, id] of urls) {
    const h = fs.readFileSync(path.join(SITE, url), 'utf8');
    assert.ok(!noindex(h), `${url} can be indexed`);
    assert.ok(h.includes(`<iframe src="https://www.youtube-nocookie.com/embed/${id}?`), `${url} has its player in the page`);
  }
  // video data only on a video's own page: elsewhere the player is a picture until tapped, and Google reports an error
  for (const p of pages) if (!p.url.startsWith('/videos/')) assert.doesNotMatch(p.html, /"@type":\s*"VideoObject"/, p.url);
  // contentUrl must be a video file; a YouTube page there is an error for Google
  for (const p of pages) assert.doesNotMatch(p.html, /"contentUrl":\s*"https:\/\/(www\.youtube|youtu\.be)/, p.url);
});
