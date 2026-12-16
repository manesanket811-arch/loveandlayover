// Monthly visa and work-pass watch, run by .github/workflows/visa-watch.yml.
// For every destination guide it asks Claude (with web search) whether the visa rules for
// Indian passport holders still match what the guide says, and checks the MOM work-pass
// figures used by the salary calculator. It never edits the site: it opens one GitHub issue
// listing what changed (with official sources and what to edit) and what it couldn't confirm.
//
// Needs ANTHROPIC_API_KEY. GITHUB_TOKEN + GITHUB_REPOSITORY to open the issue (else prints it).
// Optional: ONLY=japan,thailand (check just these guides), FORCE=1 (run even if this
// month's issue exists), VISA_MODEL (default: the cheapest model, to keep the cost low).
const fs = require('fs');
const path = require('path');
const AnthropicModule = require('@anthropic-ai/sdk');
const Anthropic = AnthropicModule.default || AnthropicModule;

const ROOT = path.join(__dirname, '..');
const MODEL = process.env.VISA_MODEL || 'claude-haiku-5-5';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const sgNow = new Date(Date.now() + 8 * 36e5);
const MONTH = `${MONTHS[sgNow.getUTCMonth()]} ${sgNow.getUTCFullYear()}`;
const TITLE = `Visa watch: ${MONTH}`;
// A "changed" finding must cite at least one of these (government, embassy or immigration sites)
const OFFICIAL = /(^|\.)(gov|gob|gouv|go|govt|gv)\.[a-z.]+$|\.gov$|(^|\.)gov\.[a-z]{2}$|mfa|mofa|embassy|emb-|consulate|immigration|imigrasi|evisa|visa\.|\.imi\.gov|ica\.gov|mom\.gov|europa\.eu|admin\.ch|government|ministry/i;

const strip = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const hostOf = (u) => { try { return new URL(u).hostname; } catch { return ''; } };

