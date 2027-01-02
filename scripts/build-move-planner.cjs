// Personal move planner (issue #52): singapore-move-planner.html.
// Readers enter their move details and get a dated plan from job offer to month 3, the pass checks,
// and the money. Logic lives in move-plan.cjs (shared with tests); money rules in build-salary-calc.cjs.
// Ticks are kept in the reader's browser only. Usage: node scripts/build-move-planner.cjs
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { RULES } = require('./build-salary-calc.cjs');
const { buildPlan } = require('./move-plan.cjs');

const SITE = 'https://www.loveandlayover.in';
const FILE = 'singapore-move-planner.html';
const URL_ = `${SITE}/${FILE}`;
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;

const title = 'Singapore Move Planner for Indians: Your Personal Checklist';
const desc = 'Enter your move date, salary and family to get a personal plan: pass checks, dated steps, costs in S$ and rupees, and a calendar for your first months.';
const faq = [
  ['What does the move planner do?', 'It turns your move date, salary and family into a dated checklist: what to do before you fly, in your first week, first month and first three months, with a link to our detailed guide for each step. It also checks the Employment Pass and Dependant\'s Pass salary rules and estimates your costs.'],
  ['Is my information saved anywhere?', 'Only in your own browser, so your ticks are still there when you come back on the same device. Nothing is sent to us. Use "Copy my plan link" to open the same plan on another device.'],
  ['How accurate are the dates?', 'They are a sensible order based on our own move and our guides, counted from your move date. Your employer, MOM and your landlord set the real timings, so treat the dates as reminders, not deadlines.'],
  ['Which rules does it use?', 'The Employment Pass minimums for 2026, and for moves from 1 January 2027 the 2027 minimums, the S$6,000 Dependant\'s Pass salary, resident tax rates, and our rent and living cost ranges. Confirm your case with MOM.'],
];

// A sample plan baked into the HTML, so the page shows a full plan before any script runs
const sample = buildPlan({ date: '2027-03-01', who: 'couple', kids: 1, age: 30, salary: 7000, sector: 'gen', home: 'hdb', school: 'none', offer: 'yes' }, RULES);
const fmt = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const sgd0 = (n) => 'S$' + Math.round(n).toLocaleString('en-US');
const inr0 = (n) => { const v = Math.round(n * RULES.inr); return '₹' + (v >= 100000 ? (v / 100000).toFixed(1) + ' lakh' : v.toLocaleString('en-IN')); };
const checksHtml = sample.checks.map((c) => `<div class="chk ${c.ok ? 'ok' : 'no'}" style="margin-bottom:10px"><i aria-hidden="true">${c.ok ? '✓' : '!'}</i><div><b>${esc(c.title)}: ${c.ok ? 'looks fine' : 'check this'}</b><p>${esc(c.text)}</p></div></div>`).join('');
const M = sample.money;
const stepsHtml = sample.phases.map((p) => `<section class="ph"><h3>${esc(p.name)}</h3><ol>${p.steps.map((s) => `<li class="st"><label><input type="checkbox" data-id="${s.id}"><span class="when">${fmt(s.date)}</span><b>${esc(s.title)}</b></label><p>${esc(s.text)} <a href="${s.url}">${esc(s.lt)} →</a></p></li>`).join('')}</ol></section>`).join('');

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${URL_}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${URL_}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${SITE}/images/og/blog-moving-to-singapore-from-india.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/blog-moving-to-singapore-from-india.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" as="image" href="/images/destinations/singapore-hdb-hero.webp" media="(min-width: 761px)" fetchpriority="high">
<link rel="preload" as="image" href="/images/destinations/m/singapore-hdb-hero.webp" media="(max-width: 760px)" fetchpriority="high">
${FONTS}
${ld({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Singapore Move Planner', url: URL_, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' }, publisher: { '@id': `${SITE}/#organization` } })}
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
${ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Move', item: `${SITE}/move.html` },
  { '@type': 'ListItem', position: 3, name: 'Move planner', item: URL_ }] })}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=12">
