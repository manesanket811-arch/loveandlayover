// Homepage (issue #30): index.html on the v2 design system, built from the site's data.
// Keeps the SEO head from data/home-head.html (title, description, structured data) and the
// sections other scripts fill in between markers: the budget globe (build-destinations) and the
// WhatsApp Channel button (apply-affiliates). Kept short on purpose (issue #59): the departure
// board, month picks, journey map and Klook picks live on travel.html.
// Usage: node scripts/build-home.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const { header, footer, HEAD_LINKS, SCRIPT, newsletterBox, NEWSLETTER } = require('./site-chrome.cjs');
const H = require('./build-hubs.cjs');

const INDEX = path.join(ROOT, 'index.html');
const head = fs.readFileSync(path.join(REPO, 'data', 'home-head.html'), 'utf8');
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));
const { esc, card, sgNow, tools, videos, blog } = H;

// Keep whatever the marker-based scripts last put on the page, so a homepage-only rebuild
// doesn't blank those sections (build-all re-fills them right after).
const old = fs.existsSync(INDEX) ? fs.readFileSync(INDEX, 'utf8') : '';
const keep = (name) => { const m = old.match(new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`)); return m ? m[0] : `<!-- ${name}:start --><!-- ${name}:end -->`; };

// Festival themes (issue #58): the festival showing today (Singapore date), from data/festivals.json
const FD = require('./festival-deco.cjs');
const FESTIVALS = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'festivals.json'), 'utf8')).festivals;
const todaySg = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
const fest = FD.pick(FESTIVALS, process.env.FEST_DATE || todaySg);
// Short New Year banner above the hero; it replaces the New Year ribbon. The next festival's ribbon shows as well
const nyBanner = require('./new-year-banner.cjs').banner(process.env.FEST_DATE || todaySg);
const festRibbon = fest && !(nyBanner && fest.deco === 'newyear') ? `<a class="fest-ribbon fr-${fest.deco}" href="${fest.url}" data-fest-from="${fest.from}" data-fest-to="${fest.to}"><span aria-hidden="true">${fest.emoji}</span><span>${esc(fest.text)}</span><b>${esc(fest.cta)} →</b></a>` : '';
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
const latest = videos.filter((v) => v.duration !== '< 1 min').sort((a, b) => b.published.localeCompare(a.published))[0];
const LOGOS = [
  ['komowellness.webp', 'KOMO Wellness'], ['sunnystep.webp', 'Sunnystep'], ['funvee.webp', 'Funvee City Tour'], ['scentopia-logo.webp', 'Scentopia'],
  ['imagica-logo.webp', 'Imagica'], ['serrano.webp', 'Serrano Resort'], ['tomacado.webp', 'Tomacado'], ['kailashparbat.webp', 'Kailash Parbat'],
  ['bikanerwala.webp', 'Bikanerwala'], ['biryanibykilo.webp', 'Biryani by Kilo'], ['maujicafe.webp', 'Mauji Cafe'], ['banglorecafe.webp', 'Bangalore Cafe'],
  ['wetnjoy.webp', "Wet'n Joy"], ['pratha%20Jewellery.webp', 'Pratha Jewellery'],
  ['balajibhawan.webp', 'Balaji Bhawan'], ['copperchimney.webp', 'Copper Chimney'], ['pandaremit.webp', 'Panda Remit'], ['klook.webp', 'Klook'], ['evisas.webp', 'evisas.com'], ['theparentcompany.webp', 'The Parent Company'],
];
const hindi = (blog.sections.find((s) => s.id === 'hindi') || { posts: [] }).posts;

// Proof strip under the hero (issue #59): numbers already on the site and our partners' logos
const proofLogos = LOGOS.map(([f, a]) => `<span class="pf-logo"><img src="/assets/brands/${f}" alt="${esc(a)}" loading="lazy" width="120" height="84"></span>`).join('');
const proof = `<div class="proof" data-sec="proof">
      <div class="pf-stats"><span><b data-count>${floorK(stats.youtube.views)}</b> YouTube views</span><span><b data-count>45K+</b> community</span><span><b data-count>20+</b> brand partners</span></div>
      <div class="pf-logos" aria-label="Brands we've worked with"><div class="pf-track">${proofLogos}<span class="pf-dup" aria-hidden="true">${proofLogos.replace(/alt="[^"]*"/g, 'alt=""')}</span></div></div>
    </div>`;
// 'What brings you here?' (issue #59): three cards, each with one page to start with. The card a returning
// reader uses most comes first (data-fav, set from their reading history).
const START = [
  { j: 'move', h: "I'm moving to Singapore", img: 'singapore-hdb', c: '#7a3a12', first: ['Moving from India: the complete guide', '/blog/moving-to-singapore-from-india.html'], links: [['How to get a job', '/blog/how-to-get-a-job-in-singapore.html'], ['Is my salary enough?', '/singapore-salary-calculator.html'], ['Make my move plan', '/singapore-move-planner.html']], all: ['Everything about moving', '/move.html'] },
  { j: 'live', h: 'I live here', img: 'little-india', c: '#0c524b', first: ['What living here really costs', '/blog/cost-of-living-in-singapore.html'], links: [['Send money to India', '/blog/send-money-from-singapore-to-india.html'], ['Indian groceries', '/blog/indian-groceries-in-singapore.html'], ["Today's Singapore news", '/singapore-news.html']], all: ['Everything about living here', '/live.html'] },
  { j: 'travel', h: "I'm planning a trip", img: 'gardens-by-the-bay', c: '#22397f', first: ['Singapore for first-timers', '/blog/singapore-first-timer-guide.html'], links: [['Singapore visa for Indians', '/blog/singapore-visa-for-indians.html'], ['Trip cost in rupees', '/singapore-trip-cost-calculator.html'], ['53 country guides', '/destinations/']], all: ['Everything about travel', '/travel.html'] },
];
const ST_CSS = `<style>
.st { margin-top: clamp(32px, 5vw, 56px); } .st > h2 { font-size: clamp(1.7rem, 3.4vw, 2.5rem); font-weight: 900; margin-bottom: 20px; }
.st-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.st-card { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; padding: 24px; border-radius: var(--r-lg); color: #fff; box-shadow: var(--sh-2); }
.st-card::before { content: ''; position: absolute; inset: 0; z-index: -2; background: var(--img) center / cover; }
.st-card::after { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, color-mix(in srgb, var(--c) 72%, transparent), color-mix(in srgb, var(--c) 94%, #000 6%) 45%); }
.st-card h3 { font-family: var(--serif); font-size: 1.55rem; font-weight: 900; line-height: 1.15; color: #fff; }
.st-first { display: block; margin: 16px 0 8px; padding: 13px 16px; border-radius: 14px; background: #fff; color: #0b1526; transition: transform .2s; } .st-first:hover { transform: translateY(-2px); }
.st-first small { display: block; font-size: .8rem; font-weight: 600; color: #9a4512; } .st-first b { font-size: 1rem; line-height: 1.3; }
.st-card ul { list-style: none; margin: 0; padding: 0; } .st-card li a { display: block; padding: 10px 0; color: #fff; font-weight: 600; font-size: .96rem; border-bottom: 1px solid rgba(255,255,255,.2); } .st-card li:last-child a { border: 0; padding-bottom: 0; } .st-card li a:hover { text-decoration: underline; text-underline-offset: 4px; } .st-card .st-all { opacity: .88; }
html[data-fav="move"] [data-j="move"], html[data-fav="live"] [data-j="live"], html[data-fav="travel"] [data-j="travel"] { order: -1; }
@media (max-width: 860px) { .st-grid { grid-template-columns: minmax(0, 1fr); gap: 14px; } .st-card { padding: 20px; } }
</style>`;
// Three guides under the tools; each needs a card in data/blog.json
const PICKS = ['/blog/malaysia-visa-for-indians-2027.html', '/blog/where-to-live-in-singapore-for-indians.html', '/blog/singapore-income-tax-for-indians.html'];
const body = `${ST_CSS}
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
    <div class="st" id="start" role="group" aria-labelledby="stH">
      <h2 id="stH">What brings you here?</h2>
      <div class="st-grid">${START.map((c) => `<div class="st-card" data-j="${c.j}" style="--img:url('/images/destinations/thumbs/${c.img}-hero.webp');--c:${c.c}"><h3>${c.h}</h3><a class="st-first" href="${c.first[1]}"><small>Start here</small><b>${c.first[0]} <span aria-hidden="true">→</span></b></a><ul>${c.links.map(([n, u]) => `<li><a href="${u}">${n}</a></li>`).join('')}<li><a class="st-all" href="${c.all[1]}">${c.all[0]} →</a></li></ul></div>`).join('')}</div>
    </div>
    ${proof}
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

<section class="sec" data-sec="guides">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Guides</span><h2>Our most useful guides</h2></div><a class="more" href="/blog.html">All guides →</a></div>
    <div class="cards">${PICKS.map((u) => card(u)).join('')}</div>
    <div class="hindi-line"><a href="/hindi.html" lang="hi"><b>हिंदी में पढ़ें →</b></a>${hindi.slice(0, 3).map((u) => { const p = blog.posts[u]; return p ? `<a href="${u}" lang="hi">${esc(p.title)}</a>` : ''; }).join('')}</div>
  </div>
</section>

${keep('globe')}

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
      <p class="vsr-links"><span>Or watch a series</span>${videoSeries.map((s) => `<a href="${s.url}">${esc(s.name)}</a>`).join('')}<a href="/videos.html">All videos</a></p>
    </div>
  </div>
</section>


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
var name=function(s){return s.getAttribute('data-sec')||(((s.querySelector('h2')||{}).textContent||'section').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40));};
var send=function(e,p){if(window.gtag)window.gtag('event',e,p);};
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){send('home_section_view',{section:name(e.target)});io.unobserve(e.target);}});},{rootMargin:'-45% 0px -45% 0px'});secs.forEach(function(s){io.observe(s);});}
main.addEventListener('click',function(ev){var a=ev.target.closest('a,button');if(!a)return;var s=a.closest('.proof')||a.closest('main > section');if(!s)return;send('home_click',{section:name(s),link:(a.getAttribute('href')||a.textContent||'').trim().slice(0,80)});});})();</script>
</body>
</html>
`;
fs.writeFileSync(INDEX, html);
console.log('homepage: index.html (v2)');
