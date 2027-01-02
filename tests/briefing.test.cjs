// The daily briefing job's rules, tested on sample stories. No API call, no cost.
const test = require('node:test');
const assert = require('node:assert/strict');
const { rejectReason, pickLeads, callApi, NeedsOwner, lastTry, OFFTOPIC, BAD } = require('../scripts/daily-briefing.cjs');

test('off-topic filter drops politics, diplomacy and celebrity stories', () => {
  for (const h of ['PM Wong seeks closer ties with European leaders at G20 summit in Miami',
    'Skims to open its first South-east Asian store at ION Orchard in 2027',
    'Singapore and Japan sign bilateral agreement during state visit',
    'K-pop star spotted at Marina Bay Sands']) assert.ok(OFFTOPIC.test(h), `drops: ${h}`);
});

test('off-topic filter keeps practical stories', () => {
  for (const h of ['Changi Airport data breach: passport details of 1.7 million passengers stolen',
    'CPF changes from January: what you need to know', 'MRT fares to rise from December',
    'Parliament passes new law on e-scooters', 'New Sungei Bedok MRT station on the TEL opens on 26 December',
    'Employment Pass minimum salary to rise in 2027']) assert.ok(!OFFTOPIC.test(h), `keeps: ${h}`);
});

test('crime and court stories are filtered out', () => {
  for (const h of ['Man jailed for 3 years for scam', 'Woman charged with murder', 'Driver convicted of drink driving'])
    assert.ok(BAD.test(h), `drops: ${h}`);
});

test('the most useful stories are read first, not just the newest', () => {
  const at = (h) => new Date(Date.UTC(2027, 0, 1, h)), s = (title, h, link = title) => ({ title, link, date: at(h) });
  const r = pickLeads([s('How much screen time is too much for seniors?', 22), s('Visitors to Johor submit Malaysia Digital Arrival Card online amid app glitches', 2),
    s('Man jailed for scam', 20), s('CPF changes from January', 5), s('Old visa story', 0), s('Done MRT story', 9, 'done')], new Set(['done']), at(1));
  assert.deepEqual(r.map((x) => x.title), ['Visitors to Johor submit Malaysia Digital Arrival Card online amid app glitches', 'CPF changes from January', 'How much screen time is too much for seniors?']);
});

test('a short outage is waited out; no credit or a wrong key is reported at once', async () => {
  const reply = (status, text = '') => ({ ok: status === 200, status, text: async () => text, json: async () => ({ fine: true }) });
  const run = async (answers) => { let n = 0; const waited = [];
    const r = await callApi({}, { send: async () => { const a = answers[Math.min(n++, answers.length - 1)]; if (a instanceof Error) throw a; return a; }, pause: async (ms) => waited.push(ms) }).catch((e) => e);
    return { r, n, waited }; };
  let t = await run([reply(529, 'overloaded'), new Error('fetch failed'), reply(200)]);
  assert.deepEqual([t.r, t.n, t.waited.length], [{ fine: true }, 3, 2]);
  t = await run([reply(500, 'down')]); assert.ok(t.r instanceof Error && !(t.r instanceof NeedsOwner)); assert.equal(t.n, 4);
  for (const a of [reply(400, 'Your credit balance is too low'), reply(401, 'invalid x-api-key')]) { t = await run([a]); assert.ok(t.r instanceof NeedsOwner); assert.equal(t.n, 1); }
  t = await run([reply(400, 'bad request')]); assert.ok(t.r instanceof Error); assert.equal(t.n, 1);
});

test('the clock tries again later only while the briefing is missing, and only the last try alerts', async () => {
  const { dueJobs, briefingDone } = require('../api/clock.mjs');
  const at = (h) => new Date(Date.UTC(2027, 0, 6, h, 17));
  assert.deepEqual([...Array(24).keys()].filter((h) => dueJobs(at(h)).includes('daily-briefing.yml')), [0, 2, 4, 6]);
  let asked; assert.equal(await briefingDone(at(2), async (u) => { asked = u; return { status: 200 }; }), true); assert.match(asked, /news-daily\/2027-01-06\.json$/);
  assert.equal(await briefingDone(at(2), async () => ({ status: 404 })), false);
  assert.equal(await briefingDone(at(2), async () => { throw new Error('down'); }), false);
  const was = process.env.GITHUB_ACTIONS; process.env.GITHUB_ACTIONS = 'true';
  assert.deepEqual([0, 2, 4, 6].map((h) => lastTry(at(h), 'workflow_dispatch')), [false, false, false, true]); assert.equal(lastTry(at(1), 'schedule'), true);
  if (was === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = was;
});

test('item checks', async (t) => {
  const url = 'https://www.channelnewsasia.com/singapore/example-123';
  const read = new Map([[url, { source: 'CNA' }]]);
  const good = { topic: 'Transport', headline: 'New MRT station opens on 26 December', summary: 'A new station opens on the Thomson-East Coast Line. Expect crowds on the first weekend.', source: 'CNA', url, why: 'Changes how readers in the east get to work.' };
  const cases = [
    ['a good item is kept', {}, null],
    ['link not from an article that was read', { url: 'https://example.com/x' }, 'url not from an article read'],
    ['topic not on the list', { topic: 'Politics' }, 'bad topic'],
    ['headline over 90 characters', { headline: 'x'.repeat(91) }, 'headline too long'],
    ['em dash in the summary', { summary: 'A new station opens — expect crowds.' }, 'dash in text'],
    ['en dash in the headline', { headline: 'Station opens – details' }, 'dash in text'],
    ['no practical reason', { why: '' }, 'no practical reason given'],
    ['off-topic headline', { headline: 'PM Wong attends G20 summit' }, 'off-topic (politics, diplomacy or celebrity)'],
  ];
  for (const [name, change, want] of cases) await t.test(name, () => assert.equal(rejectReason({ ...good, ...change }, read, new Set()), want));
  await t.test('already published today', () => assert.equal(rejectReason(good, read, new Set([url])), 'already published'));
});
