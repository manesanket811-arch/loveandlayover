// Monthly check: which destination guides haven't been reviewed in 90 days, or have a visa line
// dated more than 90 days ago. Prints a Markdown list. Writes it to REPORT_FILE when something is
// stale (the workflow then opens one issue). No AI calls: it only reads the guide files.
//   node scripts/stale-content.cjs            (uses today's date)
//   TODAY=2027-02-01 node scripts/stale-content.cjs   (to test with another date)
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data', 'guides');
const LIMIT_DAYS = 90;
const today = new Date((process.env.TODAY || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const daysSince = (d) => Math.floor((today - d) / 864e5);

// Returns the stale reasons for one guide (empty array if it's fine)
function reasons(guide) {
  const out = [];
  const modified = new Date(guide.dateModified + 'T00:00:00Z');
  if (isNaN(modified)) out.push('no valid dateModified');
  else if (daysSince(modified) > LIMIT_DAYS) out.push(`last reviewed ${guide.dateModified} (${daysSince(modified)} days ago)`);

  // The essentials section states the visa rules with a date, e.g. "Rules as of October 2026"
  const essentials = (guide.sections || []).find((s) => s.id === 'essentials');
  const text = essentials ? essentials.html.replace(/<[^>]+>/g, ' ') : '';
  const m = text.match(/(?:Rules|Visa rules|Entry rules) as of (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/i);
  if (!m) out.push('no "Rules as of" date in the visa line');
  else {
    const visa = new Date(Date.UTC(Number(m[2]), MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()), 1));
    if (daysSince(visa) > LIMIT_DAYS) out.push(`visa rules dated ${m[1]} ${m[2]} (${daysSince(visa)} days ago)`);
  }
  return out;
}

const stale = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
  const guide = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const why = reasons(guide);
  if (why.length) stale.push({ slug: f.slice(0, -5), title: guide.title, why });
}

const lines = stale.map((s) => `- [ ] **${s.title}** (\`/destinations/${s.slug}.html\`): ${s.why.join('; ')}`);
const report = stale.length
  ? `Guides to review (older than ${LIMIT_DAYS} days). Check the visa rules on the official sites, update the guide and its date, then tick here.\n\n${lines.join('\n')}\n`
  : '';
console.log(stale.length ? `${stale.length} guide(s) need a review:\n${report}` : 'All guides are within the review window.');
if (process.env.REPORT_FILE && stale.length) fs.writeFileSync(process.env.REPORT_FILE, report);
