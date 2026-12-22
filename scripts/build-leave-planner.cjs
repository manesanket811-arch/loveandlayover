// Leave planner 2027 (issue #87): singapore-leave-planner.html. The calendar and rules live in leave-planner.cjs.
//   node scripts/build-leave-planner.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const { CAL, planLeave, tripIdeas } = require('./leave-planner.cjs');
const { loadGuides, fmt } = require('./guide-data.cjs');

const SITE = 'https://www.loveandlayover.in';
const FILE = 'singapore-leave-planner.html';
const URL_ = `${SITE}/${FILE}`;
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Trips that work from Singapore, most popular first: [guide, shortest and longest break it suits, how you get there]
const FROM_SG = [
  ['malaysia', 3, 6, 'about 1 hour to KL'], ['thailand', 4, 9, 'about 2½ hours'], ['bali', 4, 10, 'about 2½ hours'], ['vietnam', 4, 10, '2–3½ hours'], ['cambodia', 4, 6, 'about 2 hours'],
  ['hong-kong', 4, 6, 'about 4 hours'], ['philippines', 4, 9, 'about 3½ hours'], ['taiwan', 5, 10, 'about 4½ hours'], ['sri-lanka', 5, 10, 'about 3½ hours'], ['maldives', 4, 7, 'about 4½ hours'],
  ['india', 5, 16, '4–6 hours'], ['japan', 6, 16, 'about 7 hours'], ['south-korea', 6, 12, 'about 6½ hours'], ['dubai', 6, 9, 'about 7½ hours'], ['australia', 8, 16, '5–8 hours'], ['new-zealand', 10, 16, 'about 10 hours'],
  ['mauritius', 9, 12, 'one stop'], ['turkey', 9, 16, 'about 12 hours', 'visa'], ['switzerland', 9, 16, 'about 13 hours'], ['france', 9, 16, 'about 13½ hours'], ['south-africa', 9, 16, 'about 11 hours'],
];
const G = Object.fromEntries(loadGuides().map((d) => [d.slug, d]));
const VISA = { free: 'visa-free', arrival: 'visa on arrival', evisa: 'e-visa', visa: 'visa needed' };
const trips = FROM_SG.map(([slug, min, max, how, visa]) => { const d = G[slug]; if (!d) throw new Error('No guide: ' + slug); return { slug, name: d.name, min, max, how, months: d.months, visa: visa || d.visaType, cost: `${fmt(d.inr.lo)}–${fmt(d.inr.hi).slice(1)} a day` }; });

