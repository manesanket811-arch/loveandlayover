// The daily briefing job's rules, tested on sample stories. No API call, no cost.
const test = require('node:test');
const assert = require('node:assert/strict');
const { rejectReason, OFFTOPIC, BAD } = require('../scripts/daily-briefing.cjs');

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
