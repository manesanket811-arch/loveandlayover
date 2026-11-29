// Ask Google Search Console how it currently sees key pages: last crawl date, index
// status and the canonical it chose (URL Inspection API, read-only), plus the sitemap
// status. Uses the same GSC_SERVICE_ACCOUNT_JSON key as gsc-report.cjs. Prints only.
// Usage: node scripts/gsc-inspect.cjs [url ...]   (defaults to the main pages)
const crypto = require('crypto');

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

(async () => {
  const tok = await token(), H = { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' };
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