const plan = (leave, style = 'mix') => planLeave({ leave, style, kids: 'any', must: '', months: [], today: '2027-01-31' }, CAL); // from February, so the numbers don't change after the New Year weekend
const def = plan(14);
const D = (s) => new Date(s + 'T00:00:00Z');
const day = (s) => D(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');

// The table of ways to stretch each holiday; days and leave are counted from the calendar
const BRIDGES = [
  ["New Year's Day", '2027-01-01', '2027-01-10'], ['Chinese New Year', '2027-02-05', '2027-02-08'], ['Chinese New Year', '2027-02-06', '2027-02-14'], ['Hari Raya Puasa', '2027-03-10', '2027-03-14'], ['Hari Raya Puasa', '2027-03-06', '2027-03-14'],
  ['Good Friday', '2027-03-25', '2027-03-28'], ['Good Friday', '2027-03-26', '2027-04-04'], ['Hari Raya Haji and Vesak Day', '2027-05-15', '2027-05-23'], ['Vesak Day', '2027-05-20', '2027-05-23'], ['National Day', '2027-08-06', '2027-08-09'],
  ['National Day', '2027-08-07', '2027-08-15'], ['Deepavali', '2027-10-28', '2027-10-31'], ['Deepavali', '2027-10-23', '2027-10-31'], ['Christmas and New Year', '2027-12-25', '2028-01-02'],
].map(([name, from, to]) => { let days = 0, cost = 0; const leave = []; for (let t = +D(from); t <= +D(to); t += 864e5) { days++; const s = new Date(t).toISOString().slice(0, 10), w = new Date(t).getUTCDay(); if (w && w !== 6 && !CAL.hol[s]) { cost++; leave.push(s); } } return { name, from, to, days, cost, leave }; });
const sum = [3, 7, 10, 14, 18, 21].map((n) => [n, plan(n)]);

const title = 'Singapore Leave Planner 2027: Best Days to Take Leave';
const desc = 'Enter your leave days and get the best 2027 breaks around Singapore public holidays, with leave dates, trip ideas and a calendar you can save. Free.';
if (desc.length > 155) throw new Error('Description too long: ' + desc.length);
const may = BRIDGES[7];
const faq = [
  ['What is the best time to take leave in Singapore in 2027?', `May. Hari Raya Haji is on Monday 17 May and Vesak Day on Thursday 20 May, so ${may.cost} days of leave (18, 19 and 21 May) give you ${may.days} days off in a row, from Saturday 15 to Sunday 23 May.`],
  ['How many long weekends are there in Singapore in 2027?', 'Five without taking any leave: New Year\'s Day, Chinese New Year, Good Friday, Hari Raya Haji and National Day. Vesak Day and Deepavali both fall on a Thursday, so one day of leave turns each into a 4-day weekend.'],
  ['How many days off can I get with 14 days of leave?', `Our planner finds ${def.breaks.length} breaks with ${def.total} days off in total from ${def.used} days of leave between February and December 2027, counting the weekends and public holidays inside them.`],
  ['Do I get a day off when a public holiday falls on a Saturday?', 'There is no automatic Monday off. If Saturday is your non-working day, your employer should give you another day off or an extra day\'s pay. In 2027 this affects the first day of Chinese New Year, Labour Day and Christmas Day.'],
  ['Does the planner work if I work on Saturdays or shifts?', 'It assumes a Monday to Friday week, so it won\'t be right for a six-day week or shift work. Use the public holiday dates as a starting point and check your roster.'],
];
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;
const seg = (name, opts, on) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const MUST = [['', 'No preference'], ['2027-02-08', 'Chinese New Year (February)'], ['2027-03-10', 'Hari Raya Puasa (March)'], ['2027-03-26', 'Good Friday (March)'], ['2027-05-20', 'Vesak Day (May)'], ['2027-08-09', 'National Day (August)'], ['2027-10-28', 'Deepavali (October)'], ['2027-12-25', 'Christmas (December)']];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${URL_}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${URL_}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${SITE}/images/og/singapore-leave-planner.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/singapore-leave-planner.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
${ld({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Singapore leave planner 2027', url: URL_, applicationCategory: 'TravelApplication', operatingSystem: 'Any', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' }, publisher: { '@id': `${SITE}/#organization` } })}
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
${ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${SITE}/tools.html` },
  { '@type': 'ListItem', position: 3, name: 'Leave planner 2027', item: URL_ }] })}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=11">
<style>
  .sh { background: var(--deep, #0b1526) url('/images/destinations/gardens-by-the-bay-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .sh { background-image: url('/images/destinations/m/gardens-by-the-bay-hero.webp'); } }
  .sh::before { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,22,40,.94), rgba(10,22,40,.7) 60%, rgba(10,22,40,.45)); }
  .sh .wrap { position: relative; padding-top: 46px; padding-bottom: 38px; }
  .sh nav { font-size: .85rem; color: rgba(255,255,255,.8); } .sh nav a { color: #fff; font-weight: 600; }
  .sh h1 { font-size: clamp(2rem, 4.2vw, 3.1rem); font-weight: 900; margin: 12px 0 10px; max-width: 820px; }
  .sh h1 em { font-style: italic; color: #f0a559; font-weight: 600; }
  .sh p { color: rgba(255,255,255,.88); max-width: 660px; font-size: 1.05rem; }
  .calc { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 28px; align-items: start; padding-top: 34px; padding-bottom: 30px; }
  .panel, .r { background: var(--card, #fff); border: 1px solid var(--line); border-radius: 20px; }
  .panel { padding: 24px; box-shadow: var(--shadow-sm); }
  .panel h2 { font-family: var(--sans); font-size: 1.05rem; font-weight: 800; margin-bottom: 14px; }
  .f { margin-bottom: 18px; min-width: 0; } .f:last-child { margin-bottom: 0; }
  .f > label, .f .lbl { display: block; font-size: .85rem; font-weight: 700; color: var(--ink); margin-bottom: 7px; }
  .f small { display: block; font-size: .8rem; color: var(--muted); margin-top: 6px; }
  .f select { width: 100%; min-width: 0; height: 46px; border: 1px solid var(--line); border-radius: 12px; padding: 0 12px; font: inherit; background: var(--card, #fff); color: var(--ink); }
  .f select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(181,86,26,.2); }
  .step { display: flex; align-items: center; gap: 14px; } .step output { font-family: var(--serif); font-size: 1.9rem; font-weight: 900; min-width: 2.2ch; text-align: center; color: var(--ink); }
  .step button { width: 46px; height: 46px; flex: none; border-radius: 50%; border: 1px solid var(--line); background: none; font-size: 1.4rem; line-height: 1; color: var(--ink); cursor: pointer; }
  .step input { flex: 1; min-width: 0; accent-color: #a8470a; height: 30px; }
  .f .tick { display: flex; gap: 10px; align-items: flex-start; font-weight: 600; font-size: .9rem; color: var(--ink-soft); margin: 12px 0 0; } .tick input { width: 20px; height: 20px; flex: none; accent-color: #a8470a; margin-top: 1px; }
  .seg { display: flex; gap: 6px; flex-wrap: wrap; } .seg label { flex: 1; min-width: 96px; position: relative; }
  .seg input { position: absolute; opacity: 0; pointer-events: none; }
  .seg span { display: block; text-align: center; padding: 11px 8px; border: 1px solid var(--line); border-radius: 12px; font-size: .86rem; font-weight: 600; color: var(--ink-soft); cursor: pointer; height: 100%; }
  .seg input:checked + span { background: #a8470a; border-color: #a8470a; color: #fff; }
  .seg input:focus-visible + span, .step button:focus-visible, .months button:focus-visible, .swap:focus-visible { outline: 3px solid rgba(181,86,26,.5); outline-offset: 2px; }
  .months { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; } .months button { font: inherit; font-size: .82rem; font-weight: 600; min-height: 42px; border: 1px solid var(--line); border-radius: 10px; background: none; color: var(--ink-soft); cursor: pointer; }
  .months button[aria-pressed=true] { background: #475569; border-color: #475569; color: #fff; text-decoration: line-through; }
  .res { display: flex; flex-direction: column; gap: 14px; }
  .r { padding: 18px 20px; } .r p { font-size: .92rem; color: var(--ink-soft); margin-top: 6px; }
  .r-main { background: var(--deep, #0b1526); border-color: rgba(255,255,255,.14); } .r-main small { font-size: .74rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.72); }
  .r-main b { display: block; font-family: var(--serif); font-size: 2.1rem; font-weight: 900; line-height: 1.15; margin-top: 6px; color: #fff; } .r-main p { color: rgba(255,255,255,.86); }
  .bk-top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; } .bk h3 { font-family: var(--serif); font-size: 1.2rem; line-height: 1.25; color: var(--ink); margin: 0; }
  .bk .pill { flex: none; font-size: .8rem; font-weight: 800; padding: 6px 11px; border-radius: 999px; background: #dcfce7; color: #166534; }
  .bk .ideas { list-style: none; margin: 12px 0 0; padding: 12px 0 0; border-top: 1px dashed var(--line); } .bk .ideas li { font-size: .9rem; color: var(--ink-soft); margin-bottom: 6px; } .bk .ideas a { font-weight: 700; color: var(--accent-ink, var(--accent)); }
  .swap { font: inherit; font-size: .85rem; font-weight: 700; margin-top: 6px; padding: 8px 0; background: none; border: 0; color: var(--ink-soft); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .warn { border-left: 4px solid #d4691d; }
  .acts { display: flex; gap: 10px; flex-wrap: wrap; } .acts > * { flex: 1 1 200px; text-align: center; }
  .note-s { font-size: .82rem; color: var(--muted); }
  .calc [hidden] { display: none !important; }
  .year { padding-bottom: 34px; } .year h2 { margin-bottom: 8px; }
  .key { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: .84rem; color: var(--ink-soft); margin: 8px 0 16px; } .key i { display: inline-block; width: 14px; height: 14px; border-radius: 4px; margin-right: 6px; vertical-align: -2px; }
  .cal { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
  .cal section { background: var(--card, #fff); border: 1px solid var(--line); border-radius: 14px; padding: 12px; } .cal h3 { font-family: var(--sans); font-size: .9rem; font-weight: 800; margin: 0 0 8px; color: var(--ink); }
  .cal .g { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; } .cal .g span { font-size: .74rem; text-align: center; line-height: 24px; height: 24px; border-radius: 6px; color: var(--ink); } .cal .g .h { color: var(--muted); font-weight: 700; } .cal .g .we { color: var(--muted); }
  .cal .g .br, .key .br { background: #bbf7d0; color: #14532d; } .cal .g .ph, .key .ph { background: #b91c1c; color: #fff; font-weight: 800; } .cal .g .lv, .key .lv { background: #15803d; color: #fff; font-weight: 800; }
  .explain { padding-bottom: 72px; } .explain .post-body { max-width: 860px; }
  @media (max-width: 920px) { .calc { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 480px) { .panel { padding: 18px; } .cal { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .cal section { padding: 8px; } .cal .g { gap: 1px; } .cal .g span { font-size: .66rem; height: 21px; line-height: 21px; border-radius: 4px; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('live')}

<main id="main">
<section class="sh">
  <div class="wrap">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/tools.html">Free tools</a> › Leave planner 2027</nav>
    <h1>Get more days off from <em>your 2027 leave</em></h1>
    <p>In May, ${may.cost} days of leave give you ${may.days} days off. Tell us how much leave you have, and we'll place all of it around Singapore's 2027 public holidays, show you the exact dates to apply for and suggest where to go.</p>
  </div>
</section>

<div class="wrap calc">
  <form class="panel" id="lvForm" onsubmit="return false" aria-label="Your leave">
    <h2>Your leave</h2>
    <div class="f"><label for="leave">Leave days to plan</label><div class="step"><button type="button" id="less" aria-label="One day less">−</button><output id="leaveN" for="leave">14</output><button type="button" id="more" aria-label="One day more">+</button><input type="range" id="leave" min="1" max="30" value="14"></div>
      <label class="tick"><input type="checkbox" id="lieu"> <span>Add 3 days for the holidays that fall on a Saturday</span></label><small>Many employers give a day off for these. Check yours.</small></div>
    <div class="f"><span class="lbl">What kind of breaks?</span>${seg('style', [['short', 'Long weekends'], ['mix', 'A mix'], ['long', 'Big trips']], 'mix')}</div>
    <div class="f"><span class="lbl">School holidays</span>${seg('kids', [['any', "Doesn't matter"], ['with', 'Only then'], ['avoid', 'Avoid them']], 'any')}<small>MOE school dates. Avoiding them often means lower fares.</small></div>
    <div class="f"><label for="must">Keep a break for</label><select id="must">${MUST.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
    <div class="f"><span class="lbl">Months you can't take leave</span><div class="months" id="months">${MON.map((m, i) => `<button type="button" data-m="${i + 1}" aria-pressed="false">${m}</button>`).join('')}</div></div>
  </form>

  <div class="res">
    <div class="r r-main" aria-live="polite"><small>Your 2027 plan</small><b id="sumT">Your best breaks</b><p id="sumP"></p></div>
    <div class="r warn" id="note" hidden><p id="noteP"></p></div>
    <div class="acts" id="acts"><a class="btn btn-primary" id="wa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a><button class="btn btn-ghost" type="button" id="ics">Add to my calendar</button><button class="btn btn-ghost" type="button" id="shareImg">Save as an image</button><button class="btn btn-ghost" type="button" id="copy">Copy my leave dates</button></div>
    <div id="breaks" class="res"></div>
    <div class="r" id="freeBox" hidden><strong>Free long weekends</strong><p id="freeP"></p></div>
    <p class="note-s">For a Monday to Friday week. Your choices stay in this page's link; we don't collect them.</p>
  </div>
</div>

<section class="year"><div class="wrap">
  <h2>Your year at a glance</h2>
  <div class="key"><span><i class="lv"></i>Take leave</span><span><i class="ph"></i>Public holiday</span><span><i class="br"></i>Rest of your break</span></div>
  <div class="cal" id="cal"></div>
</div></section>

<section class="explain">
  <div class="wrap">
    <article class="post-body">
      <h2 id="bridges">Every good way to stretch a 2027 holiday</h2>
      <p>Dates are from the Ministry of Manpower's list for 2027. The best deal of the year is in May: ${may.days} days off for ${may.cost} days of leave.</p>
      <div class="table-wrap"><table>
<tr><th>Holiday</th><th>Your break</th><th>Take leave on</th><th>Days off</th></tr>
${BRIDGES.map((b) => `<tr><td><strong>${esc(b.name)}</strong></td><td>${day(b.from)} – ${day(b.to)}</td><td>${b.leave.length > 2 ? `${b.cost} days between ${day(b.leave[0])} and ${day(b.leave.at(-1))}` : b.leave.map(day).join(' and ')}</td><td><strong>${b.days}</strong> for ${b.cost}</td></tr>`).join('\n')}
      </table></div>
      <h2 id="how-much">How far your leave goes</h2>
      <p>These are the planner's results for February to December 2027, with a mix of long weekends and longer trips. Days off include the weekends and public holidays inside each break.</p>
      <div class="table-wrap"><table>
<tr><th>Leave you have</th><th>Days off</th><th>Breaks</th></tr>
${sum.map(([n, p]) => `<tr><td>${n} days</td><td><strong>${p.total} days</strong></td><td>${p.breaks.length}</td></tr>`).join('\n')}
      </table></div>
      <h2 id="saturday">Holidays that fall on a Saturday</h2>
      <p>In 2027, the first day of Chinese New Year (6 February), Labour Day (1 May) and Christmas Day (25 December) all fall on a Saturday. There's no automatic Monday off. If Saturday isn't a working day for you, your employer should give you another day off or an extra day's pay. Ask HR which one you get, and when you can use it.</p>
      <h2 id="faq">FAQs</h2>
      <div class="post-faq">
${faq.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
      <h2 id="more">Plan the rest</h2>
      <p>See the full list of <a href="/blog/singapore-public-holidays-2027.html">public holidays in 2027</a>, the <a href="/blog/singapore-school-holidays-2027.html">school holidays</a>, our plan for the <a href="/blog/may-2027-long-weekend-singapore.html">May long weekends</a>, and the <a href="/visa-checker.html">visa checker</a> before you book. Not sure where to go? Take the <a href="/trip-finder.html">trip finder quiz</a>.</p>
    </article>
  </div>
</section>
</main>

${footer()}

${SCRIPT}
<script src="/js/share-card.js"></script>
<script>
(function () {
  var C = ${JSON.stringify(CAL)};
  var TRIPS = ${JSON.stringify(trips)}, VISA = ${JSON.stringify(VISA)}, MON = ${JSON.stringify(MON)};
  var planLeave = ${planLeave.toString()};
  var tripIdeas = ${tripIdeas.toString()};
  var $ = function (id) { return document.getElementById(id); }, f = $('lvForm'), DAY = 86400000, skip = [], res, used = false;
  var today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  var iso = function (t) { return new Date(t).toISOString().slice(0, 10); };
  var fmt = function (s) { return new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', ''); };
  var pick = function (n) { return f.querySelector('[name="' + n + '"]:checked').value; };
  var months = function () { return [].filter.call($('months').children, function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return +b.dataset.m; }); };
  var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  var link = function () {
    var p = new URLSearchParams({ d: $('leave').value, s: pick('style') });
    if ($('lieu').checked) p.set('l', 1); if (pick('kids') !== 'any') p.set('k', pick('kids')); if ($('must').value) p.set('m', $('must').value); if (months().length) p.set('no', months().join('-')); if (skip.length) p.set('x', skip.map(function (r) { return r.join('_'); }).join('~'));
    return location.origin + location.pathname + '?' + p;
  };
  // "Thu 25 Mar", or "Tue 18, Wed 19 and Fri 21 May" with runs shortened
  var dates = function (l) {
    var runs = []; l.forEach(function (s) { var r = runs[runs.length - 1]; if (r && Date.parse(s) - Date.parse(r[1]) === DAY) r[1] = s; else runs.push([s, s]); });
    runs = runs.reduce(function (o, r) { return o.concat(Date.parse(r[1]) - Date.parse(r[0]) === DAY ? [[r[0], r[0]], [r[1], r[1]]] : [r]); }, []);
    var t = runs.map(function (r) { return r[0] === r[1] ? fmt(r[0]) : fmt(r[0]) + ' to ' + fmt(r[1]); });
    return t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] : t[0];
  };

  function calendar() {
    var html = '', mark = {};
    res.breaks.forEach(function (b) { for (var t = Date.parse(b.from); t <= Date.parse(b.to); t += DAY) mark[iso(t)] = 'br'; b.leave.forEach(function (s) { mark[s] = 'lv'; }); });
    for (var m = 0; m < 12; m++) {
      var first = Date.UTC(2027, m, 1), last = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate(), pad = (new Date(first).getUTCDay() + 6) % 7;
      html += '<section><h3>' + new Date(first).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) + '</h3><div class="g">' + 'MTWTFSS'.split('').map(function (x) { return '<span class="h" aria-hidden="true">' + x + '</span>'; }).join('');
      for (var i = 0; i < pad; i++) html += '<span></span>';
      for (var d = 1; d <= last; d++) { var s = iso(Date.UTC(2027, m, d)), w = new Date(s).getUTCDay(), c = C.hol[s] ? 'ph' : mark[s] || (w === 0 || w === 6 ? 'we' : ''); html += '<span' + (c ? ' class="' + c + '"' : '') + (C.hol[s] ? ' title="' + C.hol[s].replace(/"/g, '') + '"' : c === 'lv' ? ' title="Take leave"' : '') + '>' + d + '</span>'; }
      html += '</div></section>';
    }
    $('cal').innerHTML = html;
  }

  function render() {
    var n = +$('leave').value, total = n + ($('lieu').checked ? 3 : 0), style = pick('style');
    $('leaveN').textContent = n;
    res = planLeave({ leave: total, style: style, kids: pick('kids'), must: $('must').value, months: months(), skip: skip, today: today }, C);
    var none = !res.breaks.length, seen = {};
    $('sumT').textContent = none ? 'No break fits yet' : plural(res.total, 'day') + ' off';
    $('sumP').textContent = none ? (style === 'long' ? 'A big trip of 9 days or more needs at least 3 days of leave. Add leave, or try a mix.' : 'Try more leave days, another kind of break or fewer blocked months.')
      : 'From ' + plural(res.used, 'day') + ' of leave, in ' + plural(res.breaks.length, 'break') + '.' + (total - res.used ? ' You keep ' + plural(total - res.used, 'day') + ' for later.' : '') + ' Weekends and public holidays inside your breaks are counted.';
    var msg = res.note === 'must' ? 'We couldn\\'t fit a break around ' + $('must').selectedOptions[0].textContent + ' with these choices.' : res.note === 'big' ? 'There isn\\'t enough leave for a longer trip as well, so these are long weekends.' : '';
    if (skip.length) msg += (msg ? ' ' : '') + 'You swapped out ' + plural(skip.length, 'break') + '.';
    $('note').hidden = !msg; $('noteP').textContent = msg;
    if (skip.length) { var u = document.createElement('button'); u.type = 'button'; u.className = 'swap'; u.style.marginLeft = '8px'; u.textContent = 'Undo'; u.onclick = function () { skip = []; render(); }; $('noteP').appendChild(u); }
    $('acts').hidden = none;
    $('breaks').innerHTML = res.breaks.map(function (b, i) {
      var t = tripIdeas(b, TRIPS, seen);
      return '<div class="r bk"><div class="bk-top"><h3>' + fmt(b.from) + ' – ' + fmt(b.to) + '</h3><span class="pill">' + b.days + ' days off</span></div>'
        + '<p><strong>Take ' + plural(b.cost, 'day') + ' of leave:</strong> ' + dates(b.leave) + (b.hols.length ? '<br>Around ' + b.hols.join(' and ') : '') + '</p>'
        + (t.length ? '<ul class="ideas">' + t.map(function (x) { return '<li><a href="/destinations/' + x.slug + '.html">' + x.name + '</a>: ' + x.how + (x.slug === 'india' ? '' : ', ' + VISA[x.visa]) + ', ' + x.cost + '</li>'; }).join('') + '</ul>' : '')
        + '<button type="button" class="swap" data-i="' + i + '" aria-label="Swap the break from ' + fmt(b.from) + ' for another one">Swap this break</button></div>';
    }).join('') + (none ? '' : '<p class="note-s">Trip ideas suit the season. Visa notes are for Indian passports, and costs are per person, without flights.</p>');
    $('freeBox').hidden = !res.free.length;
    $('freeP').textContent = 'No leave needed: ' + res.free.map(function (r) { return fmt(r.from) + ' – ' + fmt(r.to) + ' (' + r.hols[0] + ')'; }).join(', ') + '.';
    calendar();
    if (used) history.replaceState(null, '', link());
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('My 2027 leave plan: ' + res.total + ' days off from ' + plural(res.used, 'day') + ' of leave 🏖️ Make yours: ' + link());
  }
  function touch() { if (!used && window.gtag) gtag('event', 'leave_planner'); used = true; }
  function change() { touch(); render(); }

  function ics() {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Love and Layovers//Leave planner//EN'], stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', z = function (s) { return s.replace(/-/g, ''); };
    res.breaks.forEach(function (b) { L.push('BEGIN:VEVENT', 'UID:leave-' + z(b.from) + '@loveandlayover.in', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + z(b.from), 'DTEND;VALUE=DATE:' + z(iso(Date.parse(b.to) + DAY)), 'SUMMARY:' + b.days + ' days off', 'DESCRIPTION:Take leave on ' + dates(b.leave).replace(/,/g, '\\\\,'), 'TRANSP:TRANSPARENT', 'END:VEVENT'); });
    L.push('END:VCALENDAR');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\\r\\n')], { type: 'text/calendar' })); a.download = 'leave-plan-2027.ics'; document.body.appendChild(a); a.click(); a.remove();
    if (window.gtag) gtag('event', 'leave_planner_calendar');
  }

  var q = new URLSearchParams(location.search), d = parseInt(q.get('d'), 10), okDate = function (s) { return /^\\d{4}-\\d{2}-\\d{2}$/.test(s || '') && !isNaN(Date.parse(s)); };
  if (d >= 1 && d <= 30) $('leave').value = d;
  if (q.get('l')) $('lieu').checked = true;
  [['s', 'style'], ['k', 'kids']].forEach(function (m) { [].forEach.call(f.querySelectorAll('[name="' + m[1] + '"]'), function (el) { if (el.value === q.get(m[0])) el.checked = true; }); });
  [].forEach.call($('must').options, function (o) { if (o.value && o.value === q.get('m')) o.selected = true; });
  (q.get('no') || '').split('-').forEach(function (m) { var b = $('months').querySelector('[data-m="' + parseInt(m, 10) + '"]'); if (b) b.setAttribute('aria-pressed', 'true'); });
  (q.get('x') || '').split('~').forEach(function (r) { r = r.split('_'); if (okDate(r[0]) && okDate(r[1])) skip.push([r[0], r[1]]); });

  f.addEventListener('input', change);
  [['less', -1], ['more', 1]].forEach(function (x) { $(x[0]).addEventListener('click', function () { $('leave').value = +$('leave').value + x[1]; change(); }); });
  $('months').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); change(); });
  $('breaks').addEventListener('click', function (e) { var b = e.target.closest('.swap'); if (!b) return; var x = res.breaks[+b.dataset.i]; skip.push([x.from, x.to]); change(); });
  $('ics').addEventListener('click', ics);
  $('copy').addEventListener('click', function () {
    var b = this, t = 'My 2027 leave dates\\n' + res.breaks.map(function (x) { return dates(x.leave) + ' (' + x.days + ' days off, ' + fmt(x.from) + ' – ' + fmt(x.to) + ')'; }).join('\\n') + '\\n' + link();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy my leave dates'; }, 2000); }, function () { prompt('Copy this:', t); });
  });
  if (window.LLShareCard) window.LLShareCard.attach($('shareImg'), function () {
    return { kicker: 'My 2027 leave plan', title: res.total + ' days off', big: 'from ' + plural(res.used, 'day') + ' of leave', lines: res.breaks.slice(0, 8).map(function (b) { return [fmt(b.from).slice(4) + ' – ' + fmt(b.to).slice(4), b.days + ' days off, ' + b.cost + ' leave']; }), url: 'loveandlayover.in/singapore-leave-planner', file: 'my-2027-leave-plan', text: 'My 2027 leave plan: ' + res.total + ' days off from ' + plural(res.used, 'day') + ' of leave. Make yours: ' + link(), event: 'leave_planner' };
  });
  else $('shareImg').hidden = true;
  render();
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, FILE), page);
console.log(`${FILE} built (${def.used} leave, ${def.total} days off, ${def.breaks.length} breaks)`);
