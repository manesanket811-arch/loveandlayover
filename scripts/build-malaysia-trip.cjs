// Malaysia trip checker (issue #76): malaysia-trip-checker.html. The rules live in malaysia-trip.cjs.
//   node scripts/build-malaysia-trip.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const { RULES, tripCheck } = require('./malaysia-trip.cjs');

const SITE = 'https://www.loveandlayover.in';
const FILE = 'malaysia-trip-checker.html';
const URL_ = `${SITE}/${FILE}`;
const GUIDE = '/blog/malaysia-visa-for-indians-2027.html';
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const title = 'Malaysia Visa Checker for Indians: Do You Need One?';
const desc = 'Enter your Malaysia trip dates to see if you need a visa on an Indian passport, the last day to apply, what it costs and what to carry. JB trips too.';
const faq = [
  ['Do Indians need a visa for a JB day trip?', 'Yes, for any entry from 1 January 2027. The rule is about crossing the border, not how long you stay, and no exemption for Singapore residents has been announced.'],
  ['How is the last day to apply worked out?', 'MyVISA says 2 to 7 working days, not counting weekends and public holidays. We count back 7 full working days from the day before you arrive, and treat federal and Kuala Lumpur holidays as days off. MyVISA can ask for more documents or an interview, so apply earlier if you can.'],
  ['Can I use one visa for several trips?', 'Not usually for holidays. The single-entry eVISA covers one journey within 6 months of issue. For Indian passport holders, multiple-entry visas are limited to purposes such as business or medical trips.'],
  ['Is this checker official?', 'No. It applies the published rules to your dates. Only Malaysian immigration decides who gets a visa and who enters. Always confirm on the official MyVISA portal.'],
];
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;
const seg = (name, opts, on) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;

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
<meta property="og:image" content="${SITE}/images/og/malaysia.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/malaysia.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
${ld({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Malaysia trip checker', url: URL_, applicationCategory: 'TravelApplication', operatingSystem: 'Any', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' }, publisher: { '@id': `${SITE}/#organization` } })}
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
${ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${SITE}/tools.html` },
  { '@type': 'ListItem', position: 3, name: 'Malaysia trip checker', item: URL_ }] })}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=12">
<style>
  .sh { background: var(--deep, #0b1526) url('/images/destinations/malaysia-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .sh { background-image: url('/images/destinations/m/malaysia-hero.webp'); } }
  .sh::before { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,22,40,.94), rgba(10,22,40,.7) 60%, rgba(10,22,40,.45)); }
  .sh .wrap { position: relative; padding-top: 46px; padding-bottom: 38px; }
  .sh nav { font-size: .85rem; color: rgba(255,255,255,.8); } .sh nav a { color: #fff; font-weight: 600; }
  .sh h1 { font-size: clamp(2rem, 4.2vw, 3.1rem); font-weight: 900; margin: 12px 0 10px; max-width: 820px; }
  .sh h1 em { font-style: italic; color: #f0a559; font-weight: 600; }
  .sh p { color: rgba(255,255,255,.88); max-width: 660px; font-size: 1.05rem; }
  .calc { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 28px; align-items: start; padding-top: 34px; padding-bottom: 40px; }
  .panel, .r { background: var(--card, #fff); border: 1px solid var(--line); border-radius: 20px; }
  .panel { padding: 24px; box-shadow: var(--shadow-sm); }
  .panel h2 { font-family: var(--sans); font-size: 1.05rem; font-weight: 800; margin-bottom: 14px; }
  .f { margin-bottom: 16px; min-width: 0; }
  .f label, .f .lbl { display: block; font-size: .85rem; font-weight: 700; color: var(--ink); margin-bottom: 6px; }
  .f input[type=date], .f select { width: 100%; min-width: 0; height: 46px; border: 1px solid var(--line); border-radius: 12px; padding: 0 12px; font: inherit; background: var(--card, #fff); color: var(--ink); }
  .f input[type=date] { -webkit-appearance: none; appearance: none; }
  .f input:focus, .f select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(181,86,26,.2); }
  [data-theme="dark"] .f input[type=date] { color-scheme: dark; }
  .seg { display: flex; gap: 6px; flex-wrap: wrap; } .seg label { flex: 1; min-width: 92px; margin: 0; position: relative; }
  .seg input { position: absolute; opacity: 0; pointer-events: none; }
  .seg span { display: block; text-align: center; padding: 11px 8px; border: 1px solid var(--line); border-radius: 12px; font-size: .86rem; font-weight: 600; color: var(--ink-soft); cursor: pointer; }
  .seg input:checked + span { background: #a8470a; border-color: #a8470a; color: #fff; }
  .seg input:focus-visible + span { box-shadow: 0 0 0 3px rgba(181,86,26,.35); }
  .row2, .grid2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
  .res { display: flex; flex-direction: column; gap: 14px; }
  .r { padding: 18px 20px; }
  .r-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .r-head small { font-size: .74rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .r b.big { display: block; font-family: var(--serif); font-size: 1.6rem; font-weight: 900; line-height: 1.15; margin-top: 6px; color: var(--ink); }
  .r p, .r li { font-size: .92rem; color: var(--ink-soft); } .r p { margin-top: 6px; }
  .r ul { margin: 8px 0 0; padding-left: 20px; } .r li { margin-bottom: 5px; }
  .badge { font-size: .76rem; font-weight: 800; padding: 5px 10px; border-radius: 999px; white-space: nowrap; }
  .ok { background: #dcfce7; color: #166534; } .no { background: #fee2e2; color: #991b1b; } .mid { background: #fef3c7; color: #92400e; }
  .r-verdict { background: var(--deep, #0b1526); border-color: rgba(255,255,255,.14); }
  .r-verdict .r-head small { color: rgba(255,255,255,.72); } .r-verdict b.big { color: #fff; font-size: 2rem; } .r-verdict p { color: rgba(255,255,255,.86); }
  .warn { border-left: 4px solid #d4691d; } .warn b { color: var(--ink); }
  #notes { display: contents; }
  .acts { display: flex; gap: 10px; flex-wrap: wrap; } .acts > * { flex: 1 1 200px; text-align: center; }
  .note-s { font-size: .82rem; color: var(--muted); }
  .calc [hidden] { display: none !important; }
  .explain { padding-bottom: 72px; } .explain .post-body { max-width: 820px; }
  @media (max-width: 920px) { .calc { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 480px) { .grid2 { grid-template-columns: minmax(0, 1fr); } .panel { padding: 18px; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('travel')}

<main id="main">
<section class="sh">
  <div class="wrap">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/tools.html">Free tools</a> › Malaysia trip checker</nav>
    <h1>Do you need a visa for <em>Malaysia?</em></h1>
    <p>For Indian passport holders. Enter your dates to see whether you need a visa, the last day to apply and what to carry, whether you're flying to KL or crossing to JB for lunch.</p>
  </div>
</section>

<div class="wrap calc">
  <form class="panel" id="tripForm" onsubmit="return false" aria-label="Your trip">
    <h2>Your trip</h2>
    <div class="f"><span class="lbl">How are you going?</span>${seg('v', [['air', 'Flying in'], ['land', 'Crossing to JB'], ['transit', 'Changing planes']], 'land')}</div>
    <div class="row2">
      <div class="f"><label for="arrive">Arrive in Malaysia</label><input type="date" id="arrive" required></div>
      <div class="f" id="leaveBox"><label for="leave">Leave Malaysia</label><input type="date" id="leave" required></div>
    </div>
    <div class="f" id="bagsBox" hidden><span class="lbl">Your flights</span>${seg('b', [['through', 'One ticket, staying airside'], ['separate', 'Separate tickets or collecting bags']], 'through')}</div>
    <div class="f" id="entriesBox"><span class="lbl">Leaving Malaysia and coming back on this trip?</span>${seg('e', [['one', 'No, one stay'], ['more', 'Yes']], 'one')}</div>
    <div class="row2">
      <div class="f"><label for="people">Indian passports</label><select id="people">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}">${n} ${n === 1 ? 'person' : 'people'}</option>`).join('')}</select></div>
      <div class="f"><label for="home">You live in</label><select id="home"><option value="sg">Singapore</option><option value="in">India</option><option value="other">Somewhere else</option></select></div>
    </div>
  </form>

  <div class="res">
    <div class="r r-verdict" aria-live="polite"><div class="r-head"><small>Your answer</small><span class="badge" id="vBadge"></span></div><b class="big" id="vTitle">Pick your dates</b><p id="vText"></p></div>
    <div id="details">
      <div id="notes"></div>
    </div>
    <div class="grid2" id="visaCards">
      <div class="r"><div class="r-head"><small id="byLabel">Last day to apply</small></div><b class="big" id="byDate"></b><p id="byText"></p></div>
      <div class="r"><div class="r-head"><small>Visa cost</small></div><b class="big" id="cost"></b><p id="costText"></p></div>
    </div>
    <div class="r" id="carryBox"><div class="r-head"><small>What you'll need</small></div><ul id="carry"></ul></div>
    <div class="acts" id="acts"><a class="btn btn-primary" id="wa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a><button class="btn btn-ghost" type="button" id="cal">Add the deadline to my calendar</button><button class="btn btn-ghost" type="button" id="shareImg">Save my result as an image</button><button class="btn btn-ghost" type="button" id="copy">Copy link</button></div>
    <p class="note-s">Not an official service. Rules checked on 1 January 2027 and can change at short notice, so confirm on <a href="https://malaysiavisa.imi.gov.my/" target="_blank" rel="noopener">MyVISA</a> before you book. Your dates stay in this page's link; we don't collect them.</p>
  </div>
