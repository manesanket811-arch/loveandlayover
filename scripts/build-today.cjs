// "What can I do in Singapore today?" (issue #117): singapore-today.html. Places: data/today-places.json, planner: today-plan.cjs.
//   node scripts/build-today.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const { T, DATA, FROM, slot, plan } = require('./today-plan.cjs');

const SITE = 'https://www.loveandlayover.in';
const FILE = 'singapore-today.html';
const URL_ = `${SITE}/${FILE}`;
const INR = 70; // S$1 in rupees, as in the rest of the site's guides
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clock = (m) => { const h = Math.floor(m / 60) % 24, x = m % 60; return `${h % 12 || 12}${x ? '.' + String(x).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
const P = Object.fromEntries(T.places.map((p) => [p.id, p]));
const money = (p) => p.meal ? p.food : p.price || (p.a ? 'S$' + p.a : 'Free');

// Ready plans in the page itself, for a normal Wednesday
const READY = [
  ['A first day in Singapore', 'For a couple in dry weather, from morning until night.', { hours: 13, who: 0, budget: 100 }],
  ['A free day', 'No tickets at all. You pay only for trains and food.', { hours: 9, who: 0, budget: 0 }],
  ['A rainy day', 'Indoors and close to the MRT, with tickets up to S$50.', { hours: 9, who: 0, budget: 50, rain: 2 }],
  ['A day with small children', 'Shorter walks and indoor breaks in the hot hours.', { hours: 9, who: 1, budget: 100 }],
  ['An easy day with parents', 'Culture, gardens and Indian food, without rushing.', { hours: 9, who: 3, budget: 50 }],
  ['One free evening', 'Five hours from 5pm, no tickets.', { start: 1020, hours: 5, who: 0, budget: 0, like: ['views'] }],
].map(([t, d, o]) => [t, d, plan({ start: 540, day: 3, date: '2027-12-01', rain: 0, from: 0, like: [], skip: [], ...o }, DATA)]);
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hours = (p) => (p.shows ? 'Shows ' + p.shows.map(clock).join(', ') + (p.late ? `, ${clock(p.late)} on Friday and Saturday` : '') : p.open[0][1] - p.open[0][0] >= 1440 ? 'All day and night' : `${clock(p.open[0][0])}–${clock(p.open.at(-1)[1])}`) + (p.closed ? `, closed ${p.closed.map((d) => days[d]).join(', ')}` : '');
const visit = T.places.filter((p) => !p.meal);

const title = 'What to Do in Singapore Today: Free Day Planner';
const desc = 'Tell us your time, weather, budget and who is with you. Get a timed Singapore plan with trains, tickets in rupees and a rain backup. Free.';
if (title.length > 60 || desc.length > 155) throw new Error('Title or description too long');
const faq = [
  ['What can I do in Singapore when it rains?', 'Go indoors: the Flower Dome and Cloud Forest, Jewel at Changi Airport, ArtScience Museum, the Oceanarium, National Gallery or the malls on Orchard Road. Heavy rain often passes in an hour or two, so keep outdoor plans for later in the day.'],
  ['What can I do in Singapore for free?', 'The Botanic Gardens, Merlion Park, Little India, Chinatown, Kampong Glam, Jewel, Sentosa’s beaches and the evening light shows at Marina Bay cost nothing.'.replace('’', "'")],
  ['What can I do in Singapore at night?', 'See the Spectra show at Marina Bay Sands, take a river cruise, walk along Clarke Quay, visit the Night Safari, or shop at Mustafa Centre, which is open all night.'],
  ['How many places can I visit in one day?', 'Three or four, plus meals. Travel between areas usually takes 20 to 30 minutes, and the heat slows everyone down. With children or parents, plan two or three.'],
  ['Does the planner use the real weather?', 'Yes. It reads the forecast from the Meteorological Service Singapore when you open the page. You can also choose dry or raining yourself.'],
  ['Are the opening hours always right?', 'We checked them in December 2026, but places close for events and repairs. Check the place\'s own website before you travel far for it.'],
];
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;
const seg = (name, opts, on) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const LIKES = [['views', 'Views and photos'], ['nature', 'Gardens and nature'], ['culture', 'Temples and culture'], ['shop', 'Shopping'], ['fun', 'Rides and animals']];
const table = (r) => `<div class="table-wrap"><table style="min-width:0">
<tr><th>Time</th><th>What</th><th>Ticket</th></tr>
${r.stops.map((x) => `<tr><td>${clock(x.start)}</td><td><strong>${esc(P[x.id].name)}</strong></td><td>${x.a ? 'S$' + x.a : money(P[x.id])}</td></tr>`).join('\n')}
</table></div>`;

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
<meta property="og:image" content="${SITE}/images/og/singapore-today.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/singapore-today.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
${ld({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'What can I do in Singapore today?', url: URL_, applicationCategory: 'TravelApplication', operatingSystem: 'Any', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' }, publisher: { '@id': `${SITE}/#organization` } })}
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
${ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${SITE}/tools.html` },
  { '@type': 'ListItem', position: 3, name: 'What to do today', item: URL_ }] })}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=11">
<style>
  .sh { background: var(--deep, #0b1526) url('/images/destinations/merlion-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .sh { background-image: url('/images/destinations/m/merlion-hero.webp'); } }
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
  .seg { display: flex; gap: 6px; flex-wrap: wrap; } .seg label { flex: 1; min-width: 84px; position: relative; }
  .seg input { position: absolute; opacity: 0; pointer-events: none; }
  .seg span { display: block; text-align: center; padding: 11px 6px; border: 1px solid var(--line); border-radius: 12px; font-size: .86rem; font-weight: 600; color: var(--ink-soft); cursor: pointer; height: 100%; }
  .seg input:checked + span { background: #a8470a; border-color: #a8470a; color: #fff; }
  .seg input:focus-visible + span { outline: 3px solid rgba(181,86,26,.5); outline-offset: 2px; }
  .two .seg label { flex: 1 1 45%; }
  .f .tick { display: flex; gap: 10px; align-items: center; font-weight: 600; font-size: .92rem; color: var(--ink-soft); padding: 7px 0; } .tick input { width: 20px; height: 20px; flex: none; accent-color: #a8470a; }
  .res { display: flex; flex-direction: column; gap: 14px; }
  .r { padding: 18px 20px; } .r p { font-size: .94rem; color: var(--ink-soft); margin-top: 6px; }
  .r-main { background: var(--deep, #0b1526); border-color: rgba(255,255,255,.14); } .r-main small { font-size: .74rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.72); }
  .r-main b { display: block; font-family: var(--serif); font-size: 1.9rem; font-weight: 900; line-height: 1.15; margin-top: 6px; color: #fff; } .r-main p { color: rgba(255,255,255,.86); }
  .acts { display: flex; gap: 10px; flex-wrap: wrap; } .acts > * { flex: 1 1 200px; text-align: center; }
  .note-s { font-size: .82rem; color: var(--muted); }
  .calc [hidden] { display: none !important; }
  .explain { padding-bottom: 72px; } .explain .post-body { max-width: 860px; }
  @media (max-width: 920px) { .calc { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 480px) { .panel { padding: 18px; } }
  .st { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 14px; } .st time { font-weight: 800; font-size: .92rem; color: var(--ink); padding-top: 1px; }
  .st h3 { font-family: var(--serif); font-size: 1.2rem; line-height: 1.25; color: var(--ink); margin: 0; } .st p { margin-top: 5px; }
  .st .fx { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; } .st .fx span { font-size: .8rem; font-weight: 700; padding: 5px 10px; border-radius: 999px; background: var(--sand, #f5efe6); color: var(--ink-soft); }
  .st .warn { font-weight: 600; color: var(--ink); } .st .ln { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 10px; } .st .ln a, .st .ln button { font: inherit; font-size: .88rem; font-weight: 700; color: var(--accent-ink, var(--accent)); background: none; border: 0; padding: 7px 0; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .see { display: none; } .r-main { scroll-margin-top: 90px; }
  @media (max-width: 920px) { .see { display: block; text-align: center; margin-top: 6px; } }
  .go { font-size: .84rem; color: var(--muted); padding: 0 20px; } .wx { font-weight: 600; }
  @media (max-width: 480px) { .st { grid-template-columns: minmax(0, 1fr); gap: 4px; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('travel')}

<main id="main">
<section class="sh">
  <div class="wrap">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/tools.html">Free tools</a> › What to do today</nav>
    <h1>What can I do in Singapore <em>today?</em></h1>
    <p>Tell us how much time you have and who's with you. We'll check the weather and give you a plan with times, trains, tickets and a backup for rain.</p>
  </div>
</section>

<div class="wrap calc">
  <form class="panel" id="td" onsubmit="return false" aria-label="Your day">
    <h2>Your day</h2>
    <div class="f two"><span class="lbl">When?</span>${seg('when', [['now', 'Now'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']], 'now')}<small id="whenN"></small></div>
    <div class="f two"><span class="lbl">How much time?</span>${seg('hours', [['3', '3 hours'], ['5', 'Half a day'], ['9', 'Full day'], ['13', 'Day and night']], '5')}</div>
    <div class="f two"><span class="lbl">Who's going?</span>${seg('who', [['0', 'Couple or friends'], ['1', 'With small children'], ['2', 'With teenagers'], ['3', 'With parents']], '0')}</div>
    <div class="f"><span class="lbl">Weather</span>${seg('rain', [['auto', 'Check for me'], ['0', 'Dry'], ['2', 'Raining']], 'auto')}<small id="wx" class="wx" aria-live="polite">Checking the forecast…</small></div>
    <div class="f two"><span class="lbl">Tickets, for each adult</span>${seg('budget', [['0', 'Free only'], ['50', 'Up to S$50'], ['100', 'Up to S$100'], ['999', 'No limit']], '50')}</div>
    <div class="f"><label for="from">Where are you starting?</label><select id="from">${FROM.map((f, i) => `<option value="${i}">${esc(f[1])}</option>`).join('')}</select></div>
    <div class="f"><span class="lbl">What do you enjoy? (optional)</span>${LIKES.map(([v, l]) => `<label class="tick"><input type="checkbox" name="like" value="${v}"> <span>${l}</span></label>`).join('')}</div>
    <a class="btn btn-primary see" href="#plan">See my plan ↓</a>
  </form>

  <div class="res">
    <div class="r r-main" id="plan" aria-live="polite"><small id="sumK">Your plan</small><b id="sumT">Your day in Singapore</b><p id="sumP"></p></div>
    <div id="cards" class="res"></div>
    <div class="acts"><button class="btn btn-primary" type="button" id="again">Show me another plan</button><button class="btn btn-ghost" type="button" id="reset" hidden>Bring back all places</button></div>
    <div class="acts"><a class="btn btn-ghost" id="wa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a><button class="btn btn-ghost" type="button" id="shareImg">Save as an image</button><button class="btn btn-ghost" type="button" id="copy">Copy the link</button></div>
    <p class="note-s">Hours and prices were checked in December 2026 and can change, so check the place's website before you go. Travel times are estimates that include the walk. Your choices stay in this page's link; we don't collect them.</p>
  </div>
</div>

<section class="explain">
  <div class="wrap">
    <article class="post-body">
      <h2 id="ready">Six ready plans</h2>
      <p>Short on time? Follow one of these. They start in Bugis at 9am unless we say so. Prices are for one adult tourist, without food and trains.</p>
${READY.map(([t, d, r]) => `      <h3>${esc(t)}</h3>
      <p>${esc(d)} <strong>Tickets: ${r.a ? `S$${r.a} (₹${(r.a * INR).toLocaleString('en-IN')})` : 'free'}.</strong></p>
      ${table(r)}`).join('\n')}
      <h2 id="places">All ${visit.length} places in the planner</h2>
      <p>These are the hours we plan within. Some places stay open longer.</p>
      <div class="table-wrap"><table style="min-width:0">
<tr><th>Place</th><th>When to go</th><th>Ticket</th></tr>
${visit.map((p) => `<tr><td><strong>${esc(p.name)}</strong><br>${esc(p.st)} MRT</td><td>${hours(p)}</td><td>${money(p)}</td></tr>`).join('\n')}
      </table></div>
      <h2 id="how">How it works</h2>
      <ul>
        <li><strong>Opening hours:</strong> a place appears only if you can arrive and finish before it closes.</li>
        <li><strong>Weather:</strong> the forecast comes from the Meteorological Service Singapore. If it's raining now, we use only indoor and covered places. If showers are likely later, we prefer them.</li>
        <li><strong>Travel:</strong> train time from our own MRT network, plus the wait and the walk.</li>
        <li><strong>Heat:</strong> outdoor places score lower from late morning to mid-afternoon, more so with children and parents.</li>
        <li><strong>Meals:</strong> we add lunch and dinner near where you'll be. Food isn't part of the ticket budget.</li>
      </ul>
      <h2 id="faq">FAQs</h2>
      <div class="post-faq">
${faq.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
      <h2 id="more">Plan the rest of your trip</h2>
      <p>See <a href="/blog/singapore-attraction-tickets-worth-it.html">which tickets are worth it</a>, our <a href="/blog/singapore-5-day-itinerary.html">5-day plan</a>, <a href="/singapore-this-month.html">what's on this month</a> and the <a href="/blog/singapore-mrt-map-and-guide.html">MRT map</a>. Not booked yet? Try the <a href="/singapore-trip-cost-calculator.html">trip cost calculator</a> and <a href="/blog/where-to-stay-in-singapore-for-indians.html">where to stay</a>.</p>
      <p class="note-s">Weather: Meteorological Service Singapore, through <a href="https://data.gov.sg/" target="_blank" rel="noopener">data.gov.sg</a>, under the Singapore Open Data Licence. Hours come from the places' own websites where we could open them, and from 2026 visitor guides for the rest.</p>
    </article>
  </div>
</section>
</main>

${footer()}

${SCRIPT}
<script src="/js/share-card.js"></script>
<script>
(function () {
  var N = ${JSON.stringify(DATA)};
  var slot = ${slot.toString()};
  var plan = ${plan.toString()};
  var $ = function (id) { return document.getElementById(id); }, f = $('td'), P = {}, skip = [], used = false, wx = null, wxFail = false, last = null, info = null;
  N.places.forEach(function (p) { P[p.id] = p; });
  var LIKES = ${JSON.stringify(LIKES.map((l) => l[0]))}, WHO = ['couple', 'children', 'teenagers', 'parents'];
  var pick = function (n) { return f.querySelector('[name="' + n + '"]:checked').value; };
  var likes = function () { return [].map.call(f.querySelectorAll('[name="like"]:checked'), function (e) { return e.value; }); };
  var clock = function (m) { var h = Math.floor(m / 60) % 24, x = m % 60; return (h % 12 || 12) + (x ? '.' + (x < 10 ? '0' : '') + x : '') + (h < 12 ? 'am' : 'pm'); };
  var inr = function (n) { return '₹' + (n * ${INR}).toLocaleString('en-IN'); };
  var sg = function (add) { return new Date(Date.now() + 8 * 3600e3 + (add || 0) * 864e5); }; // read with getUTC…
  var wet = function (t) { return /rain|shower|thunder/i.test(t || ''); };
  var link = function (all) {
    var p = new URLSearchParams({ t: pick('when'), h: pick('hours'), g: pick('who'), w: pick('rain'), b: pick('budget'), o: N.from[+$('from').value][0] });
    if (likes().length) p.set('l', likes().join('-')); if (skip.length) p.set('x', skip.join('.'));
    return location.origin + location.pathname + '?' + p;
  };
  // The forecast for the hours of the plan: [0 dry, 1 showers possible, 2 raining, what to say]
  function weather(start, hours, day, now) {
    if (!wx) return [0, wxFail ? "We can't reach the weather service, so we planned for dry weather." : 'Checking the forecast…'];
    if (now && !day && wet(wx.two)) return [2, 'Next 2 hours: ' + wx.two + '. Planned indoors.'];
    var d = Date.parse(sg(day).toISOString().slice(0, 10) + 'T00:00:00+08:00'), a = d + start * 6e4, b = a + hours * 36e5, seen = null, rain = null;
    wx.day.forEach(function (p) { if (Date.parse(p.end) > a && Date.parse(p.start) < b) { seen = seen || p.text; if (wet(p.text)) rain = rain || p.text; } });
    return rain ? [1, 'Forecast: ' + rain + '. We chose more indoor places.'] : [0, seen ? 'Forecast: ' + seen.replace(/ \\((Day|Night)\\)/, '') + '.' : 'No forecast that far ahead, so we planned for dry weather.'];
  }
  var maps = function (p) { return 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + encodeURIComponent(p.name.replace(/^Eat (at the|at an|at|in|around|by the) /, '') + ', Singapore'); };
  function card(x, i) {
    var p = P[x.id], cost = p.meal ? 'Food ' + p.food + ' each' : x.a ? 'S$' + x.a + ' (' + inr(x.a) + ')' + (pick('who') === '1' && x.c ? ', child S$' + x.c : '') : 'Free';
    var from = i ? P[last.stops[i - 1].id] : null, same = x.go === 10;
    return '<p class="go">' + (same ? '↓ About 10 minutes on foot or nearby' : '↓ About ' + x.go + ' minutes by MRT to ' + p.st + (p.area === 'mandai' ? ', then the bus' : ', with the walk')) + (x.wait > 9 ? ', then a short wait' : '') + '</p>'
      + '<div class="r st"><time>' + clock(x.start) + '</time><div><h3>' + p.name + '</h3><p>' + p.why + '</p>'
      + (x.note ? '<p class="warn">' + x.note + '</p>' : '') + (p.tip ? '<p><strong>Good to know:</strong> ' + p.tip + '</p>' : '')
      + '<div class="fx"><span>' + (x.end - x.start >= 120 ? 'About ' + Math.round((x.end - x.start) / 30) / 2 + ' hours' : x.end - x.start + ' minutes') + '</span><span>' + cost + '</span><span>' + ['Outdoors', 'Partly covered', 'Indoors'][p.w] + '</span></div>'
      + (x.b ? '<p><strong>If it rains:</strong> go to ' + P[x.b].name + ' instead.</p>' : '')
      + '<div class="ln"><a href="' + maps(p) + '" target="_blank" rel="noopener">Directions<span class="sr-only"> to ' + p.name + '</span></a><a href="' + p.link + '">Read more<span class="sr-only"> about ' + p.name + '</span></a><button type="button" data-skip="' + p.id + '">Swap this<span class="sr-only">: ' + p.name + '</span></button></div></div></div>';
  }
  function make(o) { return plan(o, N); }
  function render() {
    var n = sg(), now = n.getUTCHours() * 60 + n.getUTCMinutes(), when = pick('when'), s = slot(when, now), hours = +pick('hours'), d = sg(s[1]), auto = pick('rain') === 'auto';
    var w = weather(s[0], hours, s[1], when === 'now'), day = s[1] ? 'tomorrow' : 'today';
    var o = { start: s[0], hours: hours, day: d.getUTCDay(), date: d.toISOString().slice(0, 10), rain: auto ? w[0] : +pick('rain'), who: +pick('who'), budget: +pick('budget'), from: +$('from').value, like: likes(), skip: skip };
    $('wx').textContent = auto ? w[1] : pick('rain') === '2' ? 'Only indoor and covered places.' : 'Planned for dry weather.';
    $('whenN').textContent = (s[1] ? "It's late for that today, so this is for tomorrow, " : 'Today, ') + 'from ' + clock(s[0]) + ' Singapore time.';
    var r = make(o); last = r; info = { o: o, day: day };
    $('reset').hidden = !skip.length;
    if (!r) { $('sumK').textContent = 'No plan yet'; $('sumT').textContent = 'Nothing left that fits'; $('sumP').textContent = skip.length ? 'You have swapped out everything that fits. Bring back all places, or change your choices.' : 'Try more time, a bigger ticket budget or an earlier start.'; $('cards').innerHTML = ''; return; }
    var go = r.stops.filter(function (x) { return !P[x.id].meal; }).length, kids = o.who === 1 && r.a && r.c !== null;
    $('sumK').textContent = 'Your plan for ' + day;
    $('sumT').textContent = go + (go === 1 ? ' place' : ' places') + (r.stops.length > go ? ' and a meal'.replace('a meal', r.stops.length - go > 1 ? 'two meals' : 'a meal') : '');
    $('sumP').textContent = 'From ' + clock(o.start) + ' to about ' + clock(r.end) + '. ' + (r.a ? 'Tickets: S$' + r.a + ' (' + inr(r.a) + ') for each adult' + (kids ? ' and S$' + r.c + ' (' + inr(r.c) + ') for each child' : '') + '.' : 'No tickets to buy.') + ' Food and trains are extra.';
    $('cards').innerHTML = r.stops.map(card).join('');
    if (used) history.replaceState(null, '', link());
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Our plan for ' + day + ' in Singapore 🇸🇬\\n' + r.stops.map(function (x) { return clock(x.start) + ' ' + P[x.id].name; }).join('\\n') + '\\nMake yours: ' + link());
  }
  function touch() { if (!used && window.gtag) gtag('event', 'today_plan'); used = true; }

  var q = new URLSearchParams(location.search);
  [['t', 'when'], ['h', 'hours'], ['g', 'who'], ['w', 'rain'], ['b', 'budget']].forEach(function (m) { [].forEach.call(f.querySelectorAll('[name="' + m[1] + '"]'), function (el) { if (el.value === q.get(m[0])) el.checked = true; }); });
  N.from.forEach(function (x, i) { if (x[0] === q.get('o')) $('from').value = i; });
  (q.get('l') || '').split('-').forEach(function (v) { [].forEach.call(f.querySelectorAll('[name="like"]'), function (el) { if (el.value === v) el.checked = true; }); });
  skip = (q.get('x') || '').split('.').filter(function (v) { return P[v]; });

  f.addEventListener('input', function () { touch(); render(); });
  $('cards').addEventListener('click', function (e) { var b = e.target.closest('[data-skip]'); if (!b) return; skip.push(b.getAttribute('data-skip')); touch(); render(); $('sumT').scrollIntoView({ block: 'center' }); });
  $('again').addEventListener('click', function () { if (last) last.stops.forEach(function (x) { if (!P[x.id].meal) skip.push(x.id); }); touch(); render(); if (!last) { skip = []; render(); } $('sumT').scrollIntoView({ block: 'center' }); });
  $('reset').addEventListener('click', function () { skip = []; touch(); render(); });
  $('copy').addEventListener('click', function () {
    var b = this; (navigator.clipboard ? navigator.clipboard.writeText(link()) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy the link'; }, 2000); }, function () { prompt('Copy this:', link()); });
  });
  if (window.LLShareCard) window.LLShareCard.attach($('shareImg'), function () {
    var l = last ? last.stops : [];
    return { kicker: 'Our plan for ' + info.day + ' in Singapore', title: l.length ? P[l[0].id].name : 'Singapore', big: last && last.a ? 'Tickets S$' + last.a + ' each' : 'No tickets to buy', lines: l.slice(0, 6).map(function (x) { return [clock(x.start), P[x.id].name]; }), url: 'loveandlayover.in/singapore-today', file: 'my-singapore-day', text: 'Our plan for ' + info.day + ' in Singapore. Make yours: ' + link(), event: 'today_plan' };
  });
  else $('shareImg').hidden = true;
  render();

  // Live forecast: the next 2 hours in the city, and the next 24 hours for the south of the island
  var api = 'https://api-open.data.gov.sg/v2/real-time/api/', get = function (u) { return fetch(api + u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
  if (window.fetch) Promise.all([get('two-hr-forecast').catch(function () { return null; }), get('twenty-four-hr-forecast')]).then(function (d) {
    var it = d[0] && d[0].data && d[0].data.items, c = it && it[0] && it[0].forecasts.filter(function (x) { return x.area === 'City'; })[0];
    wx = { two: c ? c.forecast : '', day: d[1].data.records[0].periods.map(function (p) { return { start: p.timePeriod.start, end: p.timePeriod.end, text: p.regions.south.text }; }) };
    if (pick('rain') === 'auto') render();
  }).catch(function () { wxFail = true; if (pick('rain') === 'auto') render(); });
  else { wxFail = true; render(); }
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, FILE), page);
console.log(`${FILE} built (${visit.length} places, checked ${T.checked})`);
