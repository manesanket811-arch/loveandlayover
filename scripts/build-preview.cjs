// Redesign prototype (issues #29 and #30): builds site/preview/index.html (new homepage)
// and site/preview/move.html (Move hub) from the site's real data, on the new design system
// in site/preview/ds.css. Not linked from the site, noindex, blocked in robots.txt and
// outside the folders the sitemap and search index read.
// Usage: node scripts/build-preview.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const OUT = path.join(ROOT, 'preview');
const blog = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'blog.json'), 'utf8'));
const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8'));
const newsDir = path.join(REPO, 'data', 'news-daily');
const news = JSON.parse(fs.readFileSync(path.join(newsDir, fs.readdirSync(newsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().pop()), 'utf8'));
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const post = (url) => blog.posts[url];
const section = (id) => (blog.sections.find((s) => s.id === id) || { posts: [] }).posts;
const floorK = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}K+` : String(n));

const TOOLS = [
  { j: 'move', ic: '💼', name: 'Salary & EP calculator', d: 'Take-home pay, EP eligibility and savings, in S$ and rupees.', url: '/singapore-salary-calculator.html', cta: 'Check my offer' },
  { j: 'move', ic: '🎯', name: 'COMPASS score calculator', d: 'Estimate your Employment Pass points. 40 to pass.', url: '/compass-score-calculator.html', cta: 'Estimate my score' },
  { j: 'live', ic: '💸', name: 'SGD to INR transfer calculator', d: "Today's rate and the hidden cost of any transfer quote.", url: '/sgd-to-inr-transfer-calculator.html', cta: 'Check my transfer' },
  { j: 'travel', ic: '🧮', name: 'Singapore trip cost', d: 'Your trip budget from India, in rupees.', url: '/singapore-trip-cost-calculator.html', cta: 'Plan my budget' },
  { j: 'travel', ic: '✈️', name: 'Changi layover planner', d: 'Airside, Jewel or the city: a plan for your layover.', url: '/changi-layover-planner.html', cta: 'Plan my layover' },
  { j: 'travel', ic: '🛂', name: 'Visa checker for Indians', d: 'Visa-free, on arrival or e-visa, for any country.', url: '/visa-checker.html', cta: 'Check a visa' },
  { j: 'travel', ic: '🧭', name: 'Trip finder quiz', d: 'Six questions, destination ideas that fit.', url: '/trip-finder.html', cta: 'Find my trip' },
];
const J = { move: 'Move', live: 'Live', travel: 'Travel' };

const NAV = [
  ['Move', '/preview/move.html', 'dot-move'],
  ['Live', '/blog.html#living', 'dot-live'],
  ['Travel', '/destinations/', 'dot-travel'],
  ['Tools', '/tools.html', ''],
  ['News', '/singapore-news.html', ''],
  ['For brands', '/media-kit.html', ''],
];

const LOGOS = [
  ['komowellness.webp', 'KOMO Wellness'], ['sunnystep.webp', 'Sunnystep'], ['funvee.webp', 'Funvee City Tour'], ['scentopia-logo.webp', 'Scentopia'],
  ['imagica-logo.webp', 'Imagica'], ['serrano.webp', 'Serrano Resort'], ['kailashparbat.webp', 'Kailash Parbat'],
];

function layout({ title, active, body }) {
  const nav = NAV.map(([n, u, c]) => `<a href="${u}" class="${c}"${n === active ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} · Preview</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/fraunces-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/fonts.css?v=1">
<link rel="stylesheet" href="/preview/ds.css?v=1">
</head>
<body>
<div class="pv-bar"><b>Preview</b> of the new design. Not live yet: <a href="/preview/">Home</a> · <a href="/preview/move.html">Move hub</a></div>
<header class="hd" id="hd">
  <div class="wrap">
    <a href="/preview/" class="brand"><img src="/public/images/brand/logo-mark.svg" alt="" width="30" height="30">Love &amp; Layovers</a>
    <nav class="nav" aria-label="Main">${nav}</nav>
    <div class="hd-actions">
      <a class="icon-btn" href="/blog.html" aria-label="Search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a>
      <button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>
  </div>
