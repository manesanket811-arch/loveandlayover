// Daily Singapore briefing, written by a model and run from GitHub Actions every morning.
// 1. Reads the public RSS feeds of Singapore outlets (last ~30 hours).
// 2. Opens the most useful-looking stories first, until 10 could actually be read. (Some outlets refuse
//    GitHub's machines; those stories are skipped and no longer use up a place.)
// 3. Asks the Anthropic API to write 3-5 items from that text, in our style. If too few pass the checks,
//    asks once more and says what was wrong. On a quiet news day 2 good items are enough.
// 4. Checks every item (real link from the articles read, allowed topic, no em dashes,
//    short headline). Writes data/news-daily/<date>.json, or writes nothing.
// When something goes wrong (issue #67): a short outage is waited out and tried again here. If that isn't enough,
// the next start of the day tries afresh (api/clock.mjs: 8:17, 10:17, 12:17 and 2:17 PM Singapore time), and until
// the last one the job only leaves a warning. It fails, and GitHub emails the owner, when the last try fails too or
// when only the owner can fix it (no credit, wrong key). The site keeps showing the latest briefing meanwhile.
// Needs ANTHROPIC_API_KEY (repo secret). Optional: BRIEFING_MODEL.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { REPO, SITE_DIR } = require('./paths.cjs');
const { score } = require('./news-candidates.cjs');
const READ = 10, TRY = 30, MIN = 2;   // articles to read, stories to try, fewest items worth publishing

