// Area finder (issue #98): singapore-area-finder.html. Data in data/areas.json, matching in area-finder.cjs.
//   node scripts/build-area-finder.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const { DATA, travel, suggest } = require('./area-finder.cjs');
const { months, areas } = require('../data/areas.json');

const SITE = 'https://www.loveandlayover.in';
const FILE = 'singapore-area-finder.html';
const URL_ = `${SITE}/${FILE}`;
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sgd = (n) => 'S$' + Math.round(n).toLocaleString('en-US');
const mon = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const PERIOD = `${mon(months[0])} to ${mon(months[1])}`;
const about = (m) => (m < 3 ? 'in the same area' : `about ${Math.max(5, Math.round(m / 5) * 5)} min`);

// Offices people look for: [station, label]
const OFFICES = [
  ['Raffles Place', 'Raffles Place (CBD)'], ['Downtown', 'Marina Bay Financial Centre (Downtown)'], ['Tanjong Pagar', 'Tanjong Pagar'], ['one-north', 'one-north, Fusionopolis, Biopolis'], ['Expo', 'Changi Business Park (Expo)'],
  ['Labrador Park', 'Mapletree Business City (Labrador Park)'], ['Orchard', 'Orchard Road'], ['Novena', 'Novena'], ['Paya Lebar', 'Paya Lebar'], ['Tai Seng', 'Tai Seng'], ['Tampines', 'Tampines'], ['Changi Airport', 'Changi Airport'],
  ['Punggol Coast', 'Punggol Digital District (Punggol Coast)'], ['Woodlands', 'Woodlands'], ['Jurong East', 'Jurong East'], ['Boon Lay', 'Jurong and NTU (Boon Lay)'], ['Tuas Link', 'Tuas (Tuas Link)'], ['Kent Ridge', 'NUS and NUH (Kent Ridge)'],
];
for (const [s] of OFFICES) if (!DATA.names.includes(s)) throw new Error('No station: ' + s);
const others = DATA.names.filter((n) => !OFFICES.some((o) => o[0] === n)).sort((a, b) => a.localeCompare(b));
const officeOptions = (on, none) => `<option value="">${none}</option><optgroup label="Popular places to work">${OFFICES.map(([v, l]) => `<option value="${esc(v)}"${v === on ? ' selected' : ''}>${esc(l)}</option>`).join('')}</optgroup><optgroup label="All other MRT stations">${others.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`;

// Where each area is described in the area guide
const GUIDE = '/blog/where-to-live-in-singapore-for-indians.html';
const ANCHOR = {
  'little-india': 'little-india-and-farrer-park-closest-to-home', kallang: 'little-india-and-farrer-park-closest-to-home', punggol: 'punggol-and-sengkang-new-towns-for-young-families', sengkang: 'punggol-and-sengkang-new-towns-for-young-families',
  serangoon: 'serangoon-and-hougang-well-connected-and-calm', hougang: 'serangoon-and-hougang-well-connected-and-calm', tampines: 'tampines-bedok-and-pasir-ris-the-east', bedok: 'tampines-bedok-and-pasir-ris-the-east', 'pasir-ris': 'tampines-bedok-and-pasir-ris-the-east',
  'marine-parade': 'east-coast-and-marine-parade-sea-caf-s-and-condos', woodlands: 'woodlands-yishun-and-sembawang-lowest-rents', yishun: 'woodlands-yishun-and-sembawang-lowest-rents', sembawang: 'woodlands-yishun-and-sembawang-lowest-rents',
  'jurong-east': 'jurong-and-clementi-for-jobs-in-the-west', 'jurong-west': 'jurong-and-clementi-for-jobs-in-the-west', clementi: 'jurong-and-clementi-for-jobs-in-the-west', queenstown: 'queenstown-bukit-merah-and-toa-payoh-near-the-city', 'bukit-merah': 'queenstown-bukit-merah-and-toa-payoh-near-the-city', 'toa-payoh': 'queenstown-bukit-merah-and-toa-payoh-near-the-city',
};