</header>
<div class="drawer" id="drawer" aria-hidden="true">
  <div class="scrim" data-close></div>
  <div class="sheet" role="dialog" aria-label="Menu">
    <div class="grab"></div>
    <div class="j">
      <a href="/preview/move.html" style="background:var(--move)">Move<small>Jobs, passes, salary</small></a>
      <a href="/blog.html#living" style="background:var(--live)">Live<small>Money, family, life</small></a>
      <a href="/destinations/" style="background:var(--travel)">Travel<small>Singapore &amp; beyond</small></a>
    </div>
    <div class="list">
      <a href="/tools.html">Free tools <span>→</span></a>
      <a href="/singapore-news.html">Singapore news <span>→</span></a>
      <a href="/videos.html">Videos <span>→</span></a>
      <a href="/media-kit.html">For brands <span>→</span></a>
      <a href="/about.html">About us <span>→</span></a>
    </div>
  </div>
</div>
<main id="main">
${body}
</main>
<footer class="ft">
  <div class="wrap">
    <div class="ft-grid">
      <div class="about"><span class="brand" style="color:#fff"><img src="/public/images/brand/logo-mark-light.svg" alt="" width="28" height="28">Love &amp; Layovers</span><p>Sanket &amp; Nikita, an Indian couple in Singapore. Honest guides, free tools and vlogs for Indians moving to, living in and visiting Singapore.</p></div>
      <div><h4>Move</h4><ul><li><a href="/blog/moving-to-singapore-from-india.html">Moving guide</a></li><li><a href="/blog/how-to-get-a-job-in-singapore.html">Getting a job</a></li><li><a href="/compass-score-calculator.html">COMPASS</a></li><li><a href="/blog/renting-a-flat-in-singapore.html">Renting</a></li></ul></div>
      <div><h4>Live</h4><ul><li><a href="/sgd-to-inr-transfer-calculator.html">Send money home</a></li><li><a href="/blog/indian-groceries-in-singapore.html">Indian groceries</a></li><li><a href="/blog/schools-for-indian-kids-in-singapore.html">Schools</a></li><li><a href="/singapore-news.html">News</a></li></ul></div>
      <div><h4>Travel</h4><ul><li><a href="/blog/singapore-trip-cost-from-india.html">Singapore trip cost</a></li><li><a href="/destinations/">Destinations</a></li><li><a href="/changi-layover-planner.html">Layover planner</a></li><li><a href="/visa-checker.html">Visa checker</a></li></ul></div>
      <div><h4>Watch</h4><ul><li><a href="/videos.html">All videos</a></li><li><a href="/videos/life-in-singapore.html">Life in Singapore</a></li><li><a href="https://www.youtube.com/@LoveAndLayover">YouTube</a></li><li><a href="https://www.instagram.com/loveandlayover">Instagram</a></li></ul></div>
      <div><h4>Brands</h4><ul><li><a href="/media-kit.html">Media kit</a></li><li><a href="/indian-creators-singapore.html">Indian creators in Singapore</a></li><li><a href="/work-with-us.html">Work with us</a></li><li><a href="/about.html">About us</a></li></ul></div>
    </div>
    <div class="bottom"><span>© 2026 Love and Layovers · Sanket &amp; Nikita · <a href="/about.html#affiliate-disclosure">Partner links</a></span><a href="mailto:theloveandlayover@gmail.com">theloveandlayover@gmail.com</a></div>
  </div>
