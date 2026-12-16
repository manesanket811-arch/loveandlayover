// Homepage "Our journey so far" map: a dotted map of Asia (data/home-map.json) with
// the route we've filmed drawn as an animated flight path, plus a dot for every
// destination guide in view. Written between <!-- journey:start --> and
// <!-- journey:end --> in site/index.html. Route stops are listed in STOPS below.
// Usage: node scripts/build-home-map.cjs   (part of build-all)
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR } = require('./paths.cjs');
const { CITY } = require('./guide-data.cjs');

const MAP = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'home-map.json'), 'utf8'));
const { west, north, east, south } = MAP.box, K = MAP.scale;
const xy = (lon, lat) => [+((lon - west) * K).toFixed(1), +((north - lat) * K).toFixed(1)];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// The trips we've filmed, in order. label side: where the label sits relative to the dot.
const STOPS = [
  { name: 'India', note: 'Where it all began', lon: 73.86, lat: 18.52, href: '/destinations/india.html', side: 'left' },
  { name: 'Singapore', note: 'Home now', lon: 103.82, lat: 1.35, href: '/destinations/singapore.html', side: 'below' },
  { name: 'Malaysia', note: '', lon: 101.79, lat: 3.42, href: '/destinations/malaysia.html', side: 'upleft' },
  { name: 'Indonesia', note: '', lon: 104.45, lat: 1.05, href: '/blog/bintan-trip-from-singapore.html', side: 'right' },
];
// Route legs between stops (indexes into STOPS) and how much each arc bends
const LEGS = [[0, 1, -0.3], [1, 2, -0.6], [1, 3, 0.6]];