// Static tables: the lowest 4-room rents within 40 minutes of each big office area
const POP = [['Raffles Place', 'Raffles Place and the city'], ['one-north', 'one-north'], ['Expo', 'Changi Business Park'], ['Labrador Park', 'Mapletree Business City'], ['Jurong East', 'Jurong East']];
const near = POP.map(([s, label]) => [label, suggest({ size: '4', budget: 99999, offices: [s], max: 40, care: [] }, DATA).filter((r) => r.rideOk).sort((a, b) => a.rent - b.rent || a.worst - b.worst).slice(0, 5)]);
const by = (k) => areas.filter((a) => a.rents[k]).sort((a, b) => a.rents[k] - b.rents[k]);
const low = by('4'), cheap = low.slice(0, 3), dear = low.at(-1);
const names = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];

const title = 'Which Area of Singapore Suits Me? Free Area Finder';
const desc = 'Enter your rent budget, office and what matters to you. Get the three Singapore areas that fit, with official HDB rents and train times. Free.';
if (desc.length > 155) throw new Error('Description too long: ' + desc.length);
const faq = [
  ['Which area in Singapore has the lowest rent?', `For a 4-room HDB flat, ${names(cheap.map((a) => a.name))} have the lowest rents, from ${sgd(cheap[0].rents['4'])} a month (median, ${PERIOD}). ${dear.name} is the most expensive, at ${sgd(dear.rents['4'])}.`],
  ['Which area is best if I work in the CBD?', `If you want a low rent within about 40 minutes of Raffles Place, start with ${names(near[0][1].slice(0, 3).map((r) => r.name))}. For a shorter ride, look at Kallang, Tiong Bahru and Queenstown, where rents are higher.`],
  ['Where should I live if I work at Changi Business Park?', `Tampines and Bedok are closest: the Downtown and East-West lines go to Expo station, next to the business park. ${near[2][1][0].name} has the lowest 4-room rent within about 40 minutes, at ${sgd(near[2][1][0].rent)}.`],
  ['Does the area finder include condos?', 'No. The rents are for whole HDB flats, because HDB publishes them area by area. Condos in the same area cost more. The train times, temples and schools are the same for both.'],
  ['How accurate are the train times?', 'They are estimates for the train ride and changes between lines, worked out from the official timetable and the distance between stations. Add the wait and your walk at both ends, and try the journey once before you sign.'],
];
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;
const seg = (name, opts, on) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const CARE = [['direct', 'One train, no change'], ['food', 'Close to Little India'], ['temple', 'A Hindu temple nearby'], ['school', 'An Indian school nearby'], ['jb', 'Easy trips to Johor Bahru']];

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
<meta property="og:image" content="${SITE}/images/og/singapore-area-finder.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/singapore-area-finder.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
${ld({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Singapore area finder', url: URL_, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' }, publisher: { '@id': `${SITE}/#organization` } })}
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
${ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${SITE}/tools.html` },
  { '@type': 'ListItem', position: 3, name: 'Area finder', item: URL_ }] })}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=11">
<style>
  .sh { background: var(--deep, #0b1526) url('/images/destinations/singapore-hdb-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .sh { background-image: url('/images/destinations/m/singapore-hdb-hero.webp'); } }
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
  .step { display: flex; align-items: center; gap: 12px; } .step output { font-family: var(--serif); font-size: 1.5rem; font-weight: 900; min-width: 4.4ch; text-align: center; color: var(--ink); white-space: nowrap; }
  .step button { width: 46px; height: 46px; flex: none; border-radius: 50%; border: 1px solid var(--line); background: none; font-size: 1.4rem; line-height: 1; color: var(--ink); cursor: pointer; }
  .step input { flex: 1; min-width: 0; accent-color: #a8470a; height: 30px; }
  .seg { display: flex; gap: 6px; flex-wrap: wrap; } .seg label { flex: 1; min-width: 84px; position: relative; }
  .seg input { position: absolute; opacity: 0; pointer-events: none; }
  .seg span { display: block; text-align: center; padding: 11px 6px; border: 1px solid var(--line); border-radius: 12px; font-size: .86rem; font-weight: 600; color: var(--ink-soft); cursor: pointer; height: 100%; }
  .seg input:checked + span { background: #a8470a; border-color: #a8470a; color: #fff; }
  .seg input:focus-visible + span, .step button:focus-visible { outline: 3px solid rgba(181,86,26,.5); outline-offset: 2px; }
  .two .seg label { flex: 1 1 45%; }
  .f .tick { display: flex; gap: 10px; align-items: center; font-weight: 600; font-size: .92rem; color: var(--ink-soft); padding: 7px 0; } .tick input { width: 20px; height: 20px; flex: none; accent-color: #a8470a; }
  .res { display: flex; flex-direction: column; gap: 14px; }
  .r { padding: 18px 20px; } .r p { font-size: .94rem; color: var(--ink-soft); margin-top: 6px; }
  .r-main { background: var(--deep, #0b1526); border-color: rgba(255,255,255,.14); } .r-main small { font-size: .74rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.72); }
  .r-main b { display: block; font-family: var(--serif); font-size: 1.9rem; font-weight: 900; line-height: 1.15; margin-top: 6px; color: #fff; } .r-main p { color: rgba(255,255,255,.86); }
  .top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; } .ar h3 { font-family: var(--serif); font-size: 1.25rem; line-height: 1.25; color: var(--ink); margin: 0; }
  .pill { flex: none; font-size: .8rem; font-weight: 800; padding: 6px 11px; border-radius: 999px; background: #dcfce7; color: #166534; } .pill.no { background: #ffedd5; color: #9a3412; }
  .ar ul { list-style: none; margin: 12px 0; padding: 0; } .ar li { display: flex; justify-content: space-between; gap: 14px; font-size: .92rem; color: var(--ink-soft); padding: 8px 0; border-top: 1px dashed var(--line); } .ar li b { color: var(--ink); text-align: right; }
  .ar a { font-weight: 700; color: var(--accent-ink, var(--accent)); }
  .acts { display: flex; gap: 10px; flex-wrap: wrap; } .acts > * { flex: 1 1 200px; text-align: center; }
  .note-s { font-size: .82rem; color: var(--muted); }
  .calc [hidden] { display: none !important; }
  .all { padding-bottom: 34px; } .all .post-body { max-width: var(--wrap, 1180px); } .all h2 { margin: 0 0 12px; } .all .no { color: var(--muted); }
  .explain { padding-bottom: 72px; } .explain .post-body { max-width: 860px; }
  @media (max-width: 920px) { .calc { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 560px) { .all table { min-width: 0; width: 100%; } .all table th, .all table td { padding: 10px 8px; font-size: .86rem; line-height: 1.4; } }
  @media (max-width: 480px) { .panel { padding: 18px; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('move')}

<main id="main">
<section class="sh">
  <div class="wrap">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/tools.html">Free tools</a> › Area finder</nav>
    <h1>Which area of Singapore <em>suits you?</em></h1>
    <p>Tell us your rent budget, where you work and what matters to you. We'll compare ${areas.length} areas using official HDB rents and train times, and show you the three that fit best.</p>
  </div>
</section>

<div class="wrap calc">
  <form class="panel" id="af" onsubmit="return false" aria-label="What you need">
    <h2>What you need</h2>
    <div class="f two"><span class="lbl">Your home</span>${seg('size', [['share', 'Shared flat'], ['3', '2-bedroom'], ['4', '3-bedroom'], ['5', 'Bigger 3-bedroom']], '4')}<small id="sizeN"></small></div>
    <div class="f"><label for="budget">Rent you can pay each month</label><div class="step"><button type="button" id="less" aria-label="S$50 less">−</button><output id="budgetN" for="budget">S$3,400</output><button type="button" id="more" aria-label="S$50 more">+</button><input type="range" id="budget" min="800" max="6000" step="50" value="3400"></div></div>
    <div class="f"><label for="o1">Your office</label><select id="o1">${officeOptions('Raffles Place', "I don't know yet, or I work from home")}</select></div>
    <div class="f"><label for="o2">Your partner's office</label><select id="o2">${officeOptions('', 'No second office')}</select></div>
    <div class="f"><span class="lbl">Longest train ride</span>${seg('max', [['30', '30 min'], ['45', '45 min'], ['60', '1 hour']], '45')}</div>
    <div class="f"><span class="lbl">What else matters?</span>${CARE.map(([v, l]) => `<label class="tick"><input type="checkbox" name="care" value="${v}"> <span>${l}</span></label>`).join('')}</div>
  </form>

  <div class="res">
    <div class="r r-main" aria-live="polite"><small>Your best match</small><b id="sumT">Your areas</b><p id="sumP"></p></div>
    <div id="cards" class="res"></div>
    <div class="acts"><a class="btn btn-primary" id="wa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a><button class="btn btn-ghost" type="button" id="shareImg">Save as an image</button><button class="btn btn-ghost" type="button" id="copy">Copy the link</button></div>
    <p class="note-s">Rents are the middle rent for whole HDB flats, ${PERIOD}. Train times are estimates, without the wait and the walk. Your choices stay in this page's link; we don't collect them.</p>
  </div>
</div>

<section class="all"><div class="wrap post-body">
  <h2>All ${areas.length} areas for your choices</h2>
  <div class="table-wrap"><table><thead><tr><th>Area</th><th>Rent</th><th id="rideH">Train ride</th><th>Fits?</th></tr></thead><tbody id="allB"></tbody></table></div>
</div></section>

<section class="explain">
  <div class="wrap">
    <article class="post-body">
      <h2 id="offices">Lowest rents near each office area</h2>
      <p>These areas have the lowest rents for a 4-room HDB flat (three bedrooms) with a train ride of 40 minutes or less.</p>
${near.map(([label, l]) => `      <h3>If you work at ${esc(label)}</h3>
      <div class="table-wrap"><table>
<tr><th>Area</th><th>4-room rent</th><th>Train ride</th></tr>
${l.map((r) => `<tr><td><strong>${esc(r.name)}</strong></td><td>${sgd(r.rent)}</td><td>${about(r.worst)} from ${esc(r.station)}${r.rides[0][1] ? `, ${r.rides[0][1]} change${r.rides[0][1] > 1 ? 's' : ''}` : ', no change'}</td></tr>`).join('\n')}
      </table></div>`).join('\n')}
      <h2 id="how">How we work it out</h2>
      <ul>
        <li><strong>Rent:</strong> the middle rent for whole HDB flats approved from ${PERIOD}, from HDB's open data. Half of the flats cost less and half cost more. A shared flat is a third of the 4-room rent.</li>
        <li><strong>Train ride:</strong> an estimate based on SBS Transit's official timetable, published journey times and the distance between stations. We add 5 minutes for each change.</li>
        <li><strong>Temples and schools:</strong> the straight-line distance from the MRT station. The schools are GIIS, DPS, NPS and Yuvabharathi.</li>
        <li><strong>Order:</strong> areas within your budget and ride time come first. Then a shorter ride, a lower rent and the things you ticked move an area up.</li>
      </ul>
      <p><strong>Before you pay anything,</strong> ask the owner to check HDB's non-citizen quota for the block. If it's full, you can't rent the whole flat. Our <a href="/blog/renting-a-flat-in-singapore.html">renting guide</a> covers deposits, agreements and scams.</p>
      <h2 id="faq">FAQs</h2>
      <div class="post-faq">
${faq.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
      <h2 id="more">Plan the rest</h2>
      <p>Read more about each area in our guide to <a href="${GUIDE}">where to live in Singapore</a>, see the <a href="/blog/singapore-mrt-map-and-guide.html">MRT map</a>, compare <a href="/blog/schools-for-indian-kids-in-singapore.html">Indian schools</a>, or use the <a href="/singapore-salary-calculator.html">salary calculator</a> to see what's left after rent.</p>
      <p class="note-s">Sources: <a href="https://data.gov.sg/datasets/d_c9f57187485a850908655db0e8cfe651/view" target="_blank" rel="noopener">HDB, Renting Out of Flats</a> and <a href="https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view" target="_blank" rel="noopener">LTA, MRT Station Exit</a>, data.gov.sg, under the Singapore Open Data Licence; <a href="https://www.sbstransit.com.sg/first-train-last-train" target="_blank" rel="noopener">SBS Transit train times</a>; temple and school locations © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p>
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
  var ANCHOR = ${JSON.stringify(ANCHOR)}, GUIDE = ${JSON.stringify(GUIDE)};
  var travel = ${travel.toString()};
  var suggest = ${suggest.toString()};
  var $ = function (id) { return document.getElementById(id); }, f = $('af'), used = false, touched = false, list;
  var sgd = function (n) { return 'S$' + Math.round(n).toLocaleString('en-US'); };
  var pick = function (n) { return f.querySelector('[name="' + n + '"]:checked').value; };
  var care = function () { return [].map.call(f.querySelectorAll('[name="care"]:checked'), function (e) { return e.value; }); };
  var offices = function () { return [$('o1').value, $('o2').value].filter(function (x, i, a) { return x && a.indexOf(x) === i; }); };
  var ride = function (m) { return m < 3 ? 'Same area' : 'About ' + Math.max(5, Math.round(m / 5) * 5) + ' min'; };
  var change = function (n) { return n ? n + ' change' + (n > 1 ? 's' : '') : 'no change'; };
  var SIZE = { share: ['a room in a shared flat', 'Three people sharing a 4-room HDB flat. This is your share.'], 3: ['a 3-room flat', 'A "3-room" HDB flat: 2 bedrooms and a hall.'], 4: ['a 4-room flat', 'A "4-room" HDB flat: 3 bedrooms and a hall.'], 5: ['a 5-room flat', 'A "5-room" HDB flat: 3 bedrooms and a bigger hall.'] };
  var START = { share: 1200, 3: 2900, 4: 3400, 5: 3700 };
  var link = function () {
    var p = new URLSearchParams({ h: pick('size'), r: $('budget').value, o: $('o1').value, m: pick('max') });
    if ($('o2').value) p.set('p', $('o2').value); if (care().length) p.set('c', care().join('-'));
    return location.origin + location.pathname + '?' + p;
  };
  function card(a, i) {
    var of = offices(), c = care(), li = ['<li><span>Rent</span><b>' + sgd(a.rent) + ' a month</b></li>'];
    a.rides.forEach(function (r, k) { li.push('<li><span>To ' + of[k] + '</span><b>' + ride(r[0]) + (r[0] < 3 ? '' : ', ' + change(r[1])) + '</b></li>'); });
    if (c.indexOf('food') >= 0) li.push('<li><span>To Little India or Farrer Park</span><b>' + ride(a.food) + '</b></li>');
    if (c.indexOf('temple') >= 0) li.push('<li><span>' + a.temple[0] + '</span><b>' + a.temple[1] + ' km</b></li>');
    if (c.indexOf('school') >= 0) li.push('<li><span>' + a.school[0] + '</span><b>' + a.school[1] + ' km</b></li>');
    if (c.indexOf('jb') >= 0) li.push('<li><span>To Woodlands, for the bus to JB</span><b>' + ride(a.jb) + '</b></li>');
    var bad = !a.rentOk ? sgd(a.rent - $('budget').value) + ' over' : !a.rideOk ? 'Longer ride' : '';
    return '<div class="r ar"><div class="top"><h3>' + (i + 1) + '. ' + a.name + '</h3><span class="pill' + (bad ? ' no' : '') + '">' + (bad || 'Fits') + '</span></div>'
      + '<p>Look near <strong>' + a.station + '</strong> station.</p><ul>' + li.join('') + '</ul>'
      + '<p><strong>Good:</strong> ' + a.good + '</p><p><strong>Think about:</strong> ' + a.think + '</p>'
      + (ANCHOR[a.id] ? '<p><a href="' + GUIDE + '#' + ANCHOR[a.id] + '">More about this area →</a></p>' : '') + '</div>';
  }
  function render() {
    var size = pick('size'), b = +$('budget').value, max = +pick('max'), of = offices();
    $('budgetN').textContent = sgd(b); $('sizeN').textContent = SIZE[size][1];
    list = suggest({ size: size, budget: b, offices: of, max: max, care: care() }, N);
    var fit = list.filter(function (a) { return a.fits; }), top = list.slice(0, 3), low = list.slice().sort(function (x, y) { return x.rent - y.rent; })[0];
    $('sumT').textContent = fit.length ? fit[0].name : 'Nothing fits everything yet';
    $('sumP').textContent = fit.length ? (fit.length === 1 ? 'It\\'s the only area that fits' : fit.length + ' of ' + list.length + ' areas fit') + ' ' + sgd(b) + ' for ' + SIZE[size][0] + (of.length ? ' and a ride of ' + (max === 60 ? '1 hour' : max + ' minutes') + ' or less.' : '.')
      : b < low.rent ? 'The lowest rent for ' + SIZE[size][0] + ' is ' + sgd(low.rent) + ', in ' + low.name + '. Raise your budget, choose a smaller home or share a flat. These come closest:'
      : 'No area has both this rent and this ride. Allow a longer ride or a little more rent. These come closest:';
    $('cards').innerHTML = top.map(card).join('');
    $('rideH').textContent = of.length > 1 ? 'Longer train ride' : of.length ? 'Train to ' + of[0] : 'Look near';
    $('allB').innerHTML = list.map(function (a) { return '<tr' + (a.fits ? '' : ' class="no"') + '><td><strong>' + a.name + '</strong></td><td>' + sgd(a.rent) + '</td><td>' + (of.length ? ride(a.worst).replace('About ', '') : a.station) + '</td><td>' + (a.fits ? 'Yes' : !a.rentOk ? 'Over budget' : 'Longer ride') + '</td></tr>'; }).join('');
    if (used) history.replaceState(null, '', link());
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Areas in Singapore that fit me 🏠 ' + top.map(function (a) { return a.name; }).join(', ') + '. Find yours: ' + link());
  }
  function touch() { if (!used && window.gtag) gtag('event', 'area_finder'); used = true; }

  var q = new URLSearchParams(location.search), r = Math.round(parseInt(q.get('r'), 10) / 50) * 50;
  [['h', 'size'], ['m', 'max']].forEach(function (m) { [].forEach.call(f.querySelectorAll('[name="' + m[1] + '"]'), function (el) { if (el.value === q.get(m[0])) el.checked = true; }); });
  if (r >= 800 && r <= 6000) { $('budget').value = r; touched = true; } else $('budget').value = START[pick('size')];
  [['o', 'o1'], ['p', 'o2']].forEach(function (m) { var v = q.get(m[0]); if (v !== null && (!v || N.names.indexOf(v) >= 0)) $(m[1]).value = v; });
  (q.get('c') || '').split('-').forEach(function (v) { [].forEach.call(f.querySelectorAll('[name="care"]'), function (el) { if (el.value === v) el.checked = true; }); });

  f.addEventListener('input', function (e) {
    if (e.target.id === 'budget') touched = true;
    if (e.target.name === 'size' && !touched) $('budget').value = START[e.target.value]; // a sensible start until you set your own
    touch(); render();
  });
  [['less', -50], ['more', 50]].forEach(function (x) { $(x[0]).addEventListener('click', function () { $('budget').value = +$('budget').value + x[1]; touched = true; touch(); render(); }); });
  $('copy').addEventListener('click', function () {
    var b = this; (navigator.clipboard ? navigator.clipboard.writeText(link()) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy the link'; }, 2000); }, function () { prompt('Copy this:', link()); });
  });
  if (window.LLShareCard) window.LLShareCard.attach($('shareImg'), function () {
    var of = offices();
    return { kicker: 'Where I could live in Singapore', title: list[0].name, big: sgd(list[0].rent) + ' a month' + (of.length ? ', ' + ride(list[0].rides[0][0]).toLowerCase() + ' to ' + of[0] : ''), lines: list.slice(1, 5).map(function (a, i) { return [String(i + 2), a.name + ', ' + sgd(a.rent)]; }), url: 'loveandlayover.in/singapore-area-finder', file: 'my-singapore-areas', text: 'Areas in Singapore that fit me: ' + list.slice(0, 3).map(function (a) { return a.name; }).join(', ') + '. Find yours: ' + link(), event: 'area_finder' };
  });
  else $('shareImg').hidden = true;
  render();
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, FILE), page);
console.log(`${FILE} built (${areas.length} areas, rents ${months.join(' to ')})`);