</div>

<section class="explain">
  <div class="wrap">
    <article class="post-body">
      <h2 id="rules">The rules in short</h2>
      <ul>
        <li><strong>Visa:</strong> since 1 January 2027 you need an approved visa before you arrive, for every entry. There's no visa on arrival, and visa-free entry has ended.</li>
        <li><strong>Arrival card:</strong> the free Malaysia Digital Arrival Card (MDAC), filled in online within 3 days before each arrival. It <a href="/blog/malaysia-visa-for-indians-2027.html#arrival-card">now asks health questions too</a>. Day trip with no hotel? See <a href="/blog/johor-bahru-day-trip-from-singapore.html#mdac-address">what address and postcode to write</a>.</li>
      </ul>
      <p>For visa types, documents and how to apply step by step, read our <a href="${GUIDE}">Malaysia visa guide for Indians</a> or the <a href="/blog/malaysia-visa-hindi.html" lang="hi">हिंदी गाइड</a>.</p>
      <h2 id="faq">FAQs</h2>
      <div class="post-faq">
${faq.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
      <h2 id="more">Plan the trip</h2>
      <p>See <a href="/blog/singapore-to-malaysia-by-bus-or-train.html">how to get from Singapore to Malaysia</a>, the <a href="/blog/rts-link-johor-bahru-singapore.html">RTS Link to JB</a>, our <a href="/destinations/malaysia.html">Malaysia guide</a> and the <a href="/visa-checker.html">visa checker</a> for other countries.</p>
    </article>
  </div>
</section>
</main>

${footer()}

${SCRIPT}
<script src="/js/share-card.js"></script>
<script>
(function () {
  var R = ${JSON.stringify(RULES)};
  var tripCheck = ${tripCheck.toString()};
  var $ = function (id) { return document.getElementById(id); }, f = $('tripForm'), DAY = 86400000, res = null, used = false;
  var today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  var plus = function (s, n) { return new Date(Date.parse(s) + n * DAY).toISOString().slice(0, 10); };
  var fmt = function (s) { return new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace(',', ''); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var pick = function (n) { return f.querySelector('[name="' + n + '"]:checked').value; };
  var link = function () { return location.origin + location.pathname + '?' + new URLSearchParams({ d: $('arrive').value, l: $('leave').value, v: pick('v'), b: pick('b'), e: pick('e'), n: $('people').value, h: $('home').value }); };

  function render() {
    var via = pick('v'), transit = via === 'transit', home = $('home').value, n = +$('people').value;
    $('leaveBox').hidden = $('entriesBox').hidden = transit; $('bagsBox').hidden = !transit;
    $('leave').min = $('arrive').value || today;
    var ready = $('arrive').value && (transit || $('leave').value);
    res = ready ? tripCheck({ today: today, arrive: $('arrive').value, leave: $('leave').value, via: via, bags: pick('b'), entries: pick('e'), people: n }, R) : { error: 'Pick your dates to see your answer.', notes: [] };
    var bad = !!res.error, visa = res.visa === 'yes';
    $('vTitle').textContent = bad ? 'Check your dates' : res.title;
    $('vText').textContent = bad ? res.error : res.text;
    $('vBadge').className = 'badge ' + (bad ? 'mid' : res.level);
    $('vBadge').textContent = bad ? 'Dates' : visa ? res.status : res.visa === 'no' ? 'Visa-free' : 'Check first';
    $('notes').innerHTML = bad ? '' : res.notes.map(function (x) { return '<div class="r warn"><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('');
    $('details').style.cssText = 'display:' + (res.notes.length && !bad ? 'flex' : 'none') + ';flex-direction:column;gap:14px';
    $('visaCards').hidden = !visa; $('acts').hidden = bad;
    $('carryBox').hidden = bad || res.visa === 'ask';
    var canCal = visa && today <= res.latest; $('cal').hidden = !canCal;
    if (bad) return;
    if (visa) {
      var early = today < res.earliest, late = today > res.fast;
      $('byLabel').textContent = early ? 'Apply from about' : 'Last day to apply';
      $('byDate').textContent = fmt(early ? res.earliest : res.latest);
      var left = Math.round((Date.parse(res.latest) - Date.parse(today)) / DAY);
      $('byText').textContent = early ? 'And no later than ' + fmt(res.latest) + '.'
        : left > 0 ? left + (left === 1 ? ' day' : ' days') + ' left. ' + (today < res.comfort ? 'Better by ' + fmt(res.comfort) + '.' : 'Don\\'t wait for the last day.')
        : left === 0 ? 'That\\'s today.' : late ? 'This date has passed.' : 'This date has passed. With the quickest processing, ' + fmt(res.fast) + ' is the very last chance.';
      $('cost').textContent = 'About RM' + res.cost;
      $('costText').textContent = (n > 1 ? 'RM' + R.fee + ' each for ' + n + ' people. ' : '') + 'As reported, plus a small payment charge. Not refunded if refused.';
    }
    var c = [];
    if (visa) c.push('Your approved eVISA, printed, from the official portal (it ends in .gov.my)');
    c.push('A passport valid for at least 6 months from arrival');
    if (res.mdac) c.push('MDAC arrival card, free, filled in online between ' + fmt(res.mdac[0]) + ' and ' + fmt(res.mdac[1]) + ($('arrive').value >= '2027-01-01' ? '. Use the MyNIISe app (passport with a chip) or the NIISe portal, and complete the health declaration too' : ''));
    c.push(via === 'land' ? 'Proof you\\'re going back, such as your return plans' : 'Your return or onward ticket');
    if (!transit && $('leave').value !== $('arrive').value) c.push('Your hotel booking, or the address where you\\'re staying');
    if (home === 'sg') c.push('Your Singapore pass (EP, S Pass or DP), as proof of where you live');
    else if (home === 'other') c.push('Your residence pass for the country you live in');
    if (home === 'in' && via === 'land') c.push('A Singapore visa that lets you enter Singapore again, if you\\'re going back there');
    $('carry').innerHTML = c.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    if (used) history.replaceState(null, '', link());
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Malaysia on an Indian passport, arriving ' + fmt($('arrive').value) + ': ' + res.title.toLowerCase() + (visa && !late && !early ? ' (last day to apply: ' + fmt(res.latest) + ')' : '') + '. Check your trip: ' + link());
  }

  function cal() {
    var d = res.latest.replace(/-/g, ''), e = plus(res.latest, 1).replace(/-/g, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Love and Layovers//Malaysia trip checker//EN', 'BEGIN:VEVENT', 'UID:my-visa-' + d + '@loveandlayover.in',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + e, 'SUMMARY:Last day to apply for the Malaysia visa',
      'DESCRIPTION:Apply at https://malaysiavisa.imi.gov.my/', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Apply for the Malaysia visa', 'TRIGGER:-P2D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\\r\\n')], { type: 'text/calendar' }));
    a.download = 'malaysia-visa-deadline.ics'; document.body.appendChild(a); a.click(); a.remove();
    if (window.gtag) gtag('event', 'malaysia_trip_calendar');
  }

  var q = new URLSearchParams(location.search), ok = function (s) { return /^\\d{4}-\\d{2}-\\d{2}$/.test(s || '') && !isNaN(Date.parse(s)); };
  $('arrive').min = today; $('arrive').max = $('leave').max = R.until;
  // First visit: the Saturday about three weeks away
  var sat = plus(today, 21); while (new Date(sat).getUTCDay() !== 6) sat = plus(sat, 1);
  $('arrive').value = ok(q.get('d')) ? q.get('d') : sat;
  $('leave').value = ok(q.get('l')) ? q.get('l') : $('arrive').value;
  ['v', 'b', 'e'].forEach(function (n) { [].forEach.call(f.querySelectorAll('[name="' + n + '"]'), function (el) { if (el.value === q.get(n)) el.checked = true; }); });
  [['n', 'people'], ['h', 'home']].forEach(function (m) { [].forEach.call($(m[1]).options, function (o) { if (o.value === q.get(m[0])) o.selected = true; }); });

  var last = $('arrive').value;
  function change(ev) {
    if (!used && window.gtag) gtag('event', 'malaysia_trip_check');
    used = true;
    // Moving the arrival date moves the leaving date with it, keeping the length of the trip
    if (ev.target.id === 'arrive' && $('arrive').value) { if ($('leave').value >= last) $('leave').value = plus($('arrive').value, Math.round((Date.parse($('leave').value) - Date.parse(last)) / DAY)); last = $('arrive').value; }
    render();
  }
  f.addEventListener('input', change);
  $('cal').addEventListener('click', cal);
  $('copy').addEventListener('click', function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(link()) : Promise.reject()).then(function () { b.textContent = 'Link copied ✓'; setTimeout(function () { b.textContent = 'Copy link'; }, 2000); }, function () { prompt('Copy this link:', link()); }); });
  if (window.LLShareCard) window.LLShareCard.attach($('shareImg'), function () {
    var visa = res.visa === 'yes', lines = [['Arrive', fmt($('arrive').value)]];
    if (visa) lines.push([$('byLabel').textContent === 'Last day to apply' ? 'Apply by' : 'Apply from', $('byDate').textContent], ['Cost', $('cost').textContent]);
    if (res.mdac) lines.push(['Also', 'MDAC arrival card (free)']);
    return { kicker: 'Malaysia trip check', title: res.title, big: 'Indian passport', lines: lines, url: 'loveandlayover.in/malaysia-trip-checker', file: 'malaysia-trip-check', text: 'Malaysia on an Indian passport: ' + res.title + '. Check your trip: ' + link(), event: 'malaysia_trip' };
  });
  else $('shareImg').hidden = true;
  render();
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, FILE), page);
console.log(`${FILE} built`);
