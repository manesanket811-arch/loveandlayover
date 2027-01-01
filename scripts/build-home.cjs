// Homepage (issue #30): index.html on the v2 design system, built from the site's data.
// Keeps the SEO head from data/home-head.html (title, description, structured data) and the
// sections other scripts fill in between markers: news is built here; the journey map
// (build-home-map), "where to go this month" (build-destinations), the Klook picks
// (apply-affiliates) and the WhatsApp Channel button (apply-affiliates) keep their markers.
// Usage: node scripts/build-home.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const { header, footer, HEAD_LINKS, SCRIPT, newsletterBox, NEWSLETTER } = require('./site-chrome.cjs');
const H = require('./build-hubs.cjs');

const INDEX = path.join(ROOT, 'index.html');
const head = fs.readFileSync(path.join(REPO, 'data', 'home-head.html'), 'utf8');
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));
const { esc, card, row, sgNow, tools, news, videos, blog } = H;

// Keep whatever the marker-based scripts last put on the page, so a homepage-only rebuild
// doesn't blank those sections (build-all re-fills them right after).
const old = fs.existsSync(INDEX) ? fs.readFileSync(INDEX, 'utf8') : '';
const keep = (name) => { const m = old.match(new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`)); return m ? m[0] : `<!-- ${name}:start --><!-- ${name}:end -->`; };

// Departure board (issue #54): every destination guide as a flight, in-season ones first.
// Facts come from the guides (best time, ₹ per day, visa for Indians); JS flips the rows.
const { loadGuides, fmt } = require('./guide-data.cjs');
const VSHORT = { free: ['Visa-free', 'v-free'], arrival: ['On arrival', 'v-arr'], evisa: ['E-visa', 'v-e'], visa: ['Visa needed', 'v-need'] };
const month = +new Date().toLocaleString('en-US', { timeZone: 'Asia/Singapore', month: 'numeric' });
const FLIGHTS = loadGuides().filter((d) => d.slug !== 'india').map((d) => ({
  s: d.slug, n: d.name, f: d.flag,
  b: String(d.best || '').replace(/\s*\(.*?\)/g, '').replace(/-/g, '–').trim(),
  c: d.inr ? `${fmt(d.inr.lo)}–${fmt(d.inr.hi).slice(1)}` : '',
  v: d.visaType, now: (d.months || []).includes(month),
})).sort((a, b) => (b.now - a.now) || a.n.localeCompare(b.n));
const TILES = 11;
const tiles = (name) => name.toUpperCase().padEnd(TILES).slice(0, TILES).split('').map((c) => `<i>${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('');
const boardRow = (d) => `<li><a class="db-row" href="/destinations/${d.s}.html"><span class="db-dest"><img src="${d.f}" alt="" width="24" height="18"><span class="db-tiles" aria-hidden="true">${tiles(d.n)}</span><span class="db-sr">${esc(d.n)}</span></span><span class="db-best">${esc(d.b)}</span><span class="db-cost">${esc(d.c)}</span><span class="db-visa ${VSHORT[d.v][1]}">${VSHORT[d.v][0]}</span></a></li>`;
const inSeason = FLIGHTS.filter((d) => d.now).length;
const board = `<div class="dboard" data-board='${JSON.stringify(FLIGHTS).replace(/'/g, '&#39;')}'>
      <div class="db-head"><b><span aria-hidden="true">✈</span> Departures</b><span class="db-sub">${inSeason} destinations in season this month</span><span class="db-clock" data-clock>Singapore</span></div>
      <div class="db-cols" aria-hidden="true"><span>Destination</span><span>Best time</span><span>₹ per person / day</span><span>Visa for Indians</span></div>
      <ol class="db-rows">${FLIGHTS.slice(0, 6).map(boardRow).join('')}</ol>
      <a class="db-all" href="/destinations/">All ${FLIGHTS.length + 1} destination guides →</a>
    </div>`;
const boardJs = `<script>(function(){var b=document.querySelector('[data-board]');if(!b)return;var F=JSON.parse(b.getAttribute('data-board')),rows=b.querySelectorAll('.db-row'),N=${TILES};
var V={free:['Visa-free','v-free'],arrival:['On arrival','v-arr'],evisa:['E-visa','v-e'],visa:['Visa needed','v-need']};
var clk=b.querySelector('[data-clock]');function tick(){try{clk.textContent='SGT '+new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});}catch(e){}}tick();setInterval(tick,20000);
var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,shown=[].map.call(rows,function(r){return r.getAttribute('href');}),next=rows.length,r=0,vis=true;
document.addEventListener('visibilitychange',function(){vis=!document.hidden;});
function swap(row,d){var t=row.querySelectorAll('.db-tiles i'),w=d.n.toUpperCase();while(w.length<N)w+=' ';
[].forEach.call(t,function(el,i){var c=w.charAt(i)===' '?'\\u00a0':w.charAt(i);if(el.textContent===c)return;setTimeout(function(){if(still){el.textContent=c;return;}el.classList.remove('flip');void el.offsetWidth;el.classList.add('flip');setTimeout(function(){el.textContent=c;},140);},i*45);});
setTimeout(function(){row.href='/destinations/'+d.s+'.html';row.querySelector('img').src=d.f;row.querySelector('.db-sr').textContent=d.n;row.querySelector('.db-best').textContent=d.b;row.querySelector('.db-cost').textContent=d.c;var v=row.querySelector('.db-visa');v.className='db-visa '+V[d.v][1];v.textContent=V[d.v][0];},still?0:260);}
setInterval(function(){if(!vis)return;var tries=0;while(shown.indexOf('/destinations/'+F[next%F.length].s+'.html')>-1&&tries++<F.length)next++;var d=F[next++%F.length],row=rows[r];shown[r]='/destinations/'+d.s+'.html';swap(row,d);r=(r+1)%rows.length;},still?6000:2600);})();</script>`;
// Festival themes (issue #58): the festival showing today (Singapore date), from data/festivals.json
const FD = require('./festival-deco.cjs');
const FESTIVALS = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'festivals.json'), 'utf8')).festivals;
const todaySg = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
const fest = FD.pick(FESTIVALS, process.env.FEST_DATE || todaySg);
// Short New Year banner above the hero; it replaces the festival ribbon while it shows
const nyBanner = require('./new-year-banner.cjs').banner(process.env.FEST_DATE || todaySg);
const festRibbon = fest && !nyBanner ? `<a class="fest-ribbon fr-${fest.deco}" href="${fest.url}" data-fest-from="${fest.from}" data-fest-to="${fest.to}"><span aria-hidden="true">${fest.emoji}</span><span>${esc(fest.text)}</span><b>${esc(fest.cta)} →</b></a>` : '';
// If the site hasn't been rebuilt since a festival ended, hide its decorations in the browser
const festJs = fest ? `<script>(function(){var r=document.querySelector('.fest-ribbon');if(!r)return;var d=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Singapore'});if(d<r.getAttribute('data-fest-from')||d>r.getAttribute('data-fest-to')){r.remove();var x=document.querySelector('.fest-deco');if(x)x.remove();}})();</script>` : '';
// Time-limited notice above the hero (issue #75), from data/alerts.json. The browser re-checks the date,
// so the wording switches and the strip goes away on time even if the site hasn't been rebuilt.
const { pickAlert } = require('./site-alert.cjs');
const alert = pickAlert(JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'alerts.json'), 'utf8')).alerts, process.env.FEST_DATE || todaySg);
const alertBar = alert ? `<style>
.ab { background: #7a2410; color: #fff; } .ab a { display: flex; align-items: center; justify-content: center; gap: 6px 14px; padding: 11px 0; color: #fff; font-size: .92rem; font-weight: 600; line-height: 1.4; }
.ab b { flex: none; text-decoration: underline; text-underline-offset: 3px; } .ab a:hover b { text-decoration-thickness: 2px; }
@media (max-width: 760px) { .ab a { flex-direction: column; align-items: flex-start; font-size: .88rem; } }
</style>
<aside class="ab" aria-label="Notice" data-sec="alert" data-to="${alert.to}" data-texts='${esc(JSON.stringify(alert.texts)).replace(/'/g, '&#39;')}'><div class="wrap"><a href="${alert.url}"><span>${esc(alert.text)}</span><b>${esc(alert.cta)} →</b></a></div></aside>
<script>(function(){var a=document.querySelector('.ab'),d=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Singapore'});if(d>a.getAttribute('data-to')){a.remove();return;}var s=a.querySelector('span');JSON.parse(a.getAttribute('data-texts')).forEach(function(t){if(d>=t.from&&s.textContent!==t.text)s.textContent=t.text;});})();</script>` : '';
const toolCount = (fs.readFileSync(path.join(ROOT, 'tools.html'), 'utf8').match(/<a class="tool"[^>]*? href="\/(?!ask-us)[^"]+"/g) || []).length;
const floorK = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}K+` : String(n));
const SLIDES = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `/assets/self/slides/couple-${i}.webp`);
const { series: videoSeries } = require('./video-series.cjs');
const shorts = videos.filter((v) => v.duration === '< 1 min').sort((a, b) => b.published.localeCompare(a.published)).slice(0, 6);
const latest = videos.filter((v) => v.duration !== '< 1 min').sort((a, b) => b.published.localeCompare(a.published))[0];
const LOGOS = [
  ['komowellness.webp', 'KOMO Wellness'], ['sunnystep.webp', 'Sunnystep'], ['funvee.webp', 'Funvee City Tour'], ['scentopia-logo.webp', 'Scentopia'],
  ['imagica-logo.webp', 'Imagica'], ['serrano.webp', 'Serrano Resort'], ['tomacado.webp', 'Tomacado'], ['kailashparbat.webp', 'Kailash Parbat'],
  ['bikanerwala.webp', 'Bikanerwala'], ['biryanibykilo.webp', 'Biryani by Kilo'], ['maujicafe.webp', 'Mauji Cafe'], ['banglorecafe.webp', 'Bangalore Cafe'],
  ['wetnjoy.webp', "Wet'n Joy"], ['pratha%20Jewellery.webp', 'Pratha Jewellery'],
  ['balajibhawan.webp', 'Balaji Bhawan'], ['copperchimney.webp', 'Copper Chimney'], ['pandaremit.webp', 'Panda Remit'], ['klook.webp', 'Klook'], ['evisas.webp', 'evisas.com'], ['theparentcompany.webp', 'The Parent Company'],
];
// Six cards; only guides with a card in data/blog.json, or the grid is left with a hole
const featured = [...new Set([...blog.featured, '/blog/where-to-live-in-singapore-for-indians.html', '/blog/send-money-from-singapore-to-india.html', '/blog/singapore-trip-cost-from-india.html'])].filter((u) => blog.posts[u]).slice(0, 6);
// 'New guides' row under the cards (issue #94): short names, newest first
const NEW_GUIDES = [['Batam trip', 'batam-trip-from-singapore'], ['IT jobs', 'it-jobs-in-singapore-for-indians'], ['Nurse jobs', 'nurse-jobs-in-singapore-for-indians'], ['Finance jobs', 'accountant-finance-jobs-in-singapore-for-indians'], ['Engineer jobs', 'engineer-jobs-in-singapore-for-indians'], ['JB day trip', 'johor-bahru-day-trip-from-singapore'], ['Where to stay', 'where-to-stay-in-singapore-for-indians'], ['Attraction tickets', 'singapore-attraction-tickets-worth-it'], ['Night Safari or Zoo', 'night-safari-or-singapore-zoo'], ['SIM, UPI and money', 'singapore-sim-card-and-money-for-indians']];
const hindi = (blog.sections.find((s) => s.id === 'hindi') || { posts: [] }).posts;

// Proof strip under the hero (issue #59): numbers already on the site and our partners' logos
const proofLogos = LOGOS.map(([f, a]) => `<span class="pf-logo"><img src="/assets/brands/${f}" alt="${esc(a)}" loading="lazy" width="120" height="84"></span>`).join('');
const proof = `<div class="proof" data-sec="proof">
      <div class="pf-stats"><span><b data-count>${floorK(stats.youtube.views)}</b> YouTube views</span><span><b data-count>45K+</b> community</span><span><b data-count>20+</b> brand partners</span></div>
      <div class="pf-logos" aria-label="Brands we've worked with"><div class="pf-track">${proofLogos}<span class="pf-dup" aria-hidden="true">${proofLogos.replace(/alt="[^"]*"/g, 'alt=""')}</span></div></div>
    </div>`;
const body = `
${alertBar}
${nyBanner}
<section class="hero home-hero" data-sec="hero"${fest ? ` data-fest="${fest.deco}"` : ''}>
  ${FD.decoration(fest)}
  <div class="wrap">
    <div class="hero-top"><div>
      ${festRibbon}
      <span class="kicker">Sanket &amp; Nikita · Indians in Singapore</span>
      <h1>Singapore without the guesswork: <em>real costs, real&nbsp;jobs, real&nbsp;life</em></h1>
      <p class="lead">Moving here, living here or just visiting: honest guides, free tools and vlogs from an Indian couple who made the move.</p>
      <form class="search" action="/blog.html" role="search" data-home-search><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" name="q" placeholder="Try: EP salary, rent, send money, trip cost…" aria-label="Search the site" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit">Search</button></form>
      <div class="hero-pop"><span>Popular:</span><a href="/blog/singapore-mrt-map-and-guide.html">MRT map</a><a href="/compass-score-calculator.html">COMPASS</a><a href="/blog/singapore-changes-2027-for-indians.html">2027 changes</a><a href="/sgd-to-inr-transfer-calculator.html">SGD to INR</a><a href="/blog/thaipusam-singapore-2027.html">Thaipusam</a></div>
      ${NEWSLETTER ? '<a class="hero-nl" href="#newsletter" data-nl-jump><span aria-hidden="true">✉</span> Get our free weekly Singapore email <b>→</b></a>' : ''}
    </div>
    <figure class="hero-pic" data-slides='${JSON.stringify(SLIDES)}'><img src="${SLIDES[7]}" alt="Sanket and Nikita in Singapore" width="900" height="1125" fetchpriority="high"><figcaption>Sanket &amp; Nikita · Living in Singapore</figcaption><span class="polaroid p1" aria-hidden="true"><img src="/images/destinations/thumbs/gardens-by-the-bay-hero.webp" alt="" width="160" height="120" loading="lazy"><small>Gardens by the Bay</small></span><span class="polaroid p2" aria-hidden="true"><img src="/images/destinations/thumbs/malaysia-hero.webp" alt="" width="160" height="120" loading="lazy"><small>Malaysia, filmed</small></span><span class="pstamp" aria-hidden="true">SIN<small>Home</small></span></figure></div>
    ${proof}
    ${board}
    <div class="journeys">
      <a class="jc" href="/move.html" style="--img:url('/images/destinations/thumbs/singapore-hdb-hero.webp');--c:#7a3a12"><span class="go">→</span><span class="tag">I'm moving</span><h2>Move</h2><p>Jobs, Employment Pass, salary, renting and your first month.</p><ul><li>COMPASS calculator</li><li>Is my salary enough?</li><li>First 30 days checklist</li></ul></a>
      <a class="jc" href="/live.html" style="--img:url('/images/destinations/thumbs/little-india-hero.webp');--c:#0c524b"><span class="go">→</span><span class="tag">I live here</span><h2>Live</h2><p>Money, family, festivals and everything that changes in 2027.</p><ul><li>Send money to India</li><li>Indian groceries &amp; schools</li><li>Daily Singapore news</li></ul></a>
      <a class="jc" href="/travel.html" style="--img:url('/images/destinations/thumbs/gardens-by-the-bay-hero.webp');--c:#22397f"><span class="go">→</span><span class="tag">I'm visiting</span><h2>Travel</h2><p>Singapore trips from India, layovers and getaways across Asia.</p><ul><li>Trip cost in rupees</li><li>5-day itinerary</li><li>Visa checker</li></ul></a>
    </div>
  </div>
</section>

<section class="sec" data-sec="singapore-now" style="padding-top:0;padding-bottom:0">
  <div class="wrap">${sgNow()}</div>
</section>

<section class="sec sec-sand" data-sec="tools" style="margin-top:clamp(40px,6vw,72px)">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Free tools</span><h2>Plan it in 30 seconds</h2></div><a class="more" href="/tools.html">All ${toolCount} tools →</a></div>
    ${tools(['planner', 'area', 'salary', 'trip'])}
  </div>
</section>

<section class="sec" data-sec="news">
  <div class="wrap">
    <div class="sec-h"><div><span class="live-dot">Updated every morning</span><h2 style="margin-top:8px">Today in Singapore</h2></div><a class="more" href="/singapore-news.html">All news →</a></div>
    <div class="brief">${news.items.slice(0, 3).map((i) => `<a href="/singapore-news.html#briefing"><small>${esc(i.topic)}</small><b>${esc(i.headline)}</b><span>${esc(i.source)}</span></a>`).join('')}</div>
  </div>
</section>

<section class="sec sec-sand" data-sec="guides">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Start here</span><h2>Our most useful guides</h2></div><a class="more" href="/blog.html">All guides →</a></div>
    <div class="cards big">${featured.map((u) => card(u)).join('')}</div>
    <div class="hindi-line"><span>New guides</span>${NEW_GUIDES.map(([n, s]) => `<a href="/blog/${s}.html">${n}</a>`).join('')}</div>
    <div class="hindi-line" style="margin-top:14px"><a href="/hindi.html" lang="hi"><b>हिंदी में पढ़ें →</b></a>${hindi.map((u) => { const p = blog.posts[u]; return p ? `<a href="${u}" lang="hi">${esc(p.title)}</a>` : ''; }).join('')}</div>
  </div>
</section>

<section class="sec" data-sec="couple">
  <div class="wrap couple-grid">
    <div class="couple-pics">
      <img class="cp-main" src="/assets/self/slides/couple-3.webp" alt="Sanket and Nikita holding hands by the water, with Sanket lifting a bouquet" width="760" height="1141" loading="lazy">
      <img class="cp-side" src="/assets/self/slides/couple-8.webp" alt="Nikita and Sanket in front of the indoor waterfall at Jewel Changi Airport" width="760" height="1350" loading="lazy">
    </div>
    <div class="couple-copy">
      <span class="kicker">Who we are</span>
      <h2>Hi, we're Sanket &amp; Nikita</h2>
      <p>We're an Indian couple living in Singapore. One day we're hunting for a great flat white or thali, the next we're somewhere new in Asia with a camera. Our guides are in English and Hindi, our vlogs are mostly in Marathi, and we only share what we'd tell our own friends.</p>
      <div class="couple-picks">
        <a href="/blog/indian-restaurants-singapore.html"><span>Eating out</span><b>Indian food in Singapore →</b></a>
        <a href="/blog/send-money-from-singapore-to-india.html"><span>Sending money home</span><b>SGD to INR transfer guide →</b></a>
        <a href="/blog/bintan-trip-from-singapore.html"><span>Easy weekend escape</span><b>Bintan trip from Singapore →</b></a>
        <a href="/ask-us.html"><span>Talk to us</span><b>Book a free 30-min call →</b></a>
      </div>
      <div class="couple-cta"><a class="btn btn-primary" href="/about.html">Read our story →</a></div>
      <p class="couple-handles"><span>YouTube <a href="https://www.youtube.com/@LoveAndLayover" target="_blank" rel="noopener">@LoveAndLayover</a></span> <span>Instagram <a href="https://www.instagram.com/nikita.lagaskar" target="_blank" rel="noopener">@nikita.lagaskar</a> <a href="https://www.instagram.com/mi.punekar_" target="_blank" rel="noopener">@mi.punekar_</a></span></p>
    </div>
  </div>
</section>

${NEWSLETTER ? `<section class="sec" id="newsletter" data-sec="newsletter" style="padding-bottom:0"><div class="wrap">${newsletterBox()}</div></section>` : ''}

<section class="sec sec-ink" data-sec="video">
  <div class="wrap vid">
    <a class="player" href="/videos/${latest.id}.html" aria-label="Watch ${esc(latest.title)}"><img src="https://i.ytimg.com/vi/${latest.id}/maxresdefault.jpg" alt="" loading="lazy" width="1280" height="720" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg'"></a>
    <div>
      <span class="kicker">Latest video</span>
      <h3>${esc(latest.title.replace(/\s*[|#].*$/, ''))}</h3>
      <p><b data-count>${floorK(stats.youtube.views)}</b> views on our channel. New vlogs on life in Singapore and travel every week.</p>
      <p class="vsr-links"><span>Or watch a series</span>${videoSeries.map((s) => `<a href="${s.url}">${esc(s.name)}</a>`).join('')}</p>
    </div>
  </div>
  <div class="wrap">
    <div class="sec-h" style="margin:40px 0 16px"><div><span class="kicker">Shorts</span><h2 style="font-size:1.5rem">Quick ones</h2></div><a class="more" href="/videos.html">All videos →</a></div>
    <div class="shorts-row">${shorts.map((v) => `<a class="short-card" href="/videos/${v.id}.html"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span>${esc(v.title.replace(/\s*[|#].*$/, '').slice(0, 70))}</span></a>`).join('')}</div>
  </div>
</section>


${keep('month')}

${keep('globe')}

<section class="sec" data-sec="brands" style="padding-bottom:0">
  <div class="wrap">
    <div class="brand-row"><div><span class="kicker">For brands</span><h2>Reach Indians in Singapore and India</h2><p>YouTube vlogs, Reels and guides in English and Hindi.</p></div><div class="row-btns"><a class="btn btn-primary" href="/media-kit.html">See our media kit →</a><a class="btn btn-ghost" href="/work-with-us.html">Work with us</a></div></div>
  </div>
</section>

<section class="sec follow" data-sec="follow">
  <div class="wrap">
    <h2>Follow our life in Singapore</h2>
    <p>New vlogs, Reels and the daily Singapore briefing on WhatsApp.</p>
    <div class="row-btns"><a class="btn btn-yt" href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1" target="_blank" rel="noopener">▶ YouTube</a><a class="btn btn-ig" href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">Instagram</a>${keep('wachannel')}</div>
  </div>
</section>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
${head.replace(/(<meta name="viewport"[^>]*>)/, `$1
<link rel="preload" as="image" href="${SLIDES[7]}" type="image/webp" media="(min-width: 861px)" fetchpriority="high">
<link rel="preload" as="image" href="/images/destinations/thumbs/singapore-hdb-hero.webp" type="image/webp" media="(max-width: 860px)" fetchpriority="high">
<link rel="preload" href="/fonts/fraunces-latin-opsz-italic.woff2" as="font" type="font/woff2" crossorigin>`)}<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/hub.css?v=20">
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main" style="position:absolute;left:-999px">Skip to content</a>
${header('')}
<main id="main">
${body}
</main>
${footer()}
${SCRIPT.replace(/(site\.js\?v=\d+")>/, "$1 defer>")}
${boardJs}
${festJs}
<script>/* Welcome back (issue #60): reading history is kept in this browser by site.js; nothing is sent anywhere */
(function(){var H;try{H=JSON.parse(localStorage.getItem('ll-history')||'[]');}catch(e){return;}if(!Array.isArray(H)||!H.length)return;
var c={move:0,live:0,travel:0};H.forEach(function(x){if(x&&c.hasOwnProperty(x.j))c[x.j]++;});
var fav=Object.keys(c).sort(function(a,b){return c[b]-c[a];})[0];if(c[fav]>0)document.documentElement.setAttribute('data-fav',fav);
var off;try{off=sessionStorage.getItem('ll-wb-off');}catch(e){}if(off)return;
var now=Date.now(),it=H.filter(function(x){return x&&x.u&&x.t&&(x.pc||0)<0.9&&now-x.ts<30*864e5;})[0];if(!it)return;
var esc=function(s){return String(s).replace(/[&<>"]/g,function(ch){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch];});};
var pct=Math.round((it.pc||0)*100),el=document.createElement('aside');el.className='wb';el.setAttribute('aria-label','Continue reading');
el.innerHTML='<small>Welcome back</small><a href="'+esc(it.u)+'"><span>Continue reading</span><b>'+esc(it.t)+'</b></a>'+(pct>2?'<i style="--p:'+pct+'%" title="'+pct+'% read"></i>':'')+'<button type="button" aria-label="Close">×</button>';
el.querySelector('a').addEventListener('click',function(){if(window.gtag)window.gtag('event','welcome_back_click',{page:it.u});});
el.querySelector('button').addEventListener('click',function(){el.classList.remove('on');try{sessionStorage.setItem('ll-wb-off','1');}catch(e){}setTimeout(function(){el.remove();},300);});
var shown=false,sync=function(){if(shown&&el.isConnected)el.classList.toggle('on',scrollY<innerHeight*1.1);};window.addEventListener('scroll',sync,{passive:true});
setTimeout(function(){document.body.appendChild(el);shown=true;requestAnimationFrame(function(){requestAnimationFrame(sync);});},1200);})();</script>
<script>/* Section tracking (issue #59): which homepage sections people reach and click, for Google Analytics */
(function(){var main=document.querySelector('main');if(!main)return;var secs=[].slice.call(main.querySelectorAll(':scope > section, .proof'));
var name=function(s){return s.getAttribute('data-sec')||(s.classList.contains('month-picks')?'month-picks':0)||(((s.querySelector('h2')||{}).textContent||'section').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40));};
var send=function(e,p){if(window.gtag)window.gtag('event',e,p);};
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){send('home_section_view',{section:name(e.target)});io.unobserve(e.target);}});},{rootMargin:'-45% 0px -45% 0px'});secs.forEach(function(s){io.observe(s);});}
main.addEventListener('click',function(ev){var a=ev.target.closest('a,button');if(!a)return;var s=a.closest('.proof')||a.closest('main > section');if(!s)return;send('home_click',{section:name(s),link:(a.getAttribute('href')||a.textContent||'').trim().slice(0,80)});});})();</script>
</body>
</html>
`;
fs.writeFileSync(INDEX, html);
console.log('homepage: index.html (v2)');