// What each guide currently says about visas
const HINTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/visa-sources.json'), 'utf8'));
function guides() {
  const only = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
  return fs.readdirSync(path.join(ROOT, 'data/guides')).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/guides', f), 'utf8')))
    .filter((g) => !only.length || only.includes(g.slug))
    .map((g) => {
      const text = strip(JSON.stringify(g.sections).replace(/\\n/g, ' ').replace(/\\"/g, '"'));
      const visa = text.split(/(?<=[.!?])\s+/).filter((s) => /visa|entry|arrival card|passport/i.test(s)).join(' ').slice(0, 900);
      return { slug: g.slug, country: g.country, badge: g.badges.visa, type: g.badges.visaType, text: visa, hints: HINTS[g.slug] || [] };
    });
}

// The MOM figures the salary calculator and posts use (scripts/build-salary-calc.cjs)
function momRules() {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/build-salary-calc.cjs'), 'utf8');
  const block = src.slice(src.indexOf('const RULES = {'), src.indexOf('tax:'));
  return block.replace(/\s+/g, ' ').slice(0, 800);
}

const client = new Anthropic();
const TOOL = { type: 'web_search_20260318', name: 'web_search', max_uses: 3 };

async function ask(system, prompt, maxUses = 3) {
  // Search finds the official page; fetch opens it to read the details (fetch has no per-use fee, only tokens)
  const tools = [{ ...TOOL, max_uses: maxUses }, { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 5, max_content_tokens: 8000 }];
  const messages = [{ role: 'user', content: prompt }];
  let res, container;
  for (let i = 0; i < 5; i++) {
    res = await client.messages.create({ model: MODEL, max_tokens: 4000, system, messages, tools, ...(container ? { container } : {}) });
    if (res.container && res.container.id) container = res.container.id;
    if (res.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: res.content });
  }
  if (res.stop_reason === 'refusal') throw new Error('model declined');
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const cited = res.content.flatMap((b) => (b.type === 'text' && b.citations ? b.citations.map((c) => c.url) : [])).filter(Boolean);
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  if (!json) throw new Error('no JSON in reply: ' + text.slice(0, 120));
  return { data: JSON.parse(json), cited: [...new Set(cited)], searches: (res.usage.server_tool_use || {}).web_search_requests || 0 };
}

const SYSTEM = `You check travel visa rules for Indian passport holders for a travel website, against current official sources.
Use web search, and aim straight for official sources. Good first searches: "<country> embassy New Delhi tourist visa Indian nationals", "<country> immigration department visa Indian passport", or the name of the country's official e-visa portal. Then open the most official result with web_fetch and read what it says.
Never treat Wikipedia, travel blogs, visa agents or news sites as confirmation; use them only as hints of where to look.
Compare what the website says with the current official rules. Only report a change if an official source you found states it.
Ignore wording, style and small differences in approximate prices; report only factual changes (visa needed or not, visa type, e-visa or arrival card introduced or removed, allowed stay, fee changes, dates a rule starts or ends).
Reply with JSON only, no other text:
{"status":"same"|"changed"|"unsure","summary":"one sentence on the current rule","change":"what is now wrong on the website and what it should say (empty if same)","effective":"date a new rule takes effect, if any","sources":["url", "..."]}
Use "same" when an official page you opened agrees with the website (minor wording differences are fine). Use "unsure" only if you could not open any official page or official sources disagree.`;

async function checkGuide(g) {
  const prompt = `Destination: ${g.country}
Website badge: "${g.badge}" (type: ${g.type})
Website text about visas and entry: "${g.text}"
${g.hints.length ? `Official pages to open first with web_fetch: ${g.hints.join(' ')}\n` : ''}Today is ${sgNow.toISOString().slice(0, 10)}. Check the current tourist visa rules for Indian passport holders visiting ${g.country}.`;
  const { data, cited, searches } = await ask(SYSTEM, prompt);
  const sources = [...new Set([...(data.sources || []), ...cited])].filter((u) => /^https?:\/\//.test(u));
  let status = ['same', 'changed', 'unsure'].includes(data.status) ? data.status : 'unsure';
  if (status === 'changed' && !sources.some((u) => OFFICIAL.test(hostOf(u)))) status = 'unsure';  // no official source: don't trust it
  return { ...g, status, summary: data.summary || '', change: data.change || '', effective: data.effective || '', sources, searches };
}

async function checkMom() {
  const system = `You check Singapore Ministry of Manpower (MOM) work pass rules for a website, against mom.gov.sg.
Use web search on mom.gov.sg. Compare each figure the website uses with MOM's current figures, including announced future changes and their dates.
Reply with JSON only: {"items":[{"rule":"name","website":"value the website uses","official":"value on MOM's site","status":"same"|"changed"|"unsure","source":"url"}]}`;
  const prompt = `Website figures (S$ per month): ${momRules()}
ep = Employment Pass minimum [youngest, age 45+] for general (gen) and financial services (fin), now and from 1 January 2027 (y2027); sp = S Pass minimum; dp = Dependant's Pass salary threshold; ltvpParents = salary to sponsor parents on a Long-Term Visit Pass; compassExempt = salary at which COMPASS no longer applies; onePass = ONE Pass salary.`;
  const { data, searches } = await ask(system, prompt, 3);
  const items = (data.items || []).map((i) => ({ ...i, status: i.status === 'changed' && !/mom\.gov\.sg/.test(i.source || '') ? 'unsure' : i.status }));
  return { items, searches };
}

async function github(method, url, body) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${url}`, {
    method, headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`GitHub ${method} ${url}: ${res.status}`);
  return res.json();
}

(async () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set');
  const canPost = process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY;
  if (canPost && !process.env.FORCE && !process.env.ONLY) {
    const existing = (await github('GET', '/issues?state=all&labels=content&per_page=50')).find((i) => i.title === TITLE);
    if (existing) { console.log(`"${TITLE}" already exists (#${existing.number}); nothing to do.`); return; }
  }

  const results = [];
  let searches = 0;
  for (const g of guides()) {
    try { const r = await checkGuide(g); searches += r.searches; results.push(r); console.log(`${r.status.padEnd(7)} ${g.country}`); }
    catch (e) { results.push({ ...g, status: 'error', summary: e.message.slice(0, 150), sources: [] }); console.log(`error   ${g.country}: ${e.message.slice(0, 100)}`); }
  }
  let mom = { items: [] };
  if (!process.env.ONLY) {
    try { mom = await checkMom(); searches += mom.searches; } catch (e) { mom = { items: [], error: e.message.slice(0, 150) }; }
  }

  const changed = results.filter((r) => r.status === 'changed');
  const unsure = results.filter((r) => r.status === 'unsure' || r.status === 'error');
  const same = results.filter((r) => r.status === 'same');
  const momChanged = mom.items.filter((i) => i.status === 'changed');
  const momOther = mom.items.filter((i) => i.status !== 'same' && i.status !== 'changed');
  const src = (list) => list.slice(0, 4).map((u) => `[${hostOf(u)}](${u})`).join(', ') || 'none found';

  const lines = [`Monthly check of the visa rules for Indian passport holders in all ${results.length} destination guides, and the MOM work-pass figures, against official sources. Nothing on the site has been changed.`, ''];
  lines.push(`**Needs an update: ${changed.length + momChanged.length}** · Couldn't confirm: ${unsure.length + momOther.length} · Still correct: ${same.length} guides${mom.items.length ? `, ${mom.items.filter((i) => i.status === 'same').length} MOM figures` : ''}`, '');
  if (changed.length || momChanged.length) {
    lines.push('### Needs an update (confirmed by an official source)', '');
    for (const r of changed) lines.push(`- [ ] **${r.country}** (\`data/guides/${r.slug}.json\`): ${r.change}${r.effective ? ` Effective: ${r.effective}.` : ''} Sources: ${src(r.sources)}`);
    for (const i of momChanged) lines.push(`- [ ] **MOM: ${i.rule}**: site uses ${i.website}, MOM says ${i.official}. Source: ${i.source}. Update \`scripts/build-salary-calc.cjs\` and the posts that quote it.`);
    lines.push('');
  }
  if (unsure.length || momOther.length || mom.error) {
    lines.push("### Couldn't confirm (left as is)", '');
    for (const r of unsure) lines.push(`- ${r.country}: ${r.summary}${r.sources && r.sources.length ? ` (${src(r.sources)})` : ''}`);
    for (const i of momOther) lines.push(`- MOM ${i.rule}: ${i.official || 'not found'}`);
    if (mom.error) lines.push(`- MOM check failed: ${mom.error}`);
    lines.push('');
  }
  lines.push('<details><summary>Still correct</summary>', '', same.map((r) => r.country).join(', ') || 'none', '', '</details>', '');
  lines.push(`Run: ${new Date().toISOString().slice(0, 16)} UTC · model ${MODEL} · ${searches} web searches (about $${(searches / 100).toFixed(2)}). Reply "go" on this issue's items in a Claude session to apply them.`);
  lines.push('', '---', '_Generated by [Claude Code](https://claude.ai/code)_');
  const body = lines.join('\n');

  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${TITLE}\n\n${body}\n`);
  if (!canPost || process.env.ONLY) { console.log('\n' + body); return; }
  const issue = await github('POST', '/issues', { title: TITLE, body, labels: ['content'] });
  if (!changed.length && !momChanged.length) await github('PATCH', `/issues/${issue.number}`, { state: 'closed', state_reason: 'completed' });
  console.log(`opened #${issue.number}${changed.length || momChanged.length ? '' : ' (closed: nothing to change)'}`);
})().catch((e) => { console.error('visa watch failed: ' + e.message); process.exit(1); });
