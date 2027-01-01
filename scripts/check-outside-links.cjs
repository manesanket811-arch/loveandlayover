// Opens every link from our pages to other websites and looks for three things: the page is gone, the
// website's name no longer exists or sends people to a different website, or the page was taken over
// (betting, adult or "domain for sale" text). Started after an official-looking site turned into a betting page.
// Runs on the 1st of each month in .github/workflows/stale-content.yml. Keeps one issue (TITLE): opened or
// updated when something is wrong, closed when all is well. Never edits the site.
// By hand: node scripts/check-outside-links.cjs   (prints the result, opens no issue)
const fs = require('fs');
const path = require('path');
const { SITE_DIR } = require('./paths.cjs');

const TITLE = 'Links to other websites that need a look';
const LIMIT = 150e3;   // stop after this long; what is left is counted as not checked
// Checked twice a week by check-site.cjs (partners), or never open for a script
const SKIP = /(^|\.)(klook\.com|wise\.com|wa\.me|whatsapp\.com|instagram\.com|google\.com|goo\.gl|facebook\.com|twitter\.com|x\.com|creativecommons\.org)$/;
const SHORT = /(^|\.)(go\.gov\.sg|calendar\.app\.google|bit\.ly)$/;   // short links are meant to lead somewhere else
const OFFICIAL = /\.(gov|nic|edu|ac)(\.[a-z]{2})?$|\.gov\.[a-z]{2}$|\.go\.[a-z]{2}$/;
const BAD = /\b(casinos?|bett?ing|sportsbooks?|online slots?|slot gacor|judi|togel|escorts?|viagra|porn|xxx)\b/gi;
const PARKED = /\b(domain (name )?(is )?for sale|buy this domain|this domain (is|may be) (available|for sale))\b/i;

const hostOf = (u) => new URL(u).hostname.replace(/^www\./, '');
// the part of a name one owner controls: new-delhi.mfa.gov.sg → mfa.gov.sg, m.klook.com → klook.com
const owner = (u) => { const p = hostOf(u).split('.'); return p.slice(/^(com|co|gov|edu|org|net|ac|go|nic)$/.test(p[p.length - 2]) ? -3 : -2).join('.'); };
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');

// every outside link → the pages it is on
function collect(dir = SITE_DIR) {
  const links = new Map();
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.html')) for (const m of fs.readFileSync(p, 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '').matchAll(/<a\b[^>]*?\shref="(https?:\/\/[^"]+)"/g)) {
        const u = decode(m[1]).split('#')[0];
        try { if (hostOf(u).endsWith('loveandlayover.in') || SKIP.test(hostOf(u))) continue; } catch { continue; }
        if (!links.has(u)) links.set(u, new Set());
        links.get(u).add('/' + path.relative(dir, p).split(path.sep).join('/'));
      }
    }
  })(dir);
  return links;
}

// what one answer means: { bad: 'reason' }, { unsure: true } when the site refuses scripts or is slow, or {}
function judge(url, { status, finalUrl, html = '', noSuchSite }) {
  if (noSuchSite) return { bad: 'The website no longer exists' };
  if (status === 404 || status === 410) return { bad: 'Page not found' };
  if (status !== 200) return { unsure: true };
  const title = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
  const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  if (!OFFICIAL.test(hostOf(finalUrl || url))) {
    if (PARKED.test(title) || (text.length < 5000 && PARKED.test(text))) return { bad: 'The website is for sale' };
    if (title.match(BAD) || (text.match(BAD) || []).filter((w) => !/^casinos?$/i.test(w)).length >= 6) return { bad: 'Shows betting or adult text. It may have been hacked' };
  }
  if (finalUrl && owner(finalUrl) !== owner(url) && !SHORT.test(hostOf(url))) return { bad: `Now leads to another website: ${hostOf(finalUrl)}` };
  if (/^(error )?404\b|page (was )?not found/i.test(title)) return { bad: 'Page not found' };
  return {};
}

async function open(url, ms = 15000) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
    const type = r.headers.get('content-type') || '';
    if (/json/.test(type)) return { status: r.status, finalUrl: r.url, json: await r.json().catch(() => null) };
    return { status: r.status, finalUrl: r.url, html: /html/.test(type) ? (await r.text()).slice(0, 2e6) : '' };
  } catch (e) { return { status: 0, noSuchSite: !!(e.cause && e.cause.code === 'ENOTFOUND') }; }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ytId = (u) => (u.match(/youtu(?:be\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|\.be\/)([\w-]{11})/) || [])[1];

