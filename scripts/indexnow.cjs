// Tell Bing and the other IndexNow search engines which pages are new or changed.
// (Google doesn't use IndexNow. For Google: node scripts/gsc-inspect.cjs --missing)
// Usage: node scripts/indexnow.cjs <commit that was live before>   pages whose own text changed since then
//        node scripts/indexnow.cjs --all                           every page in the sitemaps
//        add --dry to print the list without sending it
// Run by .github/workflows/deploy-pages.yml after each deploy. The key is public by design:
// the file site/<key>.txt proves the site is ours.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { REPO, SITE_DIR } = require('./paths.cjs');

const HOST = 'www.loveandlayover.in';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const key = () => {
  const f = fs.readdirSync(SITE_DIR).find((n) => /^[0-9a-f]{32}\.txt$/.test(n));
  if (!f) throw new Error('IndexNow key file is missing from site/');
  return f.slice(0, -4);
};
const sitemapUrls = () => ['sitemap.xml', 'sitemap_videos.xml'].flatMap((f) => {
  const p = path.join(SITE_DIR, f);
  return fs.existsSync(p) ? [...fs.readFileSync(p, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]) : [];
});
const urlOf = (file) => `https://${HOST}/${file.replace(/(^|\/)index\.html$/, '$1')}`;

// Title, description and the words in <main>: a new menu, footer or style on every page isn't news
function ownText(html) {
  const head = [/<title>([^<]*)/, /<meta name="description" content="([^"]*)/].map((re) => (html.match(re) || [])[1] || '').join(' ');
  const main = (html.match(/<main[\s\S]*<\/main>/) || [html])[0];
  return `${head} ${main.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')}`.replace(/\s+/g, ' ').trim();
}

const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
function changedUrls(since) {
  const inSitemap = new Set(sitemapUrls());
  return git('diff', '--name-only', '--diff-filter=AM', '--no-renames', since, 'HEAD', '--', 'site').split('\n')
    .filter((f) => f.endsWith('.html') && inSitemap.has(urlOf(f.slice(5))))
    .filter((f) => {
      let before;
      try { before = git('show', `${since}:${f}`); } catch (e) { return true; }  // new page
      return ownText(before) !== ownText(git('show', `HEAD:${f}`));
    })
    .map((f) => urlOf(f.slice(5)));
}

async function send(urlList) {
  const k = key();
  const body = JSON.stringify({ host: HOST, key: k, keyLocation: `https://${HOST}/${k}.txt`, urlList });
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body, signal: AbortSignal.timeout(20000) });
  if (r.status !== 200 && r.status !== 202) throw new Error(`IndexNow answered ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.status;
}

module.exports = { key, urlOf, ownText, sitemapUrls };

if (require.main === module) (async () => {
  const args = process.argv.slice(2), dry = args.includes('--dry'), since = args.find((a) => !a.startsWith('--'));
  if (!since && !args.includes('--all')) throw new Error('Give the commit that was live before, or --all');
  if (since && !/^[0-9a-f]{7,40}$/.test(since)) throw new Error('That is not a commit id');
  const urls = args.includes('--all') ? sitemapUrls() : changedUrls(since);
  if (!urls.length) return console.log('No new or changed pages to send.');
  console.log(urls.join('\n'));
  console.log(dry ? `${urls.length} pages (not sent)` : `${urls.length} pages sent to IndexNow (answer ${await send(urls)})`);
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
