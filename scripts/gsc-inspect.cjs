// Ask Google Search Console how it currently sees key pages: last crawl date, index
// status and the canonical it chose (URL Inspection API, read-only), plus the sitemap
// status. Uses the same GSC_SERVICE_ACCOUNT_JSON key as gsc-report.cjs. Prints only.
// Usage: node scripts/gsc-inspect.cjs [url ...]   (defaults to the main pages)
//        node scripts/gsc-inspect.cjs --missing   every page in sitemap.xml: how many are indexed, and the
//        (at most 10) links worth a "Request indexing" by hand, best first. Takes about a minute.
//        Google has no tool that asks for this automatically: its Indexing API is for job and livestream pages.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { SITE_DIR } = require('./paths.cjs');

const SITE = process.env.GSC_SITE || 'https://www.loveandlayover.in/';
const URLS = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://www.loveandlayover.in/', 'https://www.loveandlayover.in/about.html', 'https://www.loveandlayover.in/videos.html',
  'https://www.loveandlayover.in/links.html', 'https://www.loveandlayover.in/blog.html', 'https://www.loveandlayover.in/singapore-news.html',
];

const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
async function token() {
  let raw = (process.env.GSC_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) throw new Error('GSC_SERVICE_ACCOUNT_JSON is not set');
  if (!raw.startsWith('{')) raw = Buffer.from(raw, 'base64').toString('utf8');
  const k = JSON.parse(raw); k.private_key = k.private_key.replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = b64url(crypto.createSign('RSA-SHA256').update(`${head}.${claims}`).sign(k.private_key));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${sig}` }) });
  const j = await r.json(); if (!j.access_token) throw new Error('token: ' + JSON.stringify(j).slice(0, 200)); return j.access_token;
}

// Guides and tools first: they bring the clicks. Hubs next, destinations last.
const rank = (p) => (p.startsWith('/blog/') || /calculator|planner|finder|checker|by-job/.test(p) ? 0 : p.startsWith('/destinations/') ? 2 : 1);
const LIMIT = 10;   // Google allows about 10 requests a day

// pages: [{ path, state, crawled: 'YYYY-MM-DD' or '', modified: 'YYYY-MM-DD' or '' }]
function pick(pages) {
  const indexed = pages.filter((p) => /indexed/i.test(p.state) && !/not indexed/i.test(p.state));
  const waiting = pages.filter((p) => /^(URL is unknown to Google|Discovered - currently not indexed)$/.test(p.state));
  const declined = pages.filter((p) => /^Crawled - currently not indexed$/.test(p.state));
  const other = pages.filter((p) => ![indexed, waiting, declined].some((l) => l.includes(p)));
  const newestFirst = (a, b) => rank(a.path) - rank(b.path) || b.modified.localeCompare(a.modified) || a.path.localeCompare(b.path);
  // Indexed, but Google last looked before the page's latest update
  const outdated = indexed.filter((p) => p.crawled && p.modified && p.crawled < p.modified).sort(newestFirst);
  waiting.sort(newestFirst);
  const request = [...waiting, ...outdated.filter((p) => rank(p.path) === 0)].slice(0, LIMIT);
  return { indexed, waiting, declined, outdated, other, request };
}

async function missing(H) {
  const base = SITE.replace(/\/$/, '');
  const urls = [...fs.readFileSync(path.join(SITE_DIR, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const modified = (u) => {
    const f = path.join(SITE_DIR, u.slice(base.length + 1) || 'index.html');
    const file = f.endsWith(path.sep) || u.endsWith('/') ? path.join(SITE_DIR, u.slice(base.length + 1), 'index.html') : f;
    return ((fs.readFileSync(file, 'utf8').match(/"dateModified":\s*"(\d{4}-\d{2}-\d{2})/) || [])[1]) || '';
  };
  const pages = [];
  const queue = [...urls];
  const ask = async (url) => {
    const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { method: 'POST', headers: H, body: JSON.stringify({ inspectionUrl: url, siteUrl: SITE, languageCode: 'en' }), signal: AbortSignal.timeout(45000) });
    const j = await r.json();
    if (!r.ok) throw new Error(`${r.status} ${(j.error || {}).message || ''}`);
    return j.inspectionResult.indexStatusResult || {};
  };
  await Promise.all(Array.from({ length: 20 }, async () => {
    for (let url; (url = queue.shift());) {
      let s;
      try { s = await ask(url).catch(() => ask(url)); } catch (e) { s = { coverageState: `could not check (${e.message.slice(0, 80)})` }; }
      pages.push({ path: url.slice(base.length), state: s.coverageState || 'no answer', crawled: (s.lastCrawlTime || '').slice(0, 10), modified: modified(url) });
    }
  }));
  const r = pick(pages);
  const list = (l) => l.map((p) => `  ${p.path}`).join('\n');
  console.log(`${pages.length} pages: ${r.indexed.length} indexed, ${r.waiting.length} waiting, ${r.declined.length} visited but not indexed, ${r.other.length} other`);
  console.log(`\nREQUEST THESE (best first)\n${r.request.map((p) => base + p.path).join('\n') || 'nothing this week'}`);
  if (r.waiting.length) console.log(`\nAll waiting (Google hasn't visited)\n${list(r.waiting)}`);
  if (r.declined.length) console.log(`\nVisited but not indexed (asking again rarely helps; improve or link to these)\n${list(r.declined)}`);
  if (r.outdated.length) console.log(`\nIndexed, but updated since Google's last visit: ${r.outdated.length}`);
  if (r.other.length) console.log(`\nOther\n${r.other.map((p) => `  ${p.path}: ${p.state}`).join('\n')}`);
}

module.exports = { pick };

if (require.main === module) (async () => {
  const tok = await token(), H = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' };
  if (process.argv.includes('--missing')) return missing(H);
  for (const url of URLS) {
    const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { method: 'POST', headers: H, body: JSON.stringify({ inspectionUrl: url, siteUrl: SITE, languageCode: 'en' }) });
    const j = await r.json();
    if (!r.ok) { console.log(url, '->', r.status, JSON.stringify(j.error || j).slice(0, 160)); continue; }
    const s = j.inspectionResult.indexStatusResult || {};
    console.log(`${url.replace('https://www.loveandlayover.in', '') || '/'}\n   ${s.verdict} · ${s.coverageState} · last crawled ${s.lastCrawlTime ? s.lastCrawlTime.slice(0, 10) : 'never'} · canonical ${s.googleCanonical === url ? 'ok' : s.googleCanonical || '?'}`);
  }
  const sm = await (await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/sitemaps`, { headers: H })).json();
  for (const m of sm.sitemap || []) console.log(`sitemap ${m.path.replace('https://www.loveandlayover.in', '')}: submitted ${String(m.lastSubmitted || '').slice(0, 10)}, last read ${String(m.lastDownloaded || '').slice(0, 10)}, ${m.errors || 0} errors, ${m.warnings || 0} warnings`);
  if (!(sm.sitemap || []).length) console.log('no sitemaps submitted:', JSON.stringify(sm).slice(0, 160));
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
