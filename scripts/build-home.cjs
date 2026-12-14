// Homepage (issue #30): index.html on the v2 design system, built from the site's data.
// Keeps the SEO head from data/home-head.html (title, description, structured data) and the
// sections other scripts fill in between markers: news is built here; the journey map
// (build-home-map), "where to go this month" (build-destinations), the Klook picks
// (apply-affiliates) and the WhatsApp Channel button (apply-affiliates) keep their markers.
// Usage: node scripts/build-home.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const { header, footer, HEAD_LINKS, SCRIPT } = require('./site-chrome.cjs');
const H = require('./build-hubs.cjs');

const INDEX = path.join(ROOT, 'index.html');
const head = fs.readFileSync(path.join(REPO, 'data', 'home-head.html'), 'utf8');
const stats = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'channel-stats.json'), 'utf8'));
const { esc, card, row, sgNow, tools, news, videos, blog } = H;

// Keep whatever the marker-based scripts last put on the page, so a homepage-only rebuild
// doesn't blank those sections (build-all re-fills them right after).
const old = fs.existsSync(INDEX) ? fs.readFileSync(INDEX, 'utf8') : '';
const keep = (name) => { const m = old.match(new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`)); return m ? m[0] : `<!-- ${name}:start --><!-- ${name}:end -->`; };

const toolCount = (fs.readFileSync(path.join(ROOT, 'tools.html'), 'utf8').match(/<a class="tool"[^>]*? href="\/(?!ask-us)[^"]+"/g) || []).length;
const floorK = (n) => (n >= 1000 ? `${Math.floor(n / 1000)}K+` : String(n));
const SLIDES = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `/assets/self/slides/couple-${i}.webp`);
const shorts = videos.filter((v) => v.duration === '< 1 min').sort((a, b) => b.published.localeCompare(a.published)).slice(0, 6);
const latest = videos.filter((v) => v.duration !== '< 1 min').sort((a, b) => b.published.localeCompare(a.published))[0];
const LOGOS = [
  ['komowellness.webp', 'KOMO Wellness'], ['sunnystep.webp', 'Sunnystep'], ['funvee.webp', 'Funvee City Tour'], ['scentopia-logo.webp', 'Scentopia'],
  ['imagica-logo.webp', 'Imagica'], ['serrano.webp', 'Serrano Resort'], ['tomacado.webp', 'Tomacado'], ['kailashparbat.webp', 'Kailash Parbat'],
  ['bikanerwala.webp', 'Bikanerwala'], ['biryanibykilo.webp', 'Biryani by Kilo'], ['maujicafe.webp', 'Mauji Cafe'], ['banglorecafe.webp', 'Bangalore Cafe'],
  ['wetnjoy.webp', "Wet'n Joy"], ['pratha%20Jewellery.webp', 'Pratha Jewellery'],
];
const featured = [...new Set([...blog.featured, '/blog/singapore-changes-2027-for-indians.html', '/blog/send-money-from-singapore-to-india.html', '/blog/singapore-trip-cost-from-india.html'])].slice(0, 6);
const hindi = (blog.sections.find((s) => s.id === 'hindi') || { posts: [] }).posts;

const body = `
<section class="hero home-hero">
  <div class="wrap">
    <div class="hero-top"><div>
      <span class="kicker">Sanket &amp; Nikita · Indians in Singapore</span>
      <h1>Your Indian guide to <span class="rot" data-rot="moving to|living in|exploring"><em>moving to</em><i class="rot-sizer" aria-hidden="true" style="visibility:hidden;position:absolute;font-style:italic;font-weight:600;white-space:nowrap">moving to</i><i class="rot-sizer" aria-hidden="true" style="visibility:hidden;position:absolute;font-style:italic;font-weight:600;white-space:nowrap">living in</i><i class="rot-sizer" aria-hidden="true" style="visibility:hidden;position:absolute;font-style:italic;font-weight:600;white-space:nowrap">exploring</i></span> <em class="plain">Singapore</em></h1>
      <p class="lead">Moving here, living here or just visiting: honest guides, free tools and vlogs from an Indian couple who made the move.</p>
      <form class="search" action="/blog.html" role="search" data-home-search><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" name="q" placeholder="Try: EP salary, rent, send money, trip cost…" aria-label="Search the site" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit">Search</button></form>
      <div class="hero-pop"><span>Popular:</span><a href="/compass-score-calculator.html">COMPASS</a><a href="/blog/singapore-changes-2027-for-indians.html">2027 changes</a><a href="/sgd-to-inr-transfer-calculator.html">SGD to INR</a><a href="/blog/thaipusam-singapore-2027.html">Thaipusam</a></div>
    </div>
    <figure class="hero-pic" data-slides='${JSON.stringify(SLIDES)}'><img src="${SLIDES[7]}" alt="Sanket and Nikita in Singapore" width="900" height="1125" loading="lazy"><figcaption>Sanket &amp; Nikita · Living in Singapore</figcaption></figure></div>
    <div class="journeys">
      <a class="jc" href="/move.html" style="--img:url('/images/destinations/thumbs/singapore-hdb-hero.webp');--c:#7a3a12"><span class="go">→</span><span class="tag">I'm moving</span><h2>Move</h2><p>Jobs, Employment Pass, salary, renting and your first month.</p><ul><li>COMPASS calculator</li><li>Is my salary enough?</li><li>First 30 days checklist</li></ul></a>
      <a class="jc" href="/live.html" style="--img:url('/images/destinations/thumbs/little-india-hero.webp');--c:#0c524b"><span class="go">→</span><span class="tag">I live here</span><h2>Live</h2><p>Money, family, festivals and everything that changes in 2027.</p><ul><li>Send money to India</li><li>Indian groceries &amp; schools</li><li>Daily Singapore news</li></ul></a>
      <a class="jc" href="/travel.html" style="--img:url('/images/destinations/thumbs/gardens-by-the-bay-hero.webp');--c:#22397f"><span class="go">→</span><span class="tag">I'm visiting</span><h2>Travel</h2><p>Singapore trips from India, layovers and getaways across Asia.</p><ul><li>Trip cost in rupees</li><li>5-day itinerary</li><li>Visa checker</li></ul></a>
    </div>
  </div>
</section>

<section class="sec" style="padding-top:0;padding-bottom:0">
  <div class="wrap">${sgNow()}</div>
</section>

<section class="sec sec-sand" style="margin-top:clamp(40px,6vw,72px)">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Free tools</span><h2>Plan it in 30 seconds</h2></div><a class="more" href="/tools.html">All ${toolCount} tools →</a></div>
    ${tools(['salary', 'compass', 'transfer', 'trip'])}
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="live-dot">Updated every morning</span><h2 style="margin-top:8px">Today in Singapore</h2></div><a class="more" href="/singapore-news.html">All news →</a></div>
    <div class="brief">${news.items.slice(0, 3).map((i) => `<a href="/singapore-news.html#briefing"><small>${esc(i.topic)}</small><b>${esc(i.headline)}</b><span>${esc(i.source)}</span></a>`).join('')}</div>
  </div>
</section>

<section class="sec sec-sand">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">Start here</span><h2>Our most useful guides</h2></div><a class="more" href="/blog.html">All guides →</a></div>
    <div class="cards big">${featured.map((u) => card(u)).join('')}</div>
  </div>
</section>

<section class="sec sec-ink">
  <div class="wrap vid">
    <a class="player" href="/videos/${latest.id}.html" aria-label="Watch ${esc(latest.title)}"><img src="https://i.ytimg.com/vi/${latest.id}/maxresdefault.jpg" alt="" loading="lazy" width="1280" height="720" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg'"></a>
    <div>
      <span class="kicker">Latest video</span>
      <h3>${esc(latest.title.replace(/\s*[|#].*$/, ''))}</h3>
      <p><b data-count>${floorK(stats.youtube.views)}</b> views on our channel. New vlogs on life in Singapore and travel every week.</p>
      <a class="series" href="/videos/life-in-singapore.html"><small>Series</small><b>Life in Singapore: 30-day vlog</b>Watch from day 1 →</a>
    </div>
  </div>
  <div class="wrap">
    <div class="sec-h" style="margin:40px 0 16px"><div><span class="kicker">Shorts</span><h2 style="font-size:1.5rem">Quick ones</h2></div><a class="more" href="/videos.html">All videos →</a></div>
    <div class="shorts-row">${shorts.map((v) => `<a class="short-card" href="/videos/${v.id}.html"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span>${esc(v.title.replace(/\s*[|#].*$/, '').slice(0, 70))}</span></a>`).join('')}</div>
  </div>
</section>

${keep('journey')}

${keep('month')}

<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">हिंदी में</span><h2>Hindi guides</h2><p>Our most-read guides, in Hindi, for families and travellers in India.</p></div></div>
    <div class="rows">${hindi.map(row).join('')}</div>
  </div>
</section>

${keep('klook')}

<section class="sec sec-sand">
  <div class="wrap">
    <div class="brand-panel">
      <div>
        <span class="kicker">For brands</span>
        <h2>Reach Indians in Singapore and India</h2>
        <p>YouTube vlogs, Reels and guides in English and Hindi, for an audience across Singapore and India.</p>
        <div class="stats"><div><b data-count>${floorK(stats.youtube.views)}</b><span>YouTube views</span></div><div><b data-count>45K+</b><span>Community</span></div><div><b data-count>14+</b><span>Brand partners</span></div></div>
        <a class="btn btn-primary" href="/media-kit.html">See our media kit →</a>
      </div>
      <div class="logo-wall">${LOGOS.map(([f, a]) => `<div class="logo-tile"><img src="/assets/brands/${f}" alt="${esc(a)}" loading="lazy" width="200" height="140"></div>`).join('')}</div>
    </div>
  </div>
</section>

<section class="sec follow">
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
<link rel="preload" as="image" href="/images/destinations/thumbs/singapore-hdb-hero.webp" type="image/webp" media="(max-width: 860px)" fetchpriority="high">`)}<link rel="stylesheet" href="/css/core.css?v=1">
<link rel="stylesheet" href="/css/hub.css?v=6">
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
</body>
</html>
`;
fs.writeFileSync(INDEX, html);
console.log('homepage: index.html (v2)');
