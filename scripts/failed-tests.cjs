// Turns the output of `node --test --test-reporter=tap` into a short list of failed tests
// for the site health issue (.github/workflows/site-health.yml).
//   node scripts/failed-tests.cjs test-output.txt
const fs = require('fs');

function failedTests(tap) {
  const lines = tap.split('\n'), out = [];
  lines.forEach((l, i) => {
    const m = l.match(/^(\s*)not ok \d+ - (.*)$/);
    if (!m) return;
    // The details under it, up to the next result at the same or a lower level
    const pad = m[1].length, info = [];
    for (let j = i + 1; j < lines.length && !/^\s*(not )?ok \d/.test(lines[j]); j++) info.push(lines[j]);
    if (info.some((x) => /failureType: 'subtestsFailed'/.test(x))) return;   // the failing part inside it is listed by itself
    const at = info.findIndex((x) => /^\s*error: /.test(x));
    let why = at < 0 ? '' : info[at].replace(/^\s*error: /, '').trim();
    if (/^[|>]-?$/.test(why)) why = (info.slice(at + 1).find((x) => x.trim()) || '').trim();
    const file = (info.join('\n').match(/tests\/[\w-]+\.test\.cjs/) || [])[0];
    out.push(`- **${m[2].replace(/\s+#.*$/, '')}**${file ? ` (\`${file}\`)` : ''}${why ? `: ${why.replace(/^['"]|['"]$/g, '').slice(0, 200)}` : ''}`);
  });
  return out;
}

if (require.main === module) {
  const f = failedTests(fs.readFileSync(process.argv[2], 'utf8'));
  console.log(`\n### Failed tests\n${f.length ? f.slice(0, 40).join('\n') : '- The tests stopped before they finished. Open the job log to see why.'}`);
}
module.exports = { failedTests };
