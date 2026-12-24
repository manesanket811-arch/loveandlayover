// The site chat helper (issue #124): real questions must reach the right answer or guide,
// and nonsense must get an honest "not found".
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { SITE_DIR } = require('../scripts/paths.cjs');
const chat = require('../src/js/chat.js');
const file = path.join(SITE_DIR, 'chat-index.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const ix = chat.prepare(data);

const ANSWERS = [
  ['how much is singapore visa', /visa cost/i],
  ['visa for jb', /need a visa for a Johor Bahru/i],
  ['can my wife work on dp', /work in Singapore on a Dependant/i],
  ['ep minimum salary 2027', /minimum salary for an Employment Pass in 2027/i],
  ['can i bring khus khus', /khus khus/i],
  ['nurse salary', /nurse/i],
  ['maid cost', /helper/i],
  ['singapre visa', /visa/i],
  ['upi in singapore', /UPI/],
  ['send money to india', /send money/i],
  ['सिंगापुर वीज़ा की फ़ीस', /वीज़ा की फ़ीस/],
];
for (const [q, want] of ANSWERS) test(`answers: ${q}`, () => {
  const r = chat.match(ix, q);
  assert.ok(r.answer, 'no answer found');
  assert.match(r.answer.q, want);
});
const PAGES = [
  ['rts link ticket price', /rts-link/],
  ['changi layover 8 hours', /layover/],
  ['grocery price milk', /grocery-prices/],
  ['tax on 6000 salary', /income-tax/],
  ['is dubai safe', /dubai/],
];
for (const [q, want] of PAGES) test(`finds the guide: ${q}`, () => {
  const r = chat.match(ix, q), all = r.pages.map((p) => p.u).concat(r.answer ? r.answer.p.u : []);
  assert.ok(all.some((u) => want.test(u)), all.join(', ') || 'nothing found');
});
for (const q of ['pizza recipe', 'cake baking oven', 'asdf qwerty zxcv', '???', 'the and of']) test(`says it found nothing: ${q}`, () => {
  const r = chat.match(ix, q);
  assert.equal(r.answer, null); assert.equal(r.pages.length, 0);
});
test('every page in the chat index exists, and the file stays small', () => {
  for (const p of data.p) assert.ok(fs.existsSync(path.join(SITE_DIR, p[0].endsWith('/') ? `${p[0]}index.html` : p[0])), p[0]);
  assert.ok(data.q.length > 500, `only ${data.q.length} questions`);
  assert.ok(fs.statSync(file).size < 450 * 1024, 'chat-index.json is over 450 KB');
});
test('answers are plain text', () => { for (const q of data.q) assert.doesNotMatch(q[2], /<[a-z/]|\{\{/i, q[1]); });
