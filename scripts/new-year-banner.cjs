// New Year banner at the top of the homepage (issue #58): a boarding pass to the new year over a Marina Bay
// night sky. Tap it for fireworks; each tap also shows the greeting in another language.
// Built only from FROM to TO (Singapore dates). The browser checks the date too, so it goes away on time
// even if the site hasn't been rebuilt. For next year, change YEAR, FROM and TO.
const YEAR = 2027, FROM = '2027-01-01', TO = '2027-01-10';
const showing = (iso) => FROM <= iso && iso <= TO;

const GREETINGS = [['en', 'Happy New Year!', 'English'], ['hi', 'नया साल मुबारक!', 'Hindi'], ['mr', 'नवीन वर्षाच्या शुभेच्छा!', 'Marathi'],
  ['ta', 'புத்தாண்டு வாழ்த்துகள்!', 'Tamil'], ['ms', 'Selamat Tahun Baharu!', 'Malay'], ['zh', '新年快乐！', 'Chinese']];

// Our own simple drawing of the bay: three towers with a boat deck, the big wheel, Supertrees and the city
const tree = (x, h, s) => `<path d="M${x - 3 * s} 150L${x - 1.5 * s} ${150 - h}h${3 * s}L${x + 3 * s} 150z"/><path d="M${x - 17 * s} ${146 - h}Q${x} ${160 - h} ${x + 17 * s} ${146 - h}L${x + 2 * s} ${164 - h}h${-4 * s}z"/>`;
const row = [[0, 46, 34], [36, 70, 26], [64, 54, 30], [96, 88, 24], [122, 62, 34], [158, 98, 22], [182, 74, 30], [214, 50, 40], [256, 82, 26], [284, 58, 36], [322, 40, 44]];
const city = [...row.slice(0, -1).map(([x, h, w]) => [x - 320, h, w]), ...row];
const windows = city.flatMap(([x, h, w], i) => Array.from({ length: Math.floor(h / 14) }, (_, k) => `<rect x="${x + 5 + ((i * 7 + k * 11) % (w - 12))}" y="${150 - h + 7 + k * 12}" width="3" height="4"/>`)).join('');
const spokes = Array.from({ length: 12 }, (_, i) => { const a = Math.PI * i / 6; return `M460 96L${(460 + 42 * Math.cos(a)).toFixed(1)} ${(96 + 42 * Math.sin(a)).toFixed(1)}`; }).join('');
const skyline = `<svg class="ny-sky" viewBox="-320 0 1220 150" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><g fill="#0b0d2a">${city.map(([x, h, w]) => `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}"/>`).join('')}
<path d="M560 150L566 62h22l6 88zM610 150L616 62h22l6 88zM660 150L666 62h22l6 88z"/><path d="M546 50h152q14 0 20-7-4 19-22 19H562q-14 0-16-12z"/>${tree(768, 62, 1)}${tree(806, 84, 1.25)}${tree(846, 54, .9)}<path d="M448 150l12-54 12 54z"/><rect x="-320" y="146" width="1220" height="4"/></g>
<g fill="none" stroke="#0b0d2a"><circle cx="460" cy="96" r="42" stroke-width="4"/><path d="${spokes}" stroke-width="1.2"/></g>
<g fill="#ffd98a" opacity=".75">${windows}<path d="M550 52h146v1.6H550z"/></g></svg>`;

const bars = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 2, 2, 1, 4, 1, 3, 1, 1, 2];
let bx = 0;
const barcode = `<svg class="ny-bar" viewBox="0 0 76 22" preserveAspectRatio="none" aria-hidden="true">${bars.map((w, i) => { const r = i % 2 ? '' : `<rect x="${bx}" width="${w}" height="22"/>`; bx += w + (i % 2 ? 0 : 1); return r; }).join('')}</svg>`;

const css = `<style>
.ny { position: relative; overflow: hidden; isolation: isolate; color: #fff; background: radial-gradient(90% 120% at 78% 100%, #7a3b78 0, transparent 60%), linear-gradient(#0d1038, #2a1c5a 62%, #5a2f6e); cursor: pointer; }
.ny::before { content: ''; position: absolute; inset: 0; z-index: -3; background-image: radial-gradient(1.4px 1.4px at 22px 34px, #fff, transparent), radial-gradient(1px 1px at 96px 70px, #ffe9b8, transparent), radial-gradient(1.2px 1.2px at 150px 18px, #fff, transparent), radial-gradient(1px 1px at 58px 110px, #cfd6ff, transparent); background-size: 180px 130px; opacity: .7; }
.ny-sky { position: absolute; right: 0; bottom: 0; width: 100%; height: 62%; z-index: -1; }
.ny canvas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -2; pointer-events: none; }
.ny .wrap { padding-top: 30px; padding-bottom: 30px; }
.ny-pass { display: grid; grid-template-columns: minmax(0, 1fr) 196px; max-width: 800px; color: #17173a; cursor: default; filter: drop-shadow(0 16px 30px rgba(5,5,30,.45)); }
.ny-main, .ny-stub { background: #fffaf0; border-radius: 18px; }
.ny-main { padding: 16px 24px 18px; }
.ny-stub { padding: 16px 20px; border-left: 2px dashed #cdbfa4; display: flex; flex-direction: column; justify-content: center; gap: 10px; text-align: center; }
.ny-top { display: flex; justify-content: space-between; gap: 12px; font-size: .7rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #8a3d0c; }
.ny-row { display: flex; align-items: center; justify-content: space-between; gap: 2px 18px; margin: 10px 0 12px; }
.ny-msg { margin: 0; min-width: 0; max-width: 100%; font-family: var(--serif); font-weight: 900; font-size: 1.6rem; line-height: 1.5; height: 2.4rem; display: flex; align-items: center; white-space: nowrap; }
.ny-route { flex: none; display: flex; align-items: center; gap: 8px; font-family: var(--serif); font-weight: 900; font-size: 1.15rem; color: #6b6780; }
.ny-route svg { width: 20px; height: 20px; fill: #a8470a; }
.ny-flap { display: inline-flex; gap: 3px; }
.ny-flap i { position: relative; font-style: normal; font-size: 1.5rem; line-height: 1; padding: 7px 6px; border-radius: 6px; color: #ffe2a3; background: linear-gradient(#25265a 49%, #0e0f33 49% 51%, #1d1e4c 51%); }
.ny-flap u { position: absolute; inset: 0; display: grid; place-items: center; text-decoration: none; border-radius: 6px; background: inherit; transform-origin: 50% 100%; animation: nyFlip .7s ease-in 1s both; }
@keyframes nyFlip { to { transform: perspective(200px) rotateX(-90deg); opacity: 0; } }
.ny-info { display: flex; flex-wrap: wrap; gap: 6px 26px; margin: 0; }
.ny-info div { min-width: 0; } .ny-info dt { font-size: .66rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #6b6780; } .ny-info dd { margin: 0; font-size: .92rem; font-weight: 700; }
.ny-go { font: inherit; font-size: .9rem; font-weight: 800; color: #fff; background: #3b2a8c; border: 0; border-radius: 999px; padding: 12px 14px; min-height: 44px; cursor: pointer; transition: transform .15s; }
.ny-go:hover { transform: translateY(-2px); background: #2c1e70; } .ny-go:active { transform: scale(.97); } .ny-go:focus-visible, .ny-stub a:focus-visible { outline: 3px solid #e08a1e; outline-offset: 2px; }
.ny-stub a { font-size: .84rem; font-weight: 700; color: #8a3d0c; text-decoration: underline; text-underline-offset: 3px; }
.ny-bar { width: 100%; height: 22px; fill: #17173a; }
@media (max-width: 999px) { .ny canvas { z-index: 2; } }
@media (max-width: 900px) { .ny-msg { font-size: 1.4rem; } }
@media (max-width: 760px) {
  .ny-msg { font-size: clamp(1.3rem, 6.4vw, 1.6rem); } .ny-bag { display: none; }
  .ny .wrap { padding-top: 18px; padding-bottom: 54px; } .ny-sky { height: 84px; }
  .ny-pass { grid-template-columns: minmax(0, 1fr); } .ny-main { padding: 14px 16px; } .ny-row { flex-direction: column; align-items: flex-start; margin: 8px 0 10px; }
  .ny-info { gap: 6px 18px; } .ny-info dd { font-size: .84rem; }
  .ny-stub { border-left: 0; border-top: 2px dashed #cdbfa4; flex-direction: row; align-items: center; justify-content: space-between; padding: 10px 14px; } .ny-bar { display: none; } .ny-go { padding: 10px 16px; }
}
@media (prefers-reduced-motion: reduce) { .ny-flap u { display: none; } .ny-go { transition: none; } }
</style>`;

// Runs in the browser. Fireworks play for a few seconds once, then only when tapped.
function client(FROM, TO, G) {
  var box = document.querySelector('.ny'), d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  if (d < FROM || d > TO) { box.remove(); document.addEventListener('DOMContentLoaded', function () { var x = document.querySelector('[data-fest="newyear"] .fest-deco'); if (x) x.remove(); }); return; }
  var cv = box.querySelector('canvas'), cx = cv.getContext('2d'), msg = box.querySelector('.ny-msg'), P = [], R = [], on = false, W, H, n = 0, last;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, C = ['#ffd166', '#ff6b6b', '#c77dff', '#4cc9f0', '#ffffff', '#7ae582'];
  function size() { var r = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); } cx.setTransform(r, 0, 0, r, 0, 0); }
  function burst(x, y) { var c = C[Math.floor(Math.random() * C.length)], k = W < 760 ? 44 : 70, s = W < 760 ? 1.7 : 2.6; for (var i = 0; i < k; i++) { var a = 6.283 * i / k, v = s * (i % 2 ? 1 : .6) * (.9 + Math.random() * .2); P.push({ x: x, y: y, u: Math.cos(a) * v, v: Math.sin(a) * v, l: 1, c: i % 5 ? c : '#fff' }); } }
  function rocket(x, y) { R.push({ x: x, y: H, t: y }); if (!on) { on = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now) {
    var f = last ? Math.min((now - last) / 16.7, 3) : 1; last = now;
    cx.clearRect(0, 0, W, H);
    R = R.filter(function (r) { r.y -= 6 * f; cx.fillStyle = '#ffe9b8'; cx.fillRect(r.x - 1, r.y, 2, 12); if (r.y <= r.t) { burst(r.x, r.t); return false; } return true; });
    P = P.filter(function (p) { p.x += p.u * f; p.y += p.v * f; p.u *= Math.pow(.975, f); p.v = p.v * Math.pow(.975, f) + .022 * f; p.l -= .013 * f; if (p.l <= 0) return false; cx.globalAlpha = p.l; cx.strokeStyle = p.c; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.u * 4, p.y - p.v * 4); cx.stroke(); return true; });
    cx.globalAlpha = 1;
    if (R.length || P.length) requestAnimationFrame(tick); else { on = false; cx.clearRect(0, 0, W, H); }
  }
  function show(k, x, y) { if (still) return; size(); for (var i = 0; i < k; i++) (function (i) { setTimeout(function () { var m = W < 1000; rocket(i || x == null ? W * (m ? .08 + Math.random() * .84 : .66 + Math.random() * .3) : x, i || y == null ? H * (m ? .12 + Math.random() * .5 : .14 + Math.random() * .34) : y); }, i * 330); })(i); }
  // Fonts for other scripts vary by phone, so shrink a greeting that doesn't fit
  function fit() { msg.style.fontSize = ''; var z = parseFloat(getComputedStyle(msg).fontSize); while (z > 12 && msg.scrollWidth > msg.clientWidth) msg.style.fontSize = (z -= 1) + 'px'; }
  box.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    var btn = e.target.closest('.ny-go'); if (!btn && e.target.closest('.ny-pass')) return;
    n = (n + 1) % G.length; msg.textContent = G[n][1]; msg.lang = G[n][0]; fit(); box.querySelector('.ny-lang').textContent = G[n][2];
    var r = box.getBoundingClientRect(); if (btn) show(4); else show(3, e.clientX - r.left, e.clientY - r.top);
    if (window.gtag) window.gtag('event', 'new_year_fireworks', { greeting: G[n][2] });
  });
  if (!still) addEventListener('load', function () { setTimeout(function () { show(6); }, 900); });
}

const plane = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z" transform="rotate(90 12 12)"/></svg>';
const banner = (iso) => !showing(iso) ? '' : `${css}
<aside class="ny" aria-label="Happy New Year ${YEAR}" data-sec="new-year" data-to="${TO}">
  <canvas aria-hidden="true"></canvas>${skyline}
  <div class="wrap"><div class="ny-pass">
    <div class="ny-main">
      <div class="ny-top"><span>Boarding pass</span><span>Flight LL ${YEAR}</span></div>
      <div class="ny-row"><p class="ny-msg" lang="en" aria-live="polite">${GREETINGS[0][1]}</p>
        <div class="ny-route" role="img" aria-label="From ${YEAR - 1} to ${YEAR}"><span>${YEAR - 1}</span>${plane}<span class="ny-flap">${[...String(YEAR)].map((c, i) => `<i>${c}${i === 3 ? `<u>${String(YEAR - 1)[3]}</u>` : ''}</i>`).join('')}</span></div></div>
      <dl class="ny-info"><div><dt>Passenger</dt><dd>You</dd></div><div><dt>Seat</dt><dd>Window, of course</dd></div><div class="ny-bag"><dt>Baggage</dt><dd>Good memories only</dd></div><div><dt>Greeting</dt><dd class="ny-lang">English</dd></div></dl>
    </div>
    <div class="ny-stub">${barcode}<button class="ny-go" type="button">Launch fireworks</button><a href="/singapore-leave-planner.html">Plan your ${YEAR} trips</a></div>
  </div></div>
</aside>
<script>(${client.toString()})(${JSON.stringify(FROM)},${JSON.stringify(TO)},${JSON.stringify(GREETINGS)});</script>`;

module.exports = { banner, showing, FROM, TO, GREETINGS };
