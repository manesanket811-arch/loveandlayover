// Text that expires or starts on a date (Singapore time), for data/posts bodies:
//   <!--until:2026-12-31-->shown up to and including that day<!--/until-->
//   <!--from:2027-01-01-->shown from that day<!--/from-->
// The daily briefing rebuilds the site every morning, so the change appears by itself.
const today = () => process.env.SITE_DATE || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
function timed(html, date = today()) {
  const out = html
    .replace(/<!--until:(\d{4}-\d\d-\d\d)-->([\s\S]*?)<!--\/until-->/g, (m, d, t) => (date <= d ? t : ''))
    .replace(/<!--from:(\d{4}-\d\d-\d\d)-->([\s\S]*?)<!--\/from-->/g, (m, d, t) => (date >= d ? t : ''));
  if (/<!--\/?(until|from)\b/.test(out)) throw new Error('timed text: a marker is not closed or has a bad date');
  return out;
}
module.exports = { timed, today };
