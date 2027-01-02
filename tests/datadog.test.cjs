// Visitor tracking (src/js/datadog.js, issue #158): every page carries it, nothing clicked early is lost,
// views have the tags the dashboard groups by, and private things stay out.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const SRC = fs.readFileSync(path.join(ROOT, 'src/js/datadog.js'), 'utf8');
const pages = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? pages(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);

// Run the script on a pretend page; finish() lets the Datadog files "arrive"
function run({ url = 'https://www.loveandlayover.in/', referrer = '', early = [], topic } = {}) {
  const u = new URL(url), scripts = [], sent = [], listeners = {};
  let tags;
  const document = { title: 'x', referrer, readyState: 'complete', createElement: () => ({}), addEventListener: (n, f) => { listeners[n] = f; },
    documentElement: { lang: 'hi', getAttribute: () => 'dark' }, head: { querySelectorAll: () => [], appendChild: (s) => scripts.push(s) },
    querySelector: (q) => (topic && q.includes('article:section') ? { content: topic } : null) };
  const window = { dataLayer: early, addEventListener() {} };
  window.gtag = function () { window.dataLayer.push(arguments); };
  vm.runInNewContext(SRC, { window, document, location: u, URL, String });
  return { window, sent, get tags() { return tags; },
    click(href, rel = '') {
      const l = new URL(href, u);
      const a = { getAttribute: () => href, hasAttribute: () => false, href: l.href, hostname: l.hostname, origin: l.origin, pathname: l.pathname, protocol: l.protocol, rel, textContent: 'Link', parentElement: null };
      listeners.click({ target: { closest: () => a } });
    },
    finish() {
      window.DD_RUM = { init() {}, setGlobalContext: (t) => { tags = t; }, addAction: (n, c) => sent.push([n, c]) };
      scripts.find((s) => /rum/.test(s.src)).onload();
    } };
}

test('every real page loads the tracking', () => {
  for (const f of pages(SITE)) {
    const s = fs.readFileSync(f, 'utf8');
    if (!s.includes('<main')) continue; // redirects and Google's verification files
    assert.ok(s.includes('/js/datadog.js'), path.relative(SITE, f));
  }
});

test('clicks and events from before Datadog is ready are kept and sent once', () => {
  const p = run({ early: [['event', 'home_section_view', { section: 'tools' }], ['js', 1]] });
  p.window.gtag('event', 'video_play', { video_id: 'a' });
  p.click('https://www.youtube.com/@LoveAndLayover');
  assert.equal(p.sent.length, 0);
  p.finish();
  p.window.gtag('event', 'share');
  assert.deepEqual(p.sent.map((x) => x[0]), ['home_section_view', 'video_play', 'youtube_click', 'share']);
});

test('links out are counted by website; partner links, phone numbers and email text are not', () => {
  const p = run(); p.finish();
  p.click('https://www.mom.gov.sg/passes-and-permits?x=1');
  p.click('https://www.klook.com/activity/1', 'sponsored noopener');
  p.click('tel:1767');
  p.click('mailto:someone@example.com');
  p.click('/files/media-kit.pdf');
  p.click('/blog/renting-a-flat-in-singapore.html');
  assert.deepEqual(p.sent.map((x) => x[0]), ['outbound_click', 'email_click', 'file_download']);
  assert.equal(p.sent[0][1].domain, 'mom.gov.sg');
  assert.equal(p.sent[0][1].official, true);
  assert.ok(!JSON.stringify(p.sent).includes('?x=1') && !JSON.stringify(p.sent).includes('someone@'));
});

test('views are tagged with section, topic, language, theme and how the visitor arrived', () => {
  const t = (o) => { const p = run(o); p.finish(); return p.tags; };
  const B = 'https://www.loveandlayover.in';
  assert.deepEqual({ ...t({ url: `${B}/blog/x.html?utm_source=chatgpt.com`, topic: 'Travel' }) }, { section: 'blog', lang: 'hi', channel: 'ai', theme: 'dark', topic: 'Travel' });
  for (const [ref, c] of [['https://www.perplexity.ai/', 'ai'], ['https://www.google.com/', 'search'], ['https://www.youtube.com/', 'youtube'], ['https://l.instagram.com/', 'social'], [`${B}/`, 'internal'], ['https://example.org/', 'other-site'], ['', 'direct']]) assert.equal(t({ referrer: ref }).channel, c, ref);
  assert.equal(t({ url: `${B}/?utm_source=ig` }).channel, 'social');
  for (const [u, s] of [['/', 'home'], ['/move.html', 'hubs'], ['/singapore-news.html', 'news'], ['/media-kit.html', 'brands'], ['/tools.html', 'tools'], ['/singapore-area-finder.html', 'tools'], ['/singapore-salary-by-job.html', 'tools'], ['/videos.html', 'videos'], ['/about.html', 'about'], ['/terms.html', 'other']]) assert.equal(t({ url: B + u }).section, s, u);
});

test('emails and phone numbers typed into search are removed', () => {
  const p = run(); p.finish();
  p.window.gtag('event', 'search', { search_term: 'call me +65 9123 4567 or a@b.com' });
  assert.equal(p.sent[0][1].search_term, 'call me [number] or [email]');
});

test('a local copy is never counted as a visit', () => {
  const { GA_ID } = require('../scripts/site-chrome.cjs');
  const load = (host) => {
    const window = {}, loc = { hostname: host, pathname: '/', search: '' };
    try { vm.runInNewContext(SRC, { window, location: loc, document: { title: 'x' } }); } catch { /* the real site goes on to need a full page */ }
    return window[`ga-disable-${GA_ID}`] === true;
  };
  for (const h of ['localhost', '127.0.0.1', '192.168.1.20', '10.0.0.5', '172.20.10.2', 'macbook.local', '']) assert.ok(load(h), h);
  for (const h of ['www.loveandlayover.in', 'loveandlayover.in']) assert.ok(!load(h), h);
});

test('each tap is marked as a control, a picture or plain text', () => {
  const src = SRC.match(/function tapped\(el\) \{[\s\S]*?\n  \}/)[0];
  const el = (hit, cursor = 'auto') => ({ closest: (q) => (hit && q.includes(hit) ? {} : null), cursor });
  const tapped = vm.runInNewContext(`(${src})`, { getComputedStyle: (e) => e });
  assert.deepEqual([tapped(el('button')), tapped(el('img')), tapped(el('')), tapped(el('', 'pointer')), tapped(null)], ['control', 'picture', 'text', 'control', 'text']);
});

test('the privacy page says what Datadog collects', () => {
  const s = fs.readFileSync(path.join(SITE, 'privacy.html'), 'utf8');
  for (const w of ['Datadog', 'cookie', 'approximate location from your IP address', '1 in 5 visits']) assert.ok(s.includes(w), w);
  assert.match(SRC, /sessionReplaySampleRate: 20,/);
  assert.match(SRC, /defaultPrivacyLevel: 'mask-user-input'/);
});
