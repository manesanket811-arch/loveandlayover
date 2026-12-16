// Privacy and safety: the repository is public, so no keys, tokens or Search Console data may be
// committed. Also checks scheduled jobs aren't set on the hour (GitHub drops many of those).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
const TEXT = /\.(html|js|cjs|mjs|json|md|yml|yaml|css|txt|xml|toml|sh|env|csv)$|^\.[a-z]+$/i;
// Built from pieces so this file doesn't match itself
const SECRETS = [
  ['Anthropic API key', new RegExp('sk-' + 'ant-[A-Za-z0-9_-]{20,}')],
  ['GitHub token', new RegExp('gh' + 'p_[A-Za-z0-9]{30,}|github' + '_pat_[A-Za-z0-9_]{30,}')],
  ['AWS access key', new RegExp('AK' + 'IA[0-9A-Z]{16}')],
  ['private key', new RegExp('-----BEGIN (RSA |EC |OPENSSH )?PRIV' + 'ATE KEY-----')],
  ['Slack token', new RegExp('xox' + '[bpas]-[A-Za-z0-9-]{10,}')],
];

test('no keys or tokens in the repository', () => {
  const found = [];
  for (const f of tracked) {
    if (!TEXT.test(path.basename(f))) continue;
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p) || fs.statSync(p).size > 3e6) continue;
    const s = fs.readFileSync(p, 'utf8');
    for (const [name, re] of SECRETS) if (re.test(s)) found.push(`${f}: looks like a ${name}`);
  }
  assert.deepEqual(found, []);
});

test('no Search Console data in the repository', () => {
  const files = tracked.filter((f) => /(gsc|search-?console)[^/]*\.(json|csv)$/i.test(f));
  assert.deepEqual(files, [], 'Search Console export files');
  const withNumbers = tracked.filter((f) => /^(data|site)\/.*\.json$/.test(f)).filter((f) => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    return /"clicks"\s*:\s*\d/.test(s) && /"impressions"\s*:\s*\d/.test(s);
  });
  assert.deepEqual(withNumbers, [], 'files with clicks and impressions numbers');
});

test('scheduled jobs are not set on the hour', () => {
  const dir = path.join(ROOT, '.github/workflows');
  const onHour = [];
  for (const f of fs.readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    for (const [, cron] of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/cron:\s*'([^']+)'/g)) {
      const minute = cron.trim().split(/\s+/)[0];
      if (minute === '0' || minute === '*' || minute.startsWith('*/')) onHour.push(`${f}: '${cron}'`);
    }
  }
  assert.deepEqual(onHour, [], 'cron schedules at minute 0');
});
