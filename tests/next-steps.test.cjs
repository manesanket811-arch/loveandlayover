// "Next step" cards inside guides, and where the ticket boxes sit.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { guides } = JSON.parse(read('data/next-steps.json'));
const klook = JSON.parse(read('data/klook.json'));
const article = (slug) => { const h = read(`site/blog/${slug}.html`); return h.slice(h.indexOf('<article'), h.indexOf('</article>')); };

test('every next step is on its page once and goes to a real page in the same language', async (t) => {
  for (const [slug, n] of Object.entries(guides)) await t.test(slug, () => {
    const a = article(slug);
    assert.equal(a.split('class="next-step"').length, 2, 'one card');
    assert.ok(a.includes(`<a class="next-step" href="${n.to}">`), 'right link');
    assert.ok(a.indexOf('class="next-step"') < a.length * 0.5, 'in the first half, before most people leave');
    assert.notEqual(n.to, `/blog/${slug}.html`);
    const target = read('site' + n.to);
    assert.ok(!/http-equiv="refresh"/.test(target), 'not a forwarding page');
    if (/<html lang="hi"/.test(read(`site/blog/${slug}.html`))) assert.match(target, /<html lang="hi"/, 'Hindi guide leads to a Hindi page');
  });
});

test('ticket boxes sit inside the guide, not below the sources', async (t) => {
  for (const [slug, cfg] of Object.entries(klook.posts)) await t.test(slug, () => {
    const a = article(slug), box = a.indexOf('klook:start');
    assert.ok(box > 0, 'has the box');
    if (!cfg.before) return;
    const end = a.search(/<h2 id="(sources|official-links|faq)"/);
    assert.ok(end < 0 || box < end, 'above the sources and FAQs');
    if (cfg.lang === 'hi') assert.ok(a.includes('Klook पर दाम देखें'), 'box is in Hindi');
  });
});

test('clicks on every partner are counted, evisas.com too', () => {
  const js = read('src/js/site.js');
  const code = js.match(/document\.addEventListener\('click', function \(e\) \{\n    var a = e\.target\.closest && e\.target\.closest\('a\[data-klook\][\s\S]*?\n  \}\);/)[0];
  let handler; const sent = [];
  const window = { gtag: (...x) => sent.push(x) };
  new Function('document', 'window', 'location', code)({ addEventListener: (n, f) => { handler = f; } }, window, { pathname: '/p' });
  const link = (attrs, hostname) => ({ hostname, getAttribute: (k) => attrs[k] ?? null, hasAttribute: (k) => k in attrs });
  const click = (a) => handler({ target: { closest: (sel) => { assert.match(sel, /rel~="sponsored"/); return a; } } });
  click(link({ rel: 'noopener sponsored' }, 'evisas.com'));
  click(link({ 'data-klook': 'sg-uss' }, 'www.klook.com'));
  click(link({ 'data-partner': 'wise' }, 'wise.com'));
  click(null);
  assert.deepEqual(sent.map((s) => [s[1], s[2].partner, s[2].affiliate_item]), [['affiliate_click', 'evisas', 'evisas'], ['affiliate_click', 'klook', 'sg-uss'], ['affiliate_click', 'wise', 'wise']]);
});

test('/blog/ and /for-brands.html forward instead of showing "page not found"', () => {
  assert.match(read('site/blog/index.html'), /url=\/blog\.html/);
  assert.match(read('site/for-brands.html'), /url=\/work-with-us\.html/);
  assert.doesNotMatch(read('site/sitemap.xml'), /for-brands|blog\/index|\/blog\/</);
});
