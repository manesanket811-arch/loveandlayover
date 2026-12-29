// Festival decorations for the homepage hero (issue #58). Pure markup + CSS (hub.css), no images:
// decorative only (aria-hidden), absolutely positioned so they never move the page.
// pick(festivals, isoDate) returns the festival showing on that Singapore date, or null.

const SWAGS = 3;
// Garland: bulbs along three hanging swags across the top of the hero
function garland(kind, palette, n = 27) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n;
    const t = (x * SWAGS) % 1;
    const y = 8 + 22 * Math.sin(Math.PI * t);
    pts.push(`<i class="fd-${kind}" style="left:${(x * 100).toFixed(2)}%;top:${y.toFixed(1)}px;--c:${palette[i % palette.length]};--d:${((i * 0.37) % 2.2).toFixed(2)}s"></i>`);
  }
  const w = 1000, sw = w / SWAGS;
  const wire = Array.from({ length: SWAGS }, (_, k) => `M${k * sw} 8 Q${k * sw + sw / 2} 52 ${(k + 1) * sw} 8`).join(' ');
  return `<svg class="fd-wire" viewBox="0 0 ${w} 40" preserveAspectRatio="none"><path d="${wire}" vector-effect="non-scaling-stroke"/></svg>${pts.join('')}`;
}

const lantern = (x, len, s, delay) => `<span class="fd-lantern" style="left:${x}%;--len:${len}px;--s:${s};--d:${delay}s"><svg viewBox="0 0 60 92"><path d="M30 0v8" stroke="#c9a227" stroke-width="2"/><rect x="18" y="8" width="24" height="7" rx="2" fill="#d4a017"/><ellipse cx="30" cy="40" rx="27" ry="25" fill="#d62828"/><path d="M30 15c-9 6-9 44 0 50M30 15c9 6 9 44 0 50M30 15c-19 6-19 44 0 50M30 15c19 6 19 44 0 50" stroke="#a4161a" stroke-width="1.6" fill="none"/><rect x="18" y="63" width="24" height="7" rx="2" fill="#d4a017"/><path d="M30 70v8M26 78h8l-1 14h-6z" stroke="#d4a017" stroke-width="2" fill="#d4a017"/></svg></span>`;

const diya = (x, delay) => `<span class="fd-diya" style="left:${x}%;--d:${delay}s"><svg viewBox="0 0 64 48"><path class="fd-flame" d="M32 2c5 7 8 12 8 17a8 8 0 0 1-16 0c0-5 3-10 8-17z" fill="#ffb703"/><path class="fd-flame-in" d="M32 10c2.5 4 4 6.5 4 9a4 4 0 0 1-8 0c0-2.5 1.5-5 4-9z" fill="#fff3b0"/><path d="M4 28h56c-2 12-14 18-28 18S6 40 4 28z" fill="#c2541a"/><path d="M10 31c6 4 38 4 44 0" stroke="#f4a259" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="20" cy="38" r="2" fill="#ffd166"/><circle cx="32" cy="40" r="2" fill="#ffd166"/><circle cx="44" cy="38" r="2" fill="#ffd166"/></svg></span>`;

const crescent = `<span class="fd-moon"><svg viewBox="0 0 80 80"><path d="M52 8a32 32 0 1 0 20 52A26 26 0 1 1 52 8z" fill="#f4d35e"/><path d="m66 20 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#f4d35e"/></svg></span>`;

// A firework burst: two rings of rays
const firework = (right, top, size, colour, delay) => {
  const ray = (n, r1, r2, off) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * (i + off) / n, c = Math.cos(a), k = Math.sin(a); return `M${(40 + r1 * c).toFixed(1)} ${(40 + r1 * k).toFixed(1)}L${(40 + r2 * c).toFixed(1)} ${(40 + r2 * k).toFixed(1)}`; }).join('');
  return `<span class="fd-burst" style="right:${right}%;top:${top}px;width:${size}px;--d:${delay}s"><svg viewBox="0 0 80 80" fill="none" stroke="${colour}" stroke-linecap="round"><path d="${ray(12, 20, 37, 0)}" stroke-width="3"/><path d="${ray(12, 9, 18, .5)}" stroke-width="2.4"/></svg></span>`;
};

const DECO = {
  xmas: () => garland('bulb', ['#ff4d4d', '#ffd166', '#3ddc84', '#4cc9f0', '#ff9f1c']),
  thaipusam: () => garland('flower', ['#ffb703', '#fb8500', '#ffd166']),
  cny: () => garland('bulb', ['#ffd166', '#ff4d4d']) + lantern(34, 26, 1, 0) + lantern(46, 54, .8, .6) + lantern(57, 18, .9, 1.2),
  raya: () => garland('bulb', ['#ffd166', '#3ddc84', '#ffd166', '#2a9d8f']) + crescent,
  national: () => garland('flag', ['#ef3340', '#ffffff']),
  newyear: () => garland('bulb', ['#f4d35e', '#ffffff', '#c77dff', '#4cc9f0']) + firework(3, 50, 74, '#e0a100', 0) + firework(11, 104, 44, '#a855f7', .7),
  deepavali: () => garland('bulb', ['#ffd166', '#ff9f1c', '#ff4d6d', '#c77dff']) + [6, 18, 30, 42, 54].map((x, i) => diya(x, (i * .3).toFixed(1))).join(''),
};

function pick(festivals, iso) {
  return festivals.find((f) => f.from <= iso && iso <= f.to) || null;
}

function decoration(f) { return f && DECO[f.deco] ? `<div class="fest-deco fd-${f.deco}" aria-hidden="true">${DECO[f.deco]()}</div>` : ''; }

module.exports = { pick, decoration, DECO };
