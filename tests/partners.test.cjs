// Partner and affiliate links across the built site: they carry our codes and point at our accounts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const PARTNERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/partners.json'), 'utf8'));
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) files.push(p); } })(SITE);
const pages = files.map((f) => ({ url: f.slice(SITE.length), html: fs.readFileSync(f, 'utf8') }));
const anchors = (html, host) => [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).filter((a) => a.includes(`href="https://${host}`) || a.includes(`href="https://www.${host}`));
const href = (a) => (a.match(/href="([^"]+)"/) || [])[1];

test('evisas.com: tracked link, sponsored, with our code on the page', async (t) => {
  const withLinks = pages.filter((p) => anchors(p.html, 'evisas.com').length);
  assert.ok(withLinks.length >= 3, 'evisas.com recommendation is on the Bintan, Bali and Indonesia pages');
  for (const p of withLinks) await t.test(p.url, () => {
    for (const a of anchors(p.html, 'evisas.com')) {
      assert.equal(href(a), 'https://evisas.com/?ref=LOVEANDLAYOVER', 'uses the tracked link');
      assert.match(a, /rel="[^"]*sponsored/, 'marked as sponsored');
    }
    assert.ok(p.html.includes('LOVEANDLAYOVER</strong>'), 'shows the code LOVEANDLAYOVER');
  });
});

test('Wise links use our invite link', () => {
  const bad = pages.flatMap((p) => anchors(p.html, 'wise.com').map(href).filter((h) => h !== PARTNERS.wise).map((h) => p.url + ' → ' + h));
  assert.deepEqual(bad, []);
});

test('WhatsApp Channel links point at our channel', () => {
  const bad = pages.flatMap((p) => anchors(p.html, 'whatsapp.com/channel').map(href).filter((h) => h !== PARTNERS.whatsappChannel).map((h) => p.url + ' → ' + h));
  assert.deepEqual(bad, []);
});

test('every Klook link carries our affiliate id', () => {
  const all = pages.flatMap((p) => anchors(p.html, 'klook.com').map((a) => [p.url, href(a)]));
  assert.ok(all.length > 50, `Klook links found (${all.length})`);
  assert.deepEqual(all.filter(([, h]) => !/[?&]aid=135467\b/.test(h)).map(([u, h]) => u + ' → ' + h), []);
});

test('newsletter sign-up uses our Beehiiv page and form, and appears where expected', async (t) => {
  const links = pages.flatMap((p) => [...p.html.matchAll(/<a\b[^>]*data-newsletter[^>]*>/g)].map((m) => [p.url, href(m[0])]));
  assert.deepEqual(links.filter(([, h]) => h !== PARTNERS.newsletter).map(([u, h]) => u + ' → ' + h), [], 'every sign-up link goes to our Beehiiv page');
  const forms = pages.flatMap((p) => [...p.html.matchAll(/class="nl-slot" data-beehiiv-form="([^"]+)"/g)].map((m) => [p.url, m[1]]));
  assert.deepEqual(forms.filter(([, id]) => id !== PARTNERS.newsletterForm).map(([u, id]) => u + ' → ' + id), [], 'every sign-up form uses our Beehiiv form id');
  for (const u of ['/index.html', '/singapore-news.html', '/destinations/japan.html', '/blog/send-money-from-singapore-to-india.html'])
    await t.test(u, () => assert.ok(forms.some(([p]) => p === u), 'has the sign-up form'));
  await t.test('/links.html', () => assert.ok(links.some(([p]) => p === '/links.html'), 'has the sign-up link'));
});

test('brand partners: the same list on every page that shows them (issue #95)', () => {
  const fs = require('fs'), path = require('path');
  const list = (f) => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'site', f), 'utf8');
    return [...new Set([...html.matchAll(/src="\/assets\/brands\/([^"]+)"/g)].map((m) => m[1]))].sort();
  };
  const home = list('index.html');
  assert.ok(home.length >= 20, "the site says 20+ brand partners");
  for (const f of ['about.html', 'work-with-us.html', 'media-kit.html', 'indian-creators-singapore.html']) assert.deepEqual(list(f), home, f);
  for (const x of home) assert.ok(fs.existsSync(path.join(__dirname, '..', 'site', 'assets', 'brands', decodeURIComponent(x))), x);
});