<style>
  .sh { background: var(--deep, #0b1526) url('/images/destinations/singapore-hdb-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .sh { background-image: url('/images/destinations/m/singapore-hdb-hero.webp'); } }
  .sh::before { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,22,40,.95), rgba(10,22,40,.75) 60%, rgba(10,22,40,.5)); }
  .sh .wrap { position: relative; padding-top: 52px; padding-bottom: 44px; }
  .sh nav { font-size: .85rem; color: rgba(255,255,255,.8); }
  .sh nav a { color: #fff; font-weight: 600; }
  .sh h1 { font-size: clamp(2rem, 4.2vw, 3.1rem); font-weight: 900; margin: 12px 0 10px; max-width: 820px; }
  .sh h1 em { font-style: italic; color: #f0a559; font-weight: 600; }
  .sh p { color: rgba(255,255,255,.88); max-width: 680px; font-size: 1.05rem; }
  .sh .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
  .wrap.mp [id] { scroll-margin-top: 96px; }
  .sh .pills a { color: inherit; text-decoration: none;  font-size: .82rem; font-weight: 600; padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.22); }
  .mp { display: grid; grid-template-columns: minmax(0, 360px) minmax(0, 1fr); gap: 28px; align-items: start; padding-top: 34px; padding-bottom: 40px; }
  .panel { background: var(--card, #fff); border: 1px solid var(--line); border-radius: 22px; padding: 22px; box-shadow: var(--shadow-sm); position: sticky; top: 92px; }
  .panel h2 { font-family: var(--sans); font-size: 1.05rem; font-weight: 800; margin-bottom: 14px; }
  .f { margin-bottom: 14px; }
  .f label, .f .lbl { display: block; font-size: .85rem; font-weight: 700; color: var(--ink); margin-bottom: 6px; }
  .f small { display: block; font-size: .78rem; color: var(--muted); margin-top: 5px; }
  .f input[type=number], .f input[type=date], .f select { width: 100%; height: 44px; border: 1px solid var(--line); border-radius: 12px; padding: 0 12px; font: inherit; background: var(--card, #fff); color: var(--ink); }
  .f input:focus, .f select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(181,86,26,.12); }
  .seg { display: flex; gap: 6px; }
  .seg label { flex: 1; margin: 0; }
  .seg input { position: absolute; opacity: 0; pointer-events: none; }
  .seg span { display: block; text-align: center; padding: 10px 6px; border: 1px solid var(--line); border-radius: 12px; font-size: .84rem; font-weight: 600; color: var(--ink-soft); cursor: pointer; }
  .seg input:checked + span { background: var(--deep, #0b1526); border-color: var(--navy); color: #fff; }
  .seg input:focus-visible + span { box-shadow: 0 0 0 3px rgba(181,86,26,.25); }
  .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .out { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .hero-r { background: var(--deep, #0b1526); color: #fff; border-radius: 22px; padding: 22px 24px; display: grid; grid-template-columns: 1fr auto; gap: 14px; align-items: center; }
  .hero-r small { font-size: .72rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: rgba(255,255,255,.65); }
  .hero-r b { display: block; font-family: var(--serif); font-size: 2.1rem; font-weight: 900; line-height: 1.1; margin-top: 4px; }
  .hero-r p { color: rgba(255,255,255,.82); font-size: .92rem; margin-top: 4px; }
  .ring { width: 86px; height: 86px; border-radius: 50%; display: grid; place-items: center; background: conic-gradient(#f0a559 calc(var(--p, 0) * 1%), rgba(255,255,255,.15) 0); }
  .ring span { width: 68px; height: 68px; border-radius: 50%; background: var(--deep, #0b1526); display: grid; place-items: center; font-weight: 800; font-size: 1rem; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
  .c { background: var(--card, #fff); border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; }
  .c small { font-size: .7rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .c b { display: block; font-family: var(--serif); font-size: 1.4rem; font-weight: 900; margin-top: 4px; }
  .c p { font-size: .84rem; color: var(--ink-soft); margin-top: 4px; }
  .chk { display: flex; gap: 12px; align-items: flex-start; background: var(--card, #fff); border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; }
  .chk i { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-weight: 900; font-size: .9rem; }
  .chk.ok i { background: #dcfce7; color: #166534; } .chk.no i { background: #fee2e2; color: #991b1b; }
  .chk b { display: block; font-size: .95rem; } .chk p { font-size: .86rem; color: var(--ink-soft); margin-top: 2px; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; }
  .acts .btn { flex: 1 1 150px; text-align: center; }
  .ph h3 { font-family: var(--sans); font-size: .78rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--accent-text); margin: 8px 0 10px; }
  .ph ol { list-style: none; padding: 0; margin: 0; border-left: 2px solid var(--line); margin-left: 10px; }
  .st { position: relative; padding: 0 0 14px 22px; }
  .st::before { content: ''; position: absolute; left: -7px; top: 6px; width: 12px; height: 12px; border-radius: 50%; background: var(--card, #fff); border: 2px solid var(--line); }
  .st.done::before { background: #17703f; border-color: #17703f; }
  .st.next::before { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 0 4px rgba(181,86,26,.18); }
  .st label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; cursor: pointer; }
  .st input { width: 18px; height: 18px; accent-color: #17703f; align-self: center; }
  .st .when { font-size: .76rem; font-weight: 800; color: var(--muted); background: var(--sand, #f6f1ea); padding: 2px 8px; border-radius: 999px; }
  .st.late .when { color: #991b1b; background: #fee2e2; }
  .st.next .when { color: #fff; background: var(--accent); }
  .st b { font-size: 1rem; flex-basis: 100%; padding-left: 28px; }
  .st.done b { text-decoration: line-through; color: var(--muted); }
  .st p { font-size: .88rem; color: var(--ink-soft); margin: 4px 0 0 28px; }
  .st p a { font-weight: 700; white-space: nowrap; }
  .note-s { font-size: .78rem; color: var(--muted); }
  .explain { padding-bottom: 72px; }
  .explain .post-body { max-width: 820px; }
  @media (max-width: 920px) { .mp { grid-template-columns: 1fr; } .panel { position: static; } }
  @media (max-width: 480px) { .hero-r { grid-template-columns: 1fr; } .ring { display: none; } .hero-r b { font-size: 1.7rem; } }
  @media print { .hdr, .ftr, .sh, .panel, .acts, .explain, .skip-link { display: none !important; } .mp { display: block; padding: 0; } .hero-r { background: var(--card, #fff); color: #000; border: 1px solid #000; } .hero-r * { color: #000 !important; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('')}

<main id="main">
<section class="sh">
  <div class="wrap">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/move.html">Move</a> › Move planner</nav>
    <h1>Your <em>personal</em> Singapore move plan</h1>
    <p>Tell us when you're moving and who's coming. You'll get every step from job offer to your first three months, dated, in the right order, with our guide for each one.</p>
    <div class="pills"><a href="#steps">Dated checklist</a><a href="#checks">EP &amp; family pass check</a><a href="#costs">Costs in S$ and ₹</a><a href="#ics">Add to your calendar</a><a href="#how-it-works">Saved on your device</a></div>
  </div>
</section>

<div class="wrap mp">
  <form class="panel" id="mpForm" onsubmit="return false" aria-label="Your move">
    <h2>Your move</h2>
    <div class="f"><label for="date">Moving date</label><input type="date" id="date" name="d" value="2027-03-01" required><small>Your best guess is fine; change it any time</small></div>
    <div class="f"><span class="lbl">Job offer</span><div class="seg">
      <label><input type="radio" name="o" value="yes" checked><span>I have one</span></label>
      <label><input type="radio" name="o" value="no"><span>Still looking</span></label>
    </div></div>
    <div class="f"><span class="lbl">Who's moving</span><div class="seg">
      <label><input type="radio" name="w" value="single"><span>Just me</span></label>
      <label><input type="radio" name="w" value="couple" checked><span>Couple</span></label>
      <label><input type="radio" name="w" value="family"><span>With kids</span></label>
    </div></div>
    <div class="row2" id="kidsRow" hidden>
      <div class="f"><label for="kids">Children</label><select id="kids" name="k"><option>1</option><option>2</option><option>3</option><option>4</option></select></div>
      <div class="f"><label for="school">School</label><select id="school" name="sc"><option value="none">Not yet</option><option value="local">Local (AEIS)</option><option value="intl">International</option></select></div>
    </div>
    <div class="row2">
      <div class="f"><label for="salary">Monthly salary (S$)</label><input type="number" id="salary" name="s" min="0" max="200000" step="100" value="7000" inputmode="numeric"></div>
      <div class="f"><label for="age">Your age</label><input type="number" id="age" name="a" min="18" max="70" value="30" inputmode="numeric"></div>
    </div>
    <div class="f"><span class="lbl">Sector</span><div class="seg">
      <label><input type="radio" name="sec" value="gen" checked><span>Most sectors</span></label>
      <label><input type="radio" name="sec" value="fin"><span>Financial services</span></label>
    </div></div>
    <div class="f"><label for="home">Where you'll live</label><select id="home" name="h">
      <option value="room">Room in a shared flat</option>
      <option value="hdb" selected>Whole HDB flat</option>
      <option value="condo">Condo</option>
      <option value="none">Paid by employer</option>
    </select></div>
    <p class="note-s">Your plan and ticks stay in this browser. Nothing is sent to us.</p>
  </form>

  <div class="out" aria-live="polite">
    <div class="hero-r"><div><small id="cdLabel">Your move</small><b id="cd">Moving 1 Mar 2027</b><p id="cdText">${sample.total} steps, from your IPA letter to your first weekend trip.</p></div><div class="ring" id="ring" style="--p:0"><span id="pct">0%</span></div></div>
    <div id="checks">${checksHtml}</div>
    <div class="cards">
      <div class="c" id="costs"><small>Take-home / month</small><b id="mTake">${sgd0(M.takeHome)}</b><p id="mTakeInr">${inr0(M.takeHome)} after tax</p></div>
      <div class="c"><small>Living costs / month</small><b id="mCost">${sgd0(M.monthly[0])}–${sgd0(M.monthly[1]).replace('S$', '')}</b><p id="mCostInr">You could save ${sgd0(Math.max(0, M.save[0]))}–${sgd0(M.save[1]).replace('S$', '')} a month</p></div>
      <div class="c"><small>Cash for your flat</small><b id="mUp">${sgd0(M.upfront[0])}–${sgd0(M.upfront[1]).replace('S$', '')}</b><p id="mUpText">${inr0(M.upfront[0])}–${inr0(M.upfront[1]).replace('₹', '')}: deposit, first month, stamp duty</p></div>
    </div>
    <div class="acts">
      <button class="btn btn-primary" type="button" id="ics">Add to my calendar</button>
      <button class="btn btn-ghost" type="button" id="copy">Copy my plan link</button>
      <a class="btn btn-ghost" id="wa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a>
      <button class="btn btn-ghost" type="button" id="print">Print</button>
    </div>
    <div id="steps">${stepsHtml}</div>
    <p class="note-s">Dates are reminders counted from your moving date, not official deadlines. Rules as of December 2026: confirm your case with MOM, your employer and your landlord. Costs use our <a href="/singapore-salary-calculator.html">salary calculator</a>'s ranges, at S$1 ≈ ₹${RULES.inr}.</p>
  </div>
</div>

<section class="explain">
  <div class="wrap">
    <article class="post-body">
      <h2 id="how-it-works">How we built this plan</h2>
      <p>It's the order we wish we'd had when we moved from India for Sanket's job, put together from our guides: <a href="/blog/moving-to-singapore-from-india.html">moving to Singapore from India</a>, the <a href="/blog/first-30-days-in-singapore.html">first 30 days checklist</a>, <a href="/blog/renting-a-flat-in-singapore.html">renting a flat</a>, the <a href="/blog/dependants-pass-singapore.html">Dependant's Pass</a> and <a href="/blog/schools-for-indian-kids-in-singapore.html">schools for Indian kids</a>. Change any answer and the plan rebuilds itself.</p>
      <p>Cash for your flat is a one-year lease: a deposit of one month's rent, the first month in advance and stamp duty of about 0.4% of the year's rent. An agent fee, if you hire your own agent, comes on top. Temporary stay for your first weeks isn't included.</p>
      <h2 id="faq">FAQs</h2>
      <div class="post-faq">
${faq.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
      <h2 id="more">More tools for your move</h2>
      <p>Check an offer in detail with the <a href="/singapore-salary-calculator.html">salary &amp; EP calculator</a>, estimate your points with the <a href="/compass-score-calculator.html">COMPASS calculator</a>, and see how much a transfer home really costs with the <a href="/sgd-to-inr-transfer-calculator.html">SGD to INR calculator</a>. Still unsure? <a href="/ask-us.html">Ask us</a>.</p>
    </article>
  </div>
</section>
</main>

${footer()}

${SCRIPT}
<script>
(function () {
  var R = ${JSON.stringify(RULES)};
  var buildPlan = ${buildPlan.toString()};
  var KEY = 'll-move-plan-v1';
  var f = document.getElementById('mpForm');
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var sgd = function (n) { return (n < 0 ? '−' : '') + 'S$' + Math.abs(Math.round(n)).toLocaleString('en-US'); };
  var inr = function (n) { var v = Math.abs(Math.round(n * R.inr)); return (n < 0 ? '−' : '') + '₹' + (v >= 100000 ? (v / 100000).toFixed(1) + ' lakh' : v.toLocaleString('en-IN')); };
  var fmt = function (iso, y) { return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: y ? undefined : 'short', day: 'numeric', month: 'short', year: y ? 'numeric' : undefined, timeZone: 'UTC' }); };
  var today = new Date(); today = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())).toISOString().slice(0, 10);
  var store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  var done = store.done || {};
  var plan;
  var FIELDS = [['d', 'date'], ['k', 'kids'], ['sc', 'school'], ['s', 'salary'], ['a', 'age'], ['h', 'home']];
  var RADIOS = ['o', 'w', 'sec'];
  function setRadio(n, v) { var el = f.querySelector('[name="' + n + '"][value="' + v + '"]'); if (el) el.checked = true; }
  function radio(n) { var el = f.querySelector('[name="' + n + '"]:checked'); return el ? el.value : ''; }
  function apply(q) { FIELDS.forEach(function (m) { if (q[m[0]] != null && q[m[0]] !== '') $(m[1]).value = q[m[0]]; }); RADIOS.forEach(function (n) { if (q[n]) setRadio(n, q[n]); }); }
  function read() { var q = {}; FIELDS.forEach(function (m) { q[m[0]] = $(m[1]).value; }); RADIOS.forEach(function (n) { q[n] = radio(n); }); return q; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ q: read(), done: done })); } catch (e) {} }
  function link() { var p = new URLSearchParams(read()); return location.origin + location.pathname + '?' + p.toString(); }

  function render() {
    var q = read();
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(q.d)) return;
    $('kidsRow').hidden = q.w !== 'family';
    plan = buildPlan({ date: q.d, who: q.w, kids: +q.k, age: +q.a, salary: +q.s, sector: q.sec, home: q.h, school: q.sc, offer: q.o }, R);
    var days = Math.round((Date.parse(q.d) - Date.parse(today)) / 86400000);
    $('cdLabel').textContent = 'Moving ' + fmt(q.d, true);
    $('cd').textContent = days > 1 ? days + ' days to go' : days === 1 ? 'Tomorrow!' : days === 0 ? 'Moving day!' : 'Day ' + (1 - days) + ' in Singapore';
    $('checks').innerHTML = plan.checks.map(function (c) { return '<div class="chk ' + (c.ok ? 'ok' : 'no') + '" style="margin-bottom:10px"><i aria-hidden="true">' + (c.ok ? '✓' : '!') + '</i><div><b>' + esc(c.title) + ': ' + (c.ok ? 'looks fine' : 'check this') + '</b><p>' + esc(c.text) + '</p></div></div>'; }).join('');
    var m = plan.money;
    $('mTake').textContent = sgd(m.takeHome); $('mTakeInr').textContent = inr(m.takeHome) + ' after tax';
    $('mCost').textContent = sgd(m.monthly[0]) + '–' + sgd(m.monthly[1]).replace('S$', '');
    $('mCostInr').textContent = m.save[1] < 0 ? 'More than your take-home: review the budget' : 'You could save ' + sgd(Math.max(0, m.save[0])) + '–' + sgd(m.save[1]).replace('S$', '') + ' a month';
    $('mUp').textContent = m.home === 'none' ? 'S$0' : sgd(m.upfront[0]) + '–' + sgd(m.upfront[1]).replace('S$', '');
    $('mUpText').textContent = m.home === 'none' ? 'Your employer pays the rent' : inr(m.upfront[0]) + '–' + inr(m.upfront[1]).replace('₹', '') + ': deposit, first month, stamp duty';
    var next = null, n = 0, html = '';
    plan.phases.forEach(function (p) {
      html += '<section class="ph"><h3>' + esc(p.name) + '</h3><ol>';
      p.steps.forEach(function (s) {
        var d = !!done[s.id]; if (d) n++;
        var cls = d ? 'done' : (!next ? (next = s.id, 'next') : (s.date < today ? 'late' : ''));
        if (cls === 'next' && s.date < today) cls += ' late';
        html += '<li class="st ' + cls + '"><label><input type="checkbox" data-id="' + s.id + '"' + (d ? ' checked' : '') + '><span class="when">' + (cls.indexOf('next') === 0 ? 'Next · ' : '') + fmt(s.date) + '</span><b>' + esc(s.title) + '</b></label><p>' + esc(s.text) + ' <a href="' + s.url + '">' + esc(s.lt) + ' →</a></p></li>';
      });
      html += '</ol></section>';
    });
    $('steps').innerHTML = html;
    var pct = Math.round(n / plan.total * 100);
    $('pct').textContent = pct + '%'; $('ring').style.setProperty('--p', pct);
    $('cdText').textContent = n + ' of ' + plan.total + ' steps done' + (next ? '' : '. You made it!');
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('My Singapore move plan: ' + link());
    save();
  }

  function ics() {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Love and Layovers//Move planner//EN', 'CALSCALE:GREGORIAN'];
    var e = function (s) { return String(s).replace(/[\\\\;,]/g, function (c) { return '\\\\' + c; }); };
    var stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    plan.phases.forEach(function (p) { p.steps.forEach(function (s) {
      var d = s.date.replace(/-/g, ''), n = new Date(Date.parse(s.date) + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
      L.push('BEGIN:VEVENT', 'UID:' + s.id + '-' + d + '@loveandlayover.in', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + n, 'SUMMARY:' + e('Move: ' + s.title), 'DESCRIPTION:' + e(s.text + ' ' + location.origin + s.url), 'END:VEVENT');
    }); });
    L.push('END:VCALENDAR');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.join('\\r\\n')], { type: 'text/calendar' }));
    a.download = 'singapore-move-plan.ics'; document.body.appendChild(a); a.click(); a.remove();
    if (window.gtag) gtag('event', 'move_plan_calendar');
  }

  var qs = new URLSearchParams(location.search), fromUrl = {};
  qs.forEach(function (v, k) { fromUrl[k] = v; });
  if (store.q) apply(store.q);
  if (qs.get('d')) apply(fromUrl);
  else if (!store.q) { var t = new Date(); t.setUTCMonth(t.getUTCMonth() + 3, 1); $('date').value = t.toISOString().slice(0, 10); }
  f.addEventListener('input', render); f.addEventListener('change', render);
  $('steps').addEventListener('change', function (ev) { var id = ev.target.getAttribute('data-id'); if (!id) return; if (ev.target.checked) done[id] = 1; else delete done[id]; render(); });
  $('ics').addEventListener('click', ics);
  $('print').addEventListener('click', function () { window.print(); });
  $('copy').addEventListener('click', function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(link()) : Promise.reject()).then(function () { b.textContent = 'Link copied ✓'; }, function () { prompt('Copy this link', link()); }); if (window.gtag) gtag('event', 'move_plan_share'); });
  render();
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, FILE), page);
console.log(`${FILE} built (${sample.total} steps in the sample plan)`);
