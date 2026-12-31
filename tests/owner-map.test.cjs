// The owner's map (docs/SITE-MAP.md) covers the whole site and its files exist
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const REPO = path.join(__dirname, '..');
const M = JSON.parse(fs.readFileSync(path.join(REPO, 'data/owner-map.json'), 'utf8'));
const map = fs.readFileSync(path.join(REPO, 'docs/SITE-MAP.md'), 'utf8');

test('every page and every automatic job is described in data/owner-map.json', () => {
  for (const f of fs.readdirSync(path.join(REPO, 'site')).filter((x) => x.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(x))) {
    if (/http-equiv="refresh"/.test(fs.readFileSync(path.join(REPO, 'site', f), 'utf8'))) continue;
    assert.ok(M.pages[f.slice(0, -5)], `add ${f} to "pages"`);
  }
  for (const f of fs.readdirSync(path.join(REPO, '.github/workflows'))) assert.ok(M.workflows[f.replace('.yml', '')], `add ${f} to "workflows"`);
});

test('the map lists every guide and country, and points to files that exist', () => {
  for (const f of fs.readdirSync(path.join(REPO, 'data/posts'))) assert.ok(map.includes(`/blog/${f.replace('.json', '.html')})`), f);
  for (const f of fs.readdirSync(path.join(REPO, 'site/destinations')).filter((x) => x !== 'index.html')) assert.ok(map.includes(`/destinations/${f})`), f);
  for (const [, f] of map.matchAll(/loveandlayover\/blob\/main\/([^)\s]+)\)/g)) assert.ok(fs.existsSync(path.join(REPO, f)), `${f} exists`);
  for (const [, where] of M.change) for (const [, f] of where.matchAll(/`([^`]+)`/g)) if (!f.includes('<')) assert.ok(fs.existsSync(path.join(REPO, f)), `${f} exists`);
  assert.doesNotMatch(map, /undefined|NaN|\[object/);
});