const P = STOPS.map(s => xy(s.lon, s.lat));
// Quadratic arc: the control point sits off the midpoint, perpendicular to the leg (negative bend = bulge left of travel)
const arc = ([a, b, bend]) => {
  const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const cx = (x1 + x2) / 2 - (dy / len) * bend * len, cy = (y1 + y2) / 2 + (dx / len) * bend * len;
  return `M${x1} ${y1}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
};
const legs = LEGS.map(arc);

// Guide dots: every destination guide inside the map (except the ones on our route)
const onRoute = new Set(['india', 'singapore', 'malaysia']);
const guides = fs.readdirSync(path.join(REPO, 'data', 'guides')).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''))
  .filter(slug => CITY[slug] && !onRoute.has(slug))
  .map(slug => ({ slug, city: CITY[slug][0], lat: CITY[slug][1], lon: CITY[slug][2], title: JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'guides', `${slug}.json`), 'utf8')).country || slug }))
  .filter(g => g.lon > west + 1 && g.lon < east - 1 && g.lat < north - 1 && g.lat > south + 1);

const labelAt = (s, [x, y]) => {
  const o = { left: [-14, 5, 'end'], right: [14, 6, 'start'], below: [-6, 28, 'end'], upleft: [-12, -14, 'end'] }[s.side];
  const note = s.note ? `<tspan class="jm-note" x="${x + o[0]}" dy="15">${esc(s.note)}</tspan>` : '';
  return `<text x="${x + o[0]}" y="${y + o[1]}" text-anchor="${o[2]}"><tspan class="jm-name">${esc(s.name)}</tspan>${note}</text>`;
};

const svg = `<svg class="jm-svg" id="jmSvg" viewBox="0 0 ${MAP.width} ${MAP.height}" role="img" aria-labelledby="jmTitle jmDesc" data-full="0 0 ${MAP.width} ${MAP.height}" data-focus="175 150 600 380">
      <title id="jmTitle">Map of our journey</title>
      <desc id="jmDesc">Our route so far: ${STOPS.map(s => s.name).join(', ')}, plus dots for our other destination guides.</desc>
      <defs>
        <linearGradient id="jmGrad" x1="0" x2="1"><stop offset="0" stop-color="#e8743b"/><stop offset="1" stop-color="#b5561a"/></linearGradient>
        ${legs.map((d, i) => `<mask id="jmMask${i}" maskUnits="userSpaceOnUse"><path class="jm-draw" style="--d:${0.3 + i * 1.1}s" d="${d}" pathLength="1"/></mask>`).join('\n        ')}
      </defs>
      <path class="jm-land" d="${MAP.dots}"/>
      <g class="jm-guides">
        ${guides.map((g, i) => { const [x, y] = xy(g.lon, g.lat); return `<a href="/destinations/${g.slug}.html" style="--i:${i}"><circle cx="${x}" cy="${y}" r="5"/><title>${esc(g.title)}: our guide</title></a>`; }).join('\n        ')}
      </g>
      <g class="jm-route">
        ${legs.map((d, i) => `<path d="${d}" mask="url(#jmMask${i})"/>`).join('\n        ')}
      </g>
      <path id="jmFly" d="${legs[0]}" fill="none" stroke="none"/>
      <g class="jm-plane" aria-hidden="true"><path d="M-9 0 L6 -1.6 L9 0 L6 1.6 Z M-2 0 L-6 -7 L-3 -7 L3 0 L-3 7 L-6 7 Z M-8 0 L-10 -3.5 L-8.5 -3.5 L-6 0 L-8.5 3.5 L-10 3.5 Z"/><animateMotion id="jmAnim" dur="2.2s" begin="indefinite" fill="freeze" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#jmFly"/></animateMotion></g>
      <g class="jm-stops">
        ${STOPS.map((s, i) => `<a href="${s.href}" class="jm-stop" style="--s:${[0.2, 1.4, 2.4, 3.4][i]}s"><circle class="jm-ring" cx="${P[i][0]}" cy="${P[i][1]}" r="9"/><circle class="jm-dot" cx="${P[i][0]}" cy="${P[i][1]}" r="6.5"/>${labelAt(s, P[i])}<title>${esc(s.name)}${s.note ? ': ' + esc(s.note) : ''}</title></a>`).join('\n        ')}
      </g>
    </svg>`;

const section = `<!-- journey:start -->
<section class="section journey" id="journey" aria-labelledby="journeyTitle">
  <style>
    .journey { padding-top: 64px; }
    .jm-card { position: relative; margin-top: 26px; background: var(--card, #fff); border: 1px solid var(--line); border-radius: 28px; padding: 18px; box-shadow: var(--shadow-sm); overflow: hidden; }
    .jm-card::before { content: ''; position: absolute; inset: 0; background: radial-gradient(60% 70% at 60% 75%, rgba(232,116,59,.08), transparent 70%); pointer-events: none; }
    .jm-svg { display: block; width: 100%; height: auto; position: relative; }
    .jm-land { fill: none; stroke: #d9ccba; stroke-width: 5.2; stroke-linecap: round; }
    .jm-guides circle { fill: #0a1628; opacity: 0; transform-box: fill-box; transform-origin: center; transition: transform .2s ease; }
    .jm-guides a:hover circle, .jm-guides a:focus circle { transform: scale(1.6); fill: #b5561a; }
    .jm-route path { fill: none; stroke: url(#jmGrad); stroke-width: 3.2; stroke-linecap: round; stroke-dasharray: 2 9; }
    .jm-draw { fill: none; stroke: #fff; stroke-width: 14; stroke-dasharray: 1; stroke-dashoffset: 1; }
    .jm-plane path { fill: #b5561a; }
    .jm-plane { opacity: 0; }
    .jm-stop { cursor: pointer; }
    .jm-dot { fill: #b5561a; stroke: #fff; stroke-width: 3; transform-box: fill-box; transform-origin: center; transform: scale(0); }
    .jm-ring { fill: none; stroke: #e8743b; stroke-width: 2; transform-box: fill-box; transform-origin: center; opacity: 0; }
    .jm-stop text { opacity: 0; paint-order: stroke; stroke: #fff; stroke-width: 6px; stroke-linejoin: round; }
    .jm-name { font: 800 17px var(--sans, Inter, sans-serif); fill: #0a1628; }
    .jm-note { font: 600 12.5px var(--sans, Inter, sans-serif); fill: #b5561a; letter-spacing: .02em; }
    .jm-stop:hover .jm-name, .jm-stop:focus .jm-name { fill: #b5561a; }
    .journey.go .jm-draw { animation: jmDraw 1.3s cubic-bezier(.45,0,.25,1) var(--d) forwards; }
    .journey.go .jm-dot { animation: jmPop .5s cubic-bezier(.3,1.6,.5,1) var(--s) forwards; }
    .journey.go .jm-stop text { animation: jmFade .6s ease calc(var(--s) + .2s) forwards; }
    .journey.go .jm-ring { animation: jmPulse 2.4s ease-out calc(var(--s) + .4s) infinite; }
    .journey.go .jm-guides circle { animation: jmGuide .5s ease calc(3.6s + var(--i) * 45ms) forwards; }
    .journey.go .jm-plane { animation: jmFade .3s ease .25s forwards, jmFadeOut .4s ease 2.5s forwards; }
    @keyframes jmDraw { to { stroke-dashoffset: 0; } }
    @keyframes jmPop { to { transform: scale(1); } }
    @keyframes jmFade { to { opacity: 1; } }
    @keyframes jmFadeOut { to { opacity: 0; } }
    @keyframes jmGuide { to { opacity: .55; } }
    @keyframes jmPulse { 0% { opacity: .9; transform: scale(1); } 100% { opacity: 0; transform: scale(3.2); } }
    .jm-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; margin-top: 14px; font-size: .88rem; color: var(--ink-soft); }
    .jm-legend span { display: inline-flex; align-items: center; gap: 8px; }
    .jm-legend i { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
    .jm-legend .k-route { background: #b5561a; box-shadow: 0 0 0 3px rgba(232,116,59,.25); }
    .jm-legend .k-guide { background: var(--deep, #0a1628); opacity: .55; }
    .jm-legend a { margin-left: auto; font-weight: 700; color: var(--accent); }
    @media (max-width: 640px) { .jm-card { padding: 8px; border-radius: 20px; } .jm-name { font-size: 22px; } .jm-note { font-size: 16px; } .jm-legend a { margin-left: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .jm-draw { stroke-dashoffset: 0; } .jm-dot { transform: none; } .jm-stop text { opacity: 1; } .jm-guides circle { opacity: .55; }
      .journey.go .jm-draw, .journey.go .jm-dot, .journey.go .jm-stop text, .journey.go .jm-guides circle, .journey.go .jm-ring, .journey.go .jm-plane { animation: none; }
    }
  </style>
  <div class="wrap">
    <div class="sec-head">
      <div>
        <span class="kicker">Our journey so far</span>
        <h2 id="journeyTitle">From India to Singapore, and every layover since</h2>
        <p>We moved from India to Singapore and started filming the trips in between. Tap a stop to open the guide, or a dot for one of our destination guides.</p>
      </div>
    </div>
    <div class="jm-card">
    ${svg}
    </div>
    <div class="jm-legend"><span><i class="k-route"></i>Places we've filmed</span><span><i class="k-guide"></i>Our destination guides</span><a href="/destinations/">Explore all destinations →</a></div>
  </div>
  <script>
  (function () {
    var sec = document.getElementById('journey'), svg = document.getElementById('jmSvg'); if (!sec || !svg) return;
    var fit = function () { svg.setAttribute('viewBox', window.innerWidth < 640 ? svg.getAttribute('data-focus') : svg.getAttribute('data-full')); };
    fit(); window.addEventListener('resize', fit);
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var go = function () { sec.classList.add('go'); if (!reduce) { var a = document.getElementById('jmAnim'); if (a && a.beginElement) try { a.beginElement(); } catch (e) {} } };
    if (reduce || !('IntersectionObserver' in window)) return go();
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); setTimeout(go, 150); } }, { threshold: 0.35 });
    io.observe(sec);
  })();
  </script>
</section>
<!-- journey:end -->`;

const INDEX = path.join(SITE_DIR, 'travel.html');  // moved from the homepage to the Travel hub (issue #59)
let html = fs.readFileSync(INDEX, 'utf8');
if (/<!-- journey:start -->[\s\S]*?<!-- journey:end -->/.test(html)) html = html.replace(/<!-- journey:start -->[\s\S]*?<!-- journey:end -->/, section);
else {
  const anchor = '<!-- ===== Where to go this month ===== -->';
  if (!html.includes(anchor)) throw new Error('journey map: add <!-- journey:start --><!-- journey:end --> to travel.html (build-hubs.cjs)');
  html = html.replace(anchor, section + '\n\n' + anchor);
}
fs.writeFileSync(INDEX, html);
console.log(`Travel hub journey map: ${STOPS.length} stops, ${guides.length} guide dots`);