const DIR = path.join(REPO, 'data', 'news-daily');
const MODEL = process.env.BRIEFING_MODEL || 'claude-haiku-5-5';   // cheapest model: keeps the daily cost to a few cents
const TOPICS = ['Visas & passes', 'Transport', 'Events', 'Jobs & money', 'Travel', 'Rules', 'Singapore'];
const FEEDS = [
  ['CNA', 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=10416'],
  ['The Straits Times', 'https://www.straitstimes.com/news/singapore/rss.xml'],
  ['Mothership', 'https://mothership.sg/feed/'],
  ['The Business Times', 'https://www.businesstimes.com.sg/rss/singapore'],
];
const BAD = /\bcourt|jail|sentenc|charged|accused|murder|molest|remanded|trial|convicted|obituary|dies\b|died\b|stabb|assault|drug|sexual|voyeur/i;
// Politics, diplomacy and celebrity stories rarely change anything practical for our readers
const OFFTOPIC = /\bG20\b|summit|bilateral|state visit|diplomat|foreign minister|prime minister .*(meets|visit|talks)|\bPM \w+ (meets|seeks|visits|says)|election|opposition|parliament(ary)? debate|celebrity|k-pop|kardashian|skims/i;

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const sgDate = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
const decode = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
  .replace(/&#8217;|&rsquo;|&#039;|&#39;/g, '’').replace(/&#8216;|&lsquo;/g, '‘').replace(/&#822[01];|&[lr]dquo;/g, '"')
  .replace(/&#8211;|&ndash;/g, '–').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#\d+;/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? decode(m[1]) : ''; };

// curl rather than fetch(): some outlets block Node's built-in client but allow curl.
const get = (url) => new Promise((ok, fail) => execFile('curl', ['-sSL', '--max-time', '25', '-A', 'Mozilla/5.0 (compatible; LoveAndLayoversNews/1.0)', '-w', '\n%{http_code}', url],
  { maxBuffer: 8e6 }, (err, out) => { if (err) return fail(err); const i = out.lastIndexOf('\n'); const code = out.slice(i + 1); code === '200' ? ok(out.slice(0, i)) : fail(new Error(`HTTP ${code}`)); }));

async function feed([name, url]) {
  try {
    const xml = await get(url).catch(() => wait(5000).then(() => get(url)));
    return [...xml.matchAll(/<item\b[\s\S]*?<\/item>/g)].map(([it]) => ({
      source: name, title: tag(it, 'title'), link: tag(it, 'link'), date: new Date(tag(it, 'pubDate') || tag(it, 'dc:date')),
      about: tag(it, 'description').slice(0, 300),
    }));
  } catch (e) { console.error(`! feed ${name}: ${e.message.split('\n')[0]}`); return []; }
}

// The readable text of an article: its paragraphs, without scripts, menus or captions.
async function articleText(url) {
  try {
    const html = (await get(url)).replace(/<(script|style|noscript|figure)[\s\S]*?<\/\1>/gi, '');
    const paras = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m => decode(m[1])).filter(p => p.length > 60);
    return paras.join('\n').slice(0, 2500);   // enough for the facts; keeps the input small
  } catch (e) { return ''; }
}

const SYSTEM = `You write the daily "Singapore briefing" for Love and Layovers, a site for Indians living in, moving to or visiting Singapore.
Use ONLY facts stated in the article text you are given. Never invent numbers, dates, names or quotes. Never copy sentences; write in your own words.
Plain, friendly British English. No em dashes (—) and no en dashes. Each summary is 2 or 3 sentences, and where relevant one practical line for Indian readers.
You MUST return between 3 and 5 items, choosing the most useful stories for Indian readers. Skip crime, court cases, celebrity and brand launches, diplomacy, summits and politics. Only include a story if it changes something practical for someone living in, moving to or visiting Singapore (costs, jobs, visas, transport, rules, safety, events, travel). For each item add a field "why" with one short reason it matters to Indian readers in Singapore.
Topics must be one of: ${TOPICS.map(t => `"${t}"`).join(', ')}.
Headline: our own words, short, at most 75 characters. It must not claim more than the article: write "record", "first" or "highest" only if the article says exactly that, and keep any limit it gives (for example "highest since 2020" is not a record).
Reply with JSON only, no other text, in this shape:
{"items":[{"topic":"...","headline":"...","summary":"...","source":"outlet name","url":"exact article url from the list","why":"..."}]}`;

class BadReply extends Error {}     // the reply can't be used: ask again (up to 3 tries in all)
class NeedsOwner extends Error {}   // trying again won't help: no credit, wrong key

// Busy, down or unreachable: wait and try again, up to 4 tries over about 3 minutes.
async function callApi(body, { send = fetch, pause = wait, waits = [15e3, 45e3, 120e3] } = {}) {
  for (let i = 0; ; i++) {
    let problem;
    try {
      const res = await send('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(120e3),
      });
      if (res.ok) return await res.json();
      const text = (await res.text()).slice(0, 200);
      problem = `Anthropic API ${res.status}: ${text}`;
      if (res.status === 401 || res.status === 403 || /credit balance|billing/i.test(text)) throw new NeedsOwner(problem);
      if (res.status !== 408 && res.status !== 429 && res.status < 500) throw new Error(problem);
    } catch (e) { if (problem) { if (e.message === problem) throw e; } else problem = `Anthropic API can't be reached: ${e.message}`; }
    if (i >= waits.length) throw new Error(problem);
    console.log(`${problem.slice(0, 120)}; trying again in ${waits[i] / 1000} seconds`);
    await pause(waits[i]);
  }
}

// Is a failure now worth an alert? Not while another try is still to come today.
// GitHub's own late schedule always alerts: if the clock has stopped, it is the only try.
const lastTry = (now, event) => event === 'schedule' || !process.env.GITHUB_ACTIONS || now.getUTCHours() >= 6;

async function writeItems(articles, note = '') {
  const body = {
    model: MODEL, max_tokens: 2500, system: SYSTEM,
    messages: [{ role: 'user', content: 'Articles (JSON):\n' + JSON.stringify(articles.map(a => ({ url: a.url, source: a.source, title: a.title, text: a.text }))) + note }],
  };
  const data = await callApi(body);
  const text = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  if (!json) throw new BadReply(`model reply had no JSON (stop_reason ${data.stop_reason}): ${text.slice(0, 200)}`);
  try { return JSON.parse(json).items || []; }
  catch (e) { throw new BadReply(`reply was not valid JSON (${e.message})`); }
}

async function writeItemsWithRetry(articles, note) {
  for (let attempt = 1; ; attempt++) {
    try { return await writeItems(articles, note); }
    catch (e) {
      if (!(e instanceof BadReply) || attempt >= 3) throw e;
      console.log(`attempt ${attempt}: ${e.message}; trying again`);
    }
  }
}

function relatedOk(r) { return r && /^\/[\w\-/.]+\.html$/.test(r) && fs.existsSync(path.join(SITE_DIR, r)); }

// Why a drafted item must be dropped (null = keep). Exported for tests/briefing.test.cjs.
function rejectReason(it, readUrls, haveUrls) {
  return !readUrls.has(it.url) ? 'url not from an article read'
    : !TOPICS.includes(it.topic) ? 'bad topic'
    : !it.headline || it.headline.length > 90 ? 'headline too long'
    : !it.summary || /[—–]/.test(it.summary + it.headline) ? 'dash in text'
    : haveUrls.has(it.url) ? 'already published'
    : !it.why || it.why.trim().length < 10 ? 'no practical reason given'
    : OFFTOPIC.test(it.headline) ? 'off-topic (politics, diplomacy or celebrity)'
    : null;
}

// The most useful stories first, then the newest. Court, crime and politics stories are left out.
const pickLeads = (stories, haveUrls, cutoff) => stories
  .filter(s => s.title && s.link && s.date > cutoff && !BAD.test(s.title) && !OFFTOPIC.test(s.title) && !haveUrls.has(s.link))
  .map(s => ({ ...s, score: 2 * score(s.title) + score(s.about || '') }))
  .sort((a, b) => b.score - a.score || b.date - a.date).slice(0, TRY);

module.exports = { rejectReason, pickLeads, callApi, NeedsOwner, lastTry, OFFTOPIC, BAD, TOPICS };
if (require.main !== module) return;

(async () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new NeedsOwner('ANTHROPIC_API_KEY is not set (add it as a repository secret)');
  const today = sgDate();
  const file = path.join(DIR, today + '.json');
  const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { date: today, items: [] };
  // Started twice (the clock and GitHub's late backup schedule)? Today's briefing is already done.
  if (existing.items.length >= MIN && !process.env.FORCE) { console.log(`today's briefing already has ${existing.items.length} items; nothing to do`); return; }
  const haveUrls = new Set(existing.items.map(i => i.url));

  // 1. Leads: last ~30 hours
  const cutoff = Date.now() - 30 * 36e5;
  const leads = pickLeads((await Promise.all(FEEDS.map(feed))).flat(), haveUrls, cutoff);
  console.log(`leads: ${leads.length}`);

  // 2. Read each article; drop any we cannot read (we never publish from headlines alone)
  const articles = [];
  for (const l of leads) {
    if (articles.length >= READ) break;
    const text = await articleText(l.link);
    if (text.length >= 300) articles.push({ url: l.link, source: l.source, title: l.title, text });
    else console.log(`unreadable, skipped: ${l.link}`);
  }
  console.log(`readable articles: ${articles.length}`);
  if (articles.length < 3) throw new Error('fewer than 3 readable articles today; nothing written');

  // 3. Draft, then check every item
  const readUrls = new Map(articles.map(a => [a.url, a]));
  let kept = [], note = '';
  for (let round = 1; round <= 2; round++) {
    const drafted = await writeItemsWithRetry(articles, note), dropped = [], good = [];
    console.log(`drafted: ${drafted.length} items`);
    for (const it of drafted) {
      const why = rejectReason(it, readUrls, haveUrls);
      if (why) { console.log(`dropped (${why}): ${it.headline}`); dropped.push(`"${it.headline}": ${why}`); continue; }
      const out = { topic: it.topic, headline: it.headline.trim(), summary: it.summary.trim(), source: it.source || readUrls.get(it.url).source, url: it.url };
      if (relatedOk(it.related)) out.related = it.related;
      good.push(out);
    }
    if (good.length > kept.length) kept = good;
    if (kept.length >= 3) break;
    note = `\n\nA first try gave only ${good.length} usable items.${dropped.length ? ` Rejected: ${dropped.join('; ')}.` : ''} Look again and return 3 to 5 items that follow every rule. Return fewer only if the other articles really have nothing practical in them.`;
  }
  if (kept.length < MIN) throw new Error(`only ${kept.length} items passed checks; nothing written`);

  // 4. Write (keep earlier items from today, cap at 6 new) and tidy old files
  const items = [...existing.items, ...kept.slice(0, 6)];
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ date: today, items }, null, 2) + '\n');
  const cutDay = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  for (const f of fs.readdirSync(DIR)) if (/^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) < cutDay) fs.unlinkSync(path.join(DIR, f));
  console.log(`wrote ${path.relative(REPO, file)} with ${items.length} items`);
})().catch(e => {
  console.error('briefing failed: ' + e.message);
  if (!(e instanceof NeedsOwner) && !lastTry(new Date(), process.env.GITHUB_EVENT_NAME)) { console.log('::warning::No briefing yet: ' + e.message.replace(/\s+/g, ' ') + '. The next try today starts by itself.'); return; }
  process.exit(1);
});