</footer>
<script>
(function(){var h=document.getElementById('hd');addEventListener('scroll',function(){h.classList.toggle('scrolled',scrollY>8)},{passive:true});
var d=document.getElementById('drawer'),b=document.getElementById('menuBtn');function t(o){d.classList.toggle('open',o);b.setAttribute('aria-expanded',o);d.setAttribute('aria-hidden',!o);document.body.style.overflow=o?'hidden':''}
b.addEventListener('click',function(){t(!d.classList.contains('open'))});d.addEventListener('click',function(e){if(e.target.hasAttribute('data-close'))t(false)});addEventListener('keydown',function(e){if(e.key==='Escape')t(false)});})();
</script>
</body>
</html>
`;
}

const toolCard = (t) => `<a class="tool" href="${t.url}"><span class="ic" aria-hidden="true">${t.ic}</span><span class="t t-${t.j}">${J[t.j]}</span><h3>${esc(t.name)}</h3><p>${esc(t.d)}</p><span class="cta">${esc(t.cta)} →</span></a>`;
const card = (url) => { const p = post(url); if (!p) return ''; return `<a class="card" href="${url}"><div class="img" style="background-image:url('${p.img}')" role="img" aria-label="${esc(p.alt || '')}"></div><div class="body">${p.chips && p.chips[0] ? `<span class="chip">${esc(p.chips[0])}</span>` : ''}<h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></div></a>`; };
const row = (url) => { const p = post(url); if (!p) return ''; return `<a class="row" href="${url}"><img src="${p.img}" alt="" loading="lazy" width="76" height="54"><span><b>${esc(p.title)}</b><small>${esc(p.meta || p.date || '')}</small></span></a>`; };
const latest = videos.filter((v) => v.duration !== '< 1 min').sort((a, b) => b.published.localeCompare(a.published))[0];
const logos = LOGOS.map(([f, a]) => `<div><img src="/assets/brands/${f}" alt="${esc(a)}" loading="lazy" width="200" height="140"></div>`).join('');

// ---------- Homepage ----------
const home = `
<section class="hero">
  <div class="wrap">
    <div class="hero-top"><div>
    <span class="kicker">Sanket &amp; Nikita · Indians in Singapore</span>
    <h1>Your Indian guide to <em>Singapore</em></h1>
    <p class="lead">Moving here, living here or just visiting: honest guides, free tools and vlogs from an Indian couple who made the move.</p>
    <form class="search" action="/blog.html" role="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" name="q" placeholder="Search: EP salary, rent, sending money, trip cost…" aria-label="Search the site"><button class="btn btn-primary btn-sm" type="submit">Search</button></form>
    </div><figure class="hero-pic"><img src="/assets/self/slides/couple-8.webp" alt="Sanket and Nikita at Jewel Changi" width="900" height="1125" fetchpriority="high"><figcaption>Sanket &amp; Nikita · Living in Singapore</figcaption></figure></div>
    <div class="journeys">
      <a class="jc" href="/preview/move.html" style="--img:url('/images/destinations/singapore-hdb-hero.webp');--c:#7a3a12"><span class="go">→</span><span class="tag">I'm moving</span><h2>Move</h2><p>Jobs, Employment Pass, salary, renting and your first month.</p><ul><li>COMPASS calculator</li><li>Is my salary enough?</li><li>First 30 days checklist</li></ul></a>
      <a class="jc" href="/blog.html#living" style="--img:url('/images/destinations/little-india-hero.webp');--c:#0c524b"><span class="go">→</span><span class="tag">I live here</span><h2>Live</h2><p>Money, family, festivals and everything that changes in 2027.</p><ul><li>Send money to India</li><li>Indian groceries &amp; schools</li><li>Daily Singapore news</li></ul></a>
      <a class="jc" href="/destinations/" style="--img:url('/images/destinations/gardens-by-the-bay-hero.webp');--c:#22397f"><span class="go">→</span><span class="tag">I'm visiting</span><h2>Travel</h2><p>Singapore trips from India, layovers and getaways across Asia.</p><ul><li>Trip cost in rupees</li><li>5-day itinerary</li><li>Visa checker</li></ul></a>
    </div>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Free tools</span><h2>Plan it in 30 seconds</h2></div><a class="more" href="/tools.html">All tools →</a></div>
    <div class="tools">${TOOLS.slice(0, 4).map(toolCard).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="live-dot">Updated daily</span><h2 style="margin-top:8px">Today in Singapore</h2></div><a class="more" href="/singapore-news.html">All news →</a></div>
    <div class="brief">${news.items.slice(0, 3).map((i) => `<a href="/singapore-news.html#briefing"><small>${esc(i.topic)}</small><b>${esc(i.headline)}</b><span>${esc(i.source)}</span></a>`).join('')}</div>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Start here</span><h2>Our most useful guides</h2></div><a class="more" href="/blog.html">All guides →</a></div>
    <div class="cards big">${[...new Set([...blog.featured, '/blog/singapore-changes-2027-for-indians.html', '/blog/send-money-from-singapore-to-india.html', '/blog/singapore-trip-cost-from-india.html'])].slice(0, 6).map(card).join('')}</div>
  </div>
</section>

<section class="sec sec-ink">
  <div class="wrap vid">
    <a class="player" href="/videos/${latest.id}.html" style="background-image:url('https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg')" aria-label="Watch ${esc(latest.title)}"></a>
    <div>
      <span class="kicker">Latest video</span>
      <h3>${esc(latest.title.replace(/\s*[|#].*$/, ''))}</h3>
      <p>${floorK(stats.youtube.views)} views on our channel. New vlogs on life in Singapore and travel every week.</p>
      <a class="series" href="/videos/life-in-singapore.html"><small>Series</small><b>Life in Singapore: 30-day vlog</b>Watch from day 1 →</a>
    </div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">हिंदी में</span><h2>Hindi guides</h2><p>Our most-read guides, in Hindi, for families and travellers in India.</p></div></div>
    <div class="rows">${section('hindi').map(row).join('')}</div>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="brand-panel">
      <div>
        <span class="kicker">For brands</span>
        <h2>Reach Indians in Singapore and India</h2>
        <p>YouTube vlogs, Reels and guides in English and Hindi, for an audience across Singapore and India.</p>
        <div class="stats"><div><b>${floorK(stats.youtube.views)}</b><span>YouTube views</span></div><div><b>45K+</b><span>Community</span></div><div><b>14+</b><span>Brand partners</span></div></div>
        <a class="btn btn-primary" href="/media-kit.html">See our media kit →</a>
      </div>
      <div class="logos">${logos}</div>
    </div>
  </div>
</section>

<section class="sec follow">
  <div class="wrap">
    <h2>Follow our life in Singapore</h2>
    <p>New vlogs, Reels and the daily Singapore briefing on WhatsApp.</p>
    <div class="row-btns"><a class="btn btn-yt" href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1">▶ YouTube</a><a class="btn btn-ig" href="https://www.instagram.com/loveandlayover">Instagram</a><a class="btn btn-wa" href="https://whatsapp.com/channel/0029VbE9NJG6buMD4hFaTo0E">WhatsApp Channel</a></div>
  </div>
</section>`;

// ---------- Move hub ----------
const STEPS = [
  ['Get a job offer', 'How Indians find jobs in Singapore, interviews and work culture.', [['Getting a job', '/blog/how-to-get-a-job-in-singapore.html'], ['Interview tips', '/blog/singapore-work-culture-and-interview-tips.html']]],
  ['Check your pass', 'Salary minimums and COMPASS points for the Employment Pass in 2027.', [['COMPASS calculator', '/compass-score-calculator.html'], ['2027 changes', '/blog/singapore-changes-2027-for-indians.html']]],
  ['Is the salary enough?', 'Take-home pay, rent and savings in rupees.', [['Salary calculator', '/singapore-salary-calculator.html'], ['What is a good salary', '/blog/good-salary-in-singapore.html']]],
  ['Find a home', 'Renting a flat or room as an Indian professional.', [['Renting guide', '/blog/renting-a-flat-in-singapore.html']]],
  ['Your first 30 days', 'SIM, bank, MRT card, money home and family passes.', [['First 30 days', '/blog/first-30-days-in-singapore.html'], ['Send money home', '/sgd-to-inr-transfer-calculator.html']]],
];
const moveFaq = [
  ['What salary do I need for an Employment Pass in 2027?', 'From 1 January 2027 the minimum is S$6,000 a month for new applications (S$6,600 in financial services), rising with age. You also need 40 COMPASS points.'],
  ['Can my family join me?', 'Employment Pass holders earning at least S$6,000 a month can apply for Dependant\'s Passes for a spouse and children. See our Dependant\'s Pass guide.'],
  ['How much does it cost to live in Singapore?', 'Rent is the biggest cost. Use our salary calculator to see take-home pay, typical rent and what you could save, in S$ and rupees.'],
];
const move = `
<section class="hub-hero" style="--img:url('/images/destinations/singapore-hdb-hero.webp');--c:var(--move)">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/preview/">Home</a> › Move</nav>
    <span class="kicker" style="color:var(--gold)">Moving to Singapore from India</span>
    <h1>Your move to Singapore, <em>step by step</em></h1>
    <p class="lead">Jobs, work passes, salary, renting and your first month, from an Indian couple who made the move. Free tools to check every number.</p>
    <div class="chips"><a href="/compass-score-calculator.html">COMPASS calculator</a><a href="/singapore-salary-calculator.html">Salary &amp; EP</a><a href="/blog/singapore-changes-2027-for-indians.html">2027 changes</a><a href="/blog/moving-to-singapore-hindi.html">हिंदी गाइड</a></div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">The journey</span><h2>Five steps to your move</h2></div></div>
    <div class="steps" style="--c:var(--move)">${STEPS.map(([h, p, links]) => `<div class="step"><h3>${h}</h3><p>${p}</p><div class="links">${links.map(([n, u]) => `<a href="${u}">${n} →</a>`).join('')}</div></div>`).join('')}</div>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Free tools</span><h2>Check your numbers</h2></div><a class="more" href="/tools.html">All tools →</a></div>
    <div class="tools" style="grid-template-columns:repeat(3,minmax(0,1fr))">${TOOLS.filter((t) => t.j === 'move' || t.url.includes('transfer')).map(toolCard).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="callout"><div><b>Moving in 2027?</b><p>Higher EP salaries, the Malaysia visa rule and new driving rules start next year.</p></div><a class="btn btn-primary" href="/blog/singapore-changes-2027-for-indians.html">What changes in 2027 →</a></div>
  </div>
</section>

<section class="sec" style="padding-top:0">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Guides</span><h2>Everything about moving</h2></div></div>
    <div class="cards">${section('moving').filter((u) => u.startsWith('/blog/')).map(card).join('')}</div>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">हिंदी में</span><h2>Read in Hindi</h2></div></div>
    <div class="rows">${['/blog/moving-to-singapore-hindi.html', '/blog/singapore-salary-hindi.html', '/blog/singapore-visa-hindi.html'].map(row).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">FAQs</span><h2>Questions we get asked</h2></div></div>
    <div class="faq">${moveFaq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
    <div class="callout" style="margin-top:28px;background:var(--teal-soft);border-color:rgba(18,117,107,.25)"><div><b>Still have questions?</b><p>Book a free 30-minute video call with us, in English, Hindi or Marathi.</p></div><a class="btn btn-primary" href="/ask-us.html">Book a free call →</a></div>
  </div>
</section>`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), layout({ title: 'Your Indian guide to Singapore', active: '', body: home }));
fs.writeFileSync(path.join(OUT, 'move.html'), layout({ title: 'Moving to Singapore from India', active: 'Move', body: move }));
console.log('preview: index.html, move.html');
