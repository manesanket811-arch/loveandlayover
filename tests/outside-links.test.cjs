// The monthly check of links to other websites (scripts/check-outside-links.cjs). No network needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const { collect, judge, report, owner } = require('../scripts/check-outside-links.cjs');
const page = (title, body = 'hello') => ({ status: 200, html: `<title>${title}</title><p>${body}</p>` });

test('finds outside links and leaves our own and partner links out', () => {
  const links = [...collect().keys()];
  assert.ok(links.length > 400);
  assert.ok(links.some((u) => u.includes('ica.gov.sg')));
  assert.ok(!links.some((u) => /loveandlayover\.in|klook\.com|wa\.me/.test(new URL(u).hostname)));
});

test('raises an alarm only for real problems', () => {
  const u = 'https://chinatown.example.com/';
  assert.match(judge(u, page('Kreta Ayer Community', 'sports betting '.repeat(8))).bad, /hacked/);
  assert.match(judge(u, page('Best online casino')).bad, /hacked/);
  assert.match(judge(u, page('This domain is for sale')).bad, /for sale/);
  assert.match(judge(u, { status: 404 }).bad, /not found/);
  assert.match(judge(u, { noSuchSite: true }).bad, /no longer exists/);
  assert.match(judge(u, { ...page('Shop'), finalUrl: 'https://other.net/' }).bad, /other\.net/);
  assert.deepEqual(judge(u, page('Resorts World', 'casino '.repeat(20))), {});          // a real casino resort
  assert.deepEqual(judge('https://www.iras.gov.sg/taxes', page('IRAS', 'betting duty '.repeat(20))), {});   // betting tax pages
  assert.deepEqual(judge('https://www.mfa.gov.sg/a', { ...page('Visa'), finalUrl: 'https://new-delhi.mfa.gov.sg/b' }), {});
  for (const status of [0, 403, 429, 503]) assert.deepEqual(judge(u, { status }), { unsure: true });
  assert.equal(owner('https://www.blsinternational.com/x'), 'blsinternational.com');
});

test('the report says where a bad link is', () => {
  const t = report({ bad: [{ url: 'https://a.com/x', why: 'Page not found', pages: ['/1.html', '/2.html', '/3.html', '/4.html'] }], unsure: [] }, 10, '1 January 2027');
  assert.match(t, /- \[ \] \*\*Page not found\*\*: a\.com\/x \(on `\/1\.html`.*and 1 more\)/);
  const ok = report({ bad: [], unsure: ['https://www.hdb.gov.sg/', 'https://b.com/1', 'https://b.com/2'] }, 10, 'x');
  assert.match(ok, /No problems found/); assert.match(ok, /3 links couldn't be checked.*: b\.com \(2\), hdb\.gov\.sg\./);
});
