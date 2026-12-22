// Homepage: index.html, built from the site's data. "Night airport" look since issue #81: tiles around the
// departure board, styled by src/css/home.css (the rest of the site keeps the v2 look).
// Keeps the SEO head from data/home-head.html (title, description, structured data) and the
// WhatsApp Channel button that apply-affiliates fills in between its markers.
// Usage: node scripts/build-home.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const { header, footer, HEAD_LINKS, SCRIPT, newsletterBox } = require('./site-chrome.cjs');
const H = require('./build-hubs.cjs');

const INDEX = path.join(ROOT, 'index.html');
const head = fs.readFileSync(path.join(REPO, 'data', 'home-head.html'), 'utf8');
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));
const { esc, news, videos, blog, TOOLS, holidays, fx } = H;
const { RULES } = require('./build-salary-calc.cjs');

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
const festRibbon = fest ? `<a class="fest-ribbon fr-${fest.deco}" href="${fest.url}" data-fest-from="${fest.from}" data-fest-to="${fest.to}"><span aria-hidden="true">${fest.emoji}</span> <span>${esc(fest.text)}</span><b>${esc(fest.cta)} →</b></a>` : '';
// If the site hasn't been rebuilt since a festival ended, hide its decorations in the browser
const festJs = fest ? `<script>(function(){var r=document.querySelector('.fest-ribbon');if(!r)return;var d=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Singapore'});if(d<r.getAttribute('data-fest-from')||d>r.getAttribute('data-fest-to')){r.remove();var x=document.querySelector('.fest-deco');if(x)x.remove();}})();</script>` : '';
// Time-limited notice above the hero (issue #75), from data/alerts.json. The browser re-checks the date,
// so the wording switches and the strip goes away on time even if the site hasn't been rebuilt.
const { pickAlert } = require('./site-alert.cjs');
const alert = pickAlert(JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'alerts.json'), 'utf8')).alerts, process.env.FEST_DATE || todaySg);
const alertBar = alert ? `<style>
.ab { background: #ffd166; color: #0a1120; } .ab a { display: flex; align-items: center; justify-content: center; gap: 6px 14px; padding: 11px 0; color: #0a1120; font-size: .95rem; font-weight: 600; line-height: 1.4; }
.ab b { flex: none; text-decoration: underline; text-underline-offset: 3px; } .ab a:hover b { text-decoration-thickness: 2px; }
@media (max-width: 760px) { .ab a { flex-direction: column; align-items: flex-start; font-size: .88rem; } }
</style>
<aside class="ab" aria-label="Notice" data-sec="alert" data-to="${alert.to}" data-texts='${esc(JSON.stringify(alert.texts)).replace(/'/g, '&#39;')}'><div class="wrap"><a href="${alert.url}"><span>${esc(alert.text)}</span><b>${esc(alert.cta)} →</b></a></div></aside>
<script>(function(){var a=document.querySelector('.ab'),d=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Singapore'});if(d>a.getAttribute('data-to')){a.remove();return;}var s=a.querySelector('span');JSON.parse(a.getAttribute('data-texts')).forEach(function(t){if(d>=t.from&&s.textContent!==t.text)s.textContent=t.text;});})();</script>` : '';
const toolCount = (fs.readFileSync(path.join(ROOT, 'tools.html'), 'utf8').match(/<a class="tool"[^>]*? href="\/(?!ask-us)[^"]+"/g) || []).length;
const floorK = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}K+` : String(n));
// Videos: our most useful one first, then the newest, then the home tour
const long = videos.filter((v) => v.duration !== '< 1 min').sort((a, b) => b.published.localeCompare(a.published));
const LEAD = '2DB5GgR9MHA', latest = long.find((v) => v.id !== LEAD);
const third = long.find((v) => v.id === 'ZeGnnENHk5g' && v !== latest) || long.find((v) => v !== latest && v.id !== LEAD);
const lead = long.find((v) => v.id === LEAD) || long.find((v) => v !== latest && v !== third);
const LOGOS = [
  ['komowellness.webp', 'KOMO Wellness'], ['sunnystep.webp', 'Sunnystep'], ['funvee.webp', 'Funvee City Tour'], ['scentopia-logo.webp', 'Scentopia'],
  ['imagica-logo.webp', 'Imagica'], ['serrano.webp', 'Serrano Resort'], ['tomacado.webp', 'Tomacado'], ['kailashparbat.webp', 'Kailash Parbat'],
  ['bikanerwala.webp', 'Bikanerwala'], ['biryanibykilo.webp', 'Biryani by Kilo'], ['maujicafe.webp', 'Mauji Cafe'], ['banglorecafe.webp', 'Bangalore Cafe'],
  ['wetnjoy.webp', "Wet'n Joy"], ['pratha%20Jewellery.webp', 'Pratha Jewellery'],
];
const featured = [...new Set([...blog.featured, '/blog/singapore-changes-2027-for-indians.html', '/blog/send-money-from-singapore-to-india.html', '/blog/singapore-trip-cost-from-india.html', '/blog/renting-a-flat-in-singapore.html'])].filter((u) => blog.posts[u]).slice(0, 6);
const hindi = (blog.sections.find((s) => s.id === 'hindi') || { posts: [] }).posts;

const list = (items) => `<ul class="hn-list">${items.map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul>`;
const B = (s) => `/blog/${s}.html`;
const JOURNEYS = [
  ['Move', 'move', 'singapore-hdb', 'Jobs, work passes, rent and your first month.', [['Get a job from India', B('how-to-get-a-job-in-singapore')], ['Is my salary enough?', '/singapore-salary-calculator.html'], ['First 30 days', B('first-30-days-in-singapore')]]],
  ['Live', 'live', 'little-india', 'Money, family, food and festivals.', [['Send money home', '/sgd-to-inr-transfer-calculator.html'], ['Indian groceries', B('indian-groceries-in-singapore')], ["What's on this month", '/singapore-this-month.html']]],
  ['Travel', 'travel', 'jewel-changi', 'Singapore trips, layovers and beyond.', [['Trip cost in rupees', '/singapore-trip-cost-calculator.html'], ['5-day itinerary', B('singapore-5-day-itinerary')], ['Do I need a Malaysia visa?', '/malaysia-trip-checker.html']]],
];
const thumb = (v, cls, size, chip = '') => `<a class="hn-t hn-v${cls}" href="/videos/${v.id}.html"><img src="https://i.ytimg.com/vi/${v.id}/${size}.jpg" alt="Watch: ${esc(v.title.replace(/\s*[|#].*$/, ''))}" loading="lazy" width="1280" height="720" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${v.id}/hqdefault.jpg'">${chip}</a>`;
const body = `
${alertBar}
<section class="home-hero" data-sec="hero"><div class="hn-g">
  <div class="hn-t hn-intro">
    <div class="hn-who"><img src="/assets/self/avatar.webp" alt="" width="52" height="52">Nikita and Sanket, living in Singapore</div>
    ${festRibbon}
    <h1>Singapore without the guesswork</h1>
    <p>Real costs, real jobs, real life, from an Indian couple who made the move.</p>
    <form class="hn-find" action="/blog.html" role="search" data-home-search><input type="search" name="q" placeholder="EP salary, rent, trip cost" aria-label="Search the site" autocomplete="off"><button class="hn-btn" type="submit">Search</button></form>
    <a class="hero-nl" href="#newsletter" data-nl-jump>Get our free weekly Singapore email</a>
  </div>
  <figure class="hn-t hn-photo"><img src="/assets/self/home-jewel.webp" alt="Nikita and Sanket at the Jewel Changi waterfall" width="760" height="860" fetchpriority="high"></figure>
</div></section>

<section data-sec="board">
    ${board}
</section>

<section data-sec="journeys"><div class="hn-g">
${JOURNEYS.map(([t, k, img, d, l]) => `  <div class="hn-t hn-j hn-${k}"><img src="/images/destinations/m/${img}-hero.webp" alt="" loading="lazy" width="828" height="552"><div><h2><a href="/${k}.html">${t}</a></h2><p>${d}</p>${list(l)}</div></div>`).join('\n')}
</div></section>

<section data-sec="offer-check"><div class="hn-g">
  <div class="hn-t hn-pay"><div><h2>Is your job offer high enough?</h2><form id="hnPay"><div><label for="hnAge">Your age <output id="hnAgeO" for="hnAge">30</output></label><input type="range" id="hnAge" min="21" max="55" value="30"></div><div><label for="hnSal">Monthly salary offered, in S$</label><input type="number" id="hnSal" value="7000" min="0" max="200000" step="100" inputmode="numeric"></div></form></div>
    <div class="hn-res" aria-live="polite"><div class="hn-big" id="hnMin">S$7,750</div><p id="hnSay">is the Employment Pass minimum at 30. Your offer is S$750 short.</p><div class="hn-bar"><i id="hnBar" style="width:90%"></i></div><small>Ministry of Manpower figures for most sectors, for new applications from 1 January 2027.</small><a class="hn-lk" id="hnFull" href="/singapore-salary-calculator.html">See tax, rent and savings</a></div></div>
  <div class="hn-now" data-sg-now data-holidays='${JSON.stringify(holidays()).replace(/'/g, '&#39;')}'>
    <div class="hn-t" data-now="weather"><b>Singapore</b><span>Checking the weather</span></div>
    <a class="hn-t" href="/sgd-to-inr-transfer-calculator.html" data-now="fx"><b>₹${Number(fx.sgdInr).toFixed(2)}</b><span>for S$1 · check a transfer →</span></a>
    <a class="hn-t" href="${B('singapore-public-holidays-2027')}" data-now="holiday"><b>Holidays</b><span>Singapore public holidays</span></a>
  </div>
</div></section>

<section data-sec="video">
  <div class="hn-hd"><h2>From our channel</h2><a class="hn-lk" href="/videos.html">All videos</a></div>
  <div class="hn-g">${thumb(lead, '', 'maxresdefault')}<div class="hn-vs">${thumb(latest, '', 'hqdefault', '<span class="hn-new">Newest</span>')}${thumb(third, '', 'hqdefault')}</div></div>
</section>

<section data-sec="guides"><div class="hn-g">
  <div class="hn-t hn-7"><h2>Our most useful guides</h2>${list(featured.map((u) => [blog.posts[u].title, u]))}<a class="hn-lk" href="/blog.html">All guides</a>
    <div class="hindi-line hn-hi"><b lang="hi">हिंदी में पढ़ें</b>${hindi.map((u) => { const p = blog.posts[u]; return p ? `<a href="${u}" lang="hi">${esc(p.title)}</a>` : ''; }).join('')}</div></div>
  <div class="hn-t hn-5"><h2>Free tools</h2>${list(['planner', 'compass', 'transfer', 'layover', 'visa', 'finder'].map((k) => [TOOLS[k].name, TOOLS[k].url]))}<a class="hn-lk" href="/tools.html">All ${toolCount} tools</a></div>
</div></section>

<section data-sec="news"><div class="hn-g">
  <div class="hn-t hn-7"><h2>Today in Singapore</h2><ul class="hn-news">${news.items.slice(0, 3).map((i) => `<li><a href="/singapore-news.html#briefing"><h3>${esc(i.headline)}</h3><small>${esc(i.topic)}, ${esc(i.source)}</small></a></li>`).join('')}</ul><a class="hn-lk" href="/singapore-news.html">All news</a></div>
  <div class="hn-t hn-5 hn-us"><div><h2>We're Nikita and Sanket</h2><p>We moved from India and live in Singapore. We write down what things really cost, and film the rest.</p></div>
    <div class="hn-nums"><div><b data-count>${floorK(stats.youtube.views)}</b> YouTube views</div><div><b data-count>45K+</b> community</div><div><b data-count>14+</b> brand partners</div></div>
    <div class="hn-act"><a class="hn-btn" href="/ask-us.html">Ask us on a free call</a><a class="btn btn-yt" href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1" target="_blank" rel="noopener">YouTube</a><a class="btn btn-ig" href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">Instagram</a>${keep('wachannel')}</div></div>
</div></section>

<section id="newsletter" data-sec="newsletter">${newsletterBox()}</section>

<section data-sec="brands"><div class="hn-t"><div class="hn-hd" style="padding-top:0;padding-bottom:0"><h2>Brands we've worked with</h2><div class="hn-act"><a class="hn-btn" href="/media-kit.html">See our media kit</a><a class="hn-lk" href="/work-with-us.html">Work with us</a></div></div>
  <div class="hn-logos">${LOGOS.map(([f, a]) => `<img src="/assets/brands/${f}" alt="${esc(a)}" loading="lazy" width="120" height="60">`).join('')}</div></div></section>`;
const payJs = `<script>/* Offer check: MOM's Employment Pass minimum by age, from RULES in build-salary-calc.cjs */
(function(){var R=${JSON.stringify(RULES.ep.y2027.gen)},$=function(i){return document.getElementById(i);},f=$('hnPay'),g=function(n){return'S$'+Math.round(n).toLocaleString('en-US');},used=0;
function go(){var a=+$('hnAge').value,m=Math.round(R[0]+(R[1]-R[0])*(Math.min(45,Math.max(23,a))-23)/22),s=Math.max(0,+$('hnSal').value||0),d=s-m;
$('hnAgeO').textContent=a;$('hnMin').textContent=g(m);$('hnSay').textContent='is the Employment Pass minimum at '+a+'. '+(d>=0?'Your offer clears it'+(d?' by '+g(d):'')+'. Next is COMPASS, the points test.':'Your offer is '+g(-d)+' short.');
$('hnBar').style.width=Math.min(100,s/m*100)+'%';$('hnFull').href='/singapore-salary-calculator.html?s='+s+'&a='+a+'&w=y2027';}
f.addEventListener('input',function(){go();if(!used&&window.gtag){used=1;window.gtag('event','home_offer_check');}});f.addEventListener('submit',function(e){e.preventDefault();});go();})();</script>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
${head.replace(/(<meta name="viewport"[^>]*>)/, `$1
<link rel="preload" as="image" href="/assets/self/home-jewel.webp" type="image/webp" fetchpriority="high">
<link rel="preload" href="/fonts/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`)}<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/hub.css?v=20">
${HEAD_LINKS}
<link rel="stylesheet" href="/css/home.css?v=1">
<script>/* The homepage opens in its night look; a visitor who has used the sun/moon button keeps their choice */
(function(){var t=null;try{t=localStorage.getItem('ll-theme');}catch(e){}if(!t)document.documentElement.setAttribute('data-theme','dark');})();</script>
</head>
<body class="hn">
<a class="skip-link" href="#main" style="position:absolute;left:-999px">Skip to content</a>
${header('')}
<main id="main" data-no-motion>
${body}
</main>
${footer()}
${SCRIPT.replace(/(site\.js\?v=\d+")>/, "$1 defer>")}
${boardJs}
${festJs}
${payJs}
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
(function(){var main=document.querySelector('main');if(!main)return;var secs=[].slice.call(main.querySelectorAll(':scope > section'));
var name=function(s){return s.getAttribute('data-sec')||(((s.querySelector('h2')||{}).textContent||'section').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40));};
var send=function(e,p){if(window.gtag)window.gtag('event',e,p);};
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){send('home_section_view',{section:name(e.target)});io.unobserve(e.target);}});},{rootMargin:'-45% 0px -45% 0px'});secs.forEach(function(s){io.observe(s);});}
main.addEventListener('click',function(ev){var a=ev.target.closest('a,button');if(!a)return;var s=a.closest('main > section');if(!s)return;send('home_click',{section:name(s),link:(a.getAttribute('href')||a.textContent||'').trim().slice(0,80)});});})();</script>
</body>
</html>
`;
fs.writeFileSync(INDEX, html);
console.log('homepage: index.html (night airport)');