async function check(links) {
  const end = Date.now() + LIMIT, bad = [], unsure = [], hosts = new Map();
  const add = (k, v) => { if (!hosts.has(k)) hosts.set(k, []); hosts.get(k).push(v); };
  let yt = 0;
  for (const u of links.keys()) add(ytId(u) ? `youtube${yt++ % 5}` : /commons\.wikimedia\.org\/wiki\/File:/.test(u) ? 'commons' : hostOf(u), u);
  const note = (u, r) => { if (r.bad) bad.push({ url: u, why: r.bad, pages: [...links.get(u)] }); else if (r.unsure) unsure.push(u); };

  const jobs = [...hosts].sort((a, b) => b[1].length - a[1].length).map(([host, urls]) => async () => {
    if (host === 'commons') {
      // 50 photo pages per question (the most allowed), slowly; stop as soon as Wikimedia says it is too much
      for (let i = 0; i < urls.length; i += 50) {
        const part = urls.slice(i, i + 50), name = (u) => decodeURIComponent(u.split('/wiki/')[1]).replace(/_/g, ' ');
        const r = await open('https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=' + encodeURIComponent(part.map(name).join('|')));
        const d = r.status === 200 && r.json;
        if (!d || !d.query) { unsure.push(...urls.slice(i)); return; }
        const gone = new Set(Object.values(d.query.pages).filter((p) => 'missing' in p).map((p) => p.title));
        part.forEach((u) => note(u, gone.has(name(u)) ? { bad: 'Photo page not found' } : {}));
        if (i + 50 < urls.length) await wait(10000);
      }
      return;
    }
    for (const u of urls) {
      if (Date.now() > end) { unsure.push(u); continue; }
      const id = ytId(u);
      if (id) {
        const r = await open('https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=' + id);
        note(u, [400, 401, 403, 404].includes(r.status) ? { bad: 'Video removed, private or not allowed on websites' } : r.status === 200 ? {} : { unsure: true });
        continue;
      }
      let r = judge(u, await open(u));
      if (r.bad) { await wait(3000); r = judge(u, await open(u)); }   // look twice before raising an alarm
      note(u, r); await wait(300);
    }
  });
  await Promise.all(Array.from({ length: 24 }, async () => { while (jobs.length) await jobs.shift()(); }));
  return { bad, unsure };
}

function report({ bad, unsure }, total, date) {
  const sites = Object.entries(unsure.reduce((n, u) => ({ ...n, [hostOf(u)]: (n[hostOf(u)] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([h, n]) => (n > 1 ? `${h} (${n})` : h));
  const few = (p) => p.slice(0, 3).map((x) => '`' + x + '`').join(', ') + (p.length > 3 ? ` and ${p.length - 3} more` : '');
  return [`Monthly check of ${total} links from our pages to other websites. Last run: ${date}. Nothing on the site has been changed.`, '',
    ...(bad.length ? ['### Needs a look', '', ...bad.map((b) => `- [ ] **${b.why}**: ${b.url.replace(/^https?:\/\//, '').slice(0, 140)} (on ${few(b.pages)})`), ''] : ['No problems found.', '']),
    `${unsure.length} links couldn't be checked, because the website refuses scripts or was too slow${sites.length ? ': ' + sites.join(', ') : ''}. Partner links are checked twice a week by the site health job.`,
    '', 'Related: #153', '', '---', '_Generated by [Claude Code](https://claude.ai/code)_'].join('\n');
}

async function github(method, url, body) {
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${url}`, { method, headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error(`GitHub ${method} ${url}: ${r.status}`);
  return r.json();
}

module.exports = { collect, judge, report, owner };

if (require.main === module) (async () => {
  const links = collect(), res = await check(links);
  const body = report(res, links.size, new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Singapore', day: 'numeric', month: 'long', year: 'numeric' }));
  console.log(body);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, body + '\n');
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY) return;
  const old = (await github('GET', '/issues?state=all&labels=automation&creator=github-actions%5Bbot%5D&per_page=100')).find((i) => i.title === TITLE);
  if (res.bad.length) {
    if (old) await github('PATCH', `/issues/${old.number}`, { state: 'open', body });
    else await github('POST', '/issues', { title: TITLE, body, labels: ['automation', 'bug', 'seo'] });
  } else if (old && old.state === 'open') await github('PATCH', `/issues/${old.number}`, { state: 'closed', state_reason: 'completed', body });
})().catch((e) => { console.error('Link check failed: ' + e.message); process.exit(1); });
