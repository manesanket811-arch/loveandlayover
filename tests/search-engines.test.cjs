// Telling search engines about new pages: IndexNow after a deploy, and the weekly Google list
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { key, urlOf, ownText, sitemapUrls } = require('../scripts/indexnow.cjs');
const { pick } = require('../scripts/gsc-inspect.cjs');
const SITE = path.join(__dirname, '..', 'site');

test('the IndexNow key file holds its own name', () => {
  assert.equal(fs.readFileSync(path.join(SITE, `${key()}.txt`), 'utf8').trim(), key());
});

test('file names turn into the addresses in the sitemap', () => {
  assert.equal(urlOf('index.html'), 'https://www.loveandlayover.in/');
  assert.equal(urlOf('destinations/index.html'), 'https://www.loveandlayover.in/destinations/');
  assert.equal(urlOf('blog/singapore-food-guide.html'), 'https://www.loveandlayover.in/blog/singapore-food-guide.html');
  const urls = sitemapUrls();
  for (const f of ['index.html', 'destinations/index.html', 'blog/singapore-food-guide.html']) assert.ok(urls.includes(urlOf(f)), f);
});

test('only a page\'s own words count as a change', () => {
  const page = (menu, words, title = 'T') => `<head><title>${title}</title><style>.a{}</style></head><nav>${menu}</nav><main><script>1</script><p class="x">${words}</p></main><footer>${menu}</footer>`;
  assert.equal(ownText(page('Old menu', 'Hello')), ownText(page('New menu', 'Hello')));
  assert.equal(ownText(page('m', 'Hello')), ownText(page('m', 'Hello').replace('class="x"', 'class="y"')));
  assert.notEqual(ownText(page('m', 'Hello')), ownText(page('m', 'Hello again')));
  assert.notEqual(ownText(page('m', 'Hello')), ownText(page('m', 'Hello', 'New title')));
});

test('a problem with IndexNow never stops the deploy', () => {
  const yml = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'deploy-pages.yml'), 'utf8');
  for (const name of ['Note the commit that is live now', 'Tell search engines about changed pages']) {
    const step = yml.slice(yml.indexOf(name)).split(/\n\n/)[0];
    assert.match(step, /continue-on-error: true/, name);
  }
});

const p = (pathName, state, crawled = '', modified = '') => ({ path: pathName, state, crawled, modified });
test('the weekly list puts guides first and leaves out what asking can\'t fix', () => {
  const r = pick([
    p('/destinations/india.html', 'URL is unknown to Google', '', '2026-12-20'),
    p('/blog/old.html', 'Discovered - currently not indexed', '', '2026-11-01'),
    p('/blog/new.html', 'URL is unknown to Google', '', '2026-12-23'),
    p('/blog/declined.html', 'Crawled - currently not indexed', '2026-12-01', '2026-11-01'),
    p('/blog/updated.html', 'Submitted and indexed', '2026-12-01', '2026-12-22'),
    p('/blog/fine.html', 'Submitted and indexed', '2026-12-22', '2026-12-01'),
    p('/blog/broken.html', 'could not check (429)'),
  ]);
  assert.deepEqual(r.request.map((x) => x.path), ['/blog/new.html', '/blog/old.html', '/destinations/india.html', '/blog/updated.html']);
  assert.equal(r.indexed.length, 2);
  assert.deepEqual(r.declined.map((x) => x.path), ['/blog/declined.html']);
  assert.deepEqual(r.other.map((x) => x.path), ['/blog/broken.html']);
});

test('the weekly list never asks for more than Google allows in a day', () => {
  assert.equal(pick(Array.from({ length: 30 }, (_, i) => p(`/blog/${i}.html`, 'URL is unknown to Google'))).request.length, 10);
});
