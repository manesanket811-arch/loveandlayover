// Draws our own Singapore MRT map (issue #92): site/images/mrt/singapore-mrt-map.svg from scripts/mrt-network.cjs.
// LTA's official map can't be republished without written permission, so this one is an original drawing.
// Usage: node scripts/build-mrt-map.cjs   (add --png to also make the PNG, needs Playwright)
const fs = require('fs');
const path = require('path');
const { LINES } = require('./mrt-network.cjs');

const U = 26, X0 = -80, Y0 = -61, W = 184 * U, H = 101 * U, FONT = 28;
const px = (x) => +((x - X0) * U).toFixed(1), py = (y) => +((y - Y0) * U).toFixed(1);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const d = (pts) => pts.map(([x, y], i) => (i ? 'L' : 'M') + px(x) + ' ' + py(y)).join('');

// every station once, with the lines that meet there
const st = new Map();
for (const l of LINES) for (const [code, name, x, y, side, isNew] of [...l.stations, ...(l.branch ? l.branch.stations : [])]) {
  const s = st.get(name) || { name, x, y, lines: [], codes: [] };
  if (s.x !== x || s.y !== y) throw new Error(`${name}: two positions`);
  if (side) s.side = side;
  if (isNew) s.isNew = true;
  if (!s.lines.includes(l)) s.lines.push(l);
  s.codes.push(code);
  st.set(name, s);
}
const width = (t) => [...t].reduce((n, c) => n + (/[ilj.'t]/.test(c) ? 0.32 : /[mwMW]/.test(c) ? 0.9 : /[A-Z]/.test(c) ? 0.7 : c === ' ' ? 0.28 : 0.57), 0) * FONT;
function label(s) {
  const X = px(s.x), Y = py(s.y), big = s.lines.length > 1, g = big ? 25 : 18, w = width(s.name), h = FONT * 0.74;
  const v = s.side.includes('t') ? -1 : s.side.includes('b') ? 1 : 0, hz = s.side.includes('l') ? -1 : s.side.includes('r') ? 1 : 0;
  const anchor = hz < 0 ? 'end' : hz > 0 ? 'start' : 'middle', k = v && hz ? 0.62 : 1;
  const x = X + hz * g * k, base = v < 0 ? Y - g * (hz ? 0.7 : 1) : v > 0 ? Y + g * (hz ? 0.7 : 1) + h : Y + h / 2;
  const left = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2;
  return { x, y: +base.toFixed(1), anchor, box: [left, base - h, left + w, base + FONT * 0.2] };
}
const all = [...st.values()].map((s) => ({ ...s, label: label(s) }));

// labels must not run into each other or cover a station
const clashes = [];
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
all.forEach((a, i) => all.forEach((b, j) => {
  if (i < j && hit(a.label.box, b.label.box)) clashes.push(`labels ${a.name} / ${b.name}`);
  const r = b.lines.length > 1 ? 18 : 11;
  if (i !== j && hit(a.label.box, [px(b.x) - r, py(b.y) - r, px(b.x) + r, py(b.y) + r])) clashes.push(`label ${a.name} covers station ${b.name}`);
}));

const lines = LINES.map((l) => `<g fill="none" stroke="${l.color}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"><path d="${d(l.path)}"/>${l.branch ? `<path d="${d(l.branch.path)}"/>` : ''}</g>`).join('\n');
const dots = all.map((s) => s.lines.length > 1
  ? `<circle cx="${px(s.x)}" cy="${py(s.y)}" r="17" fill="#fff" stroke="#0b1526" stroke-width="6"/>`
  : `<circle cx="${px(s.x)}" cy="${py(s.y)}" r="9.5" fill="#fff" stroke="${s.lines[0].color}" stroke-width="5"/>`).join('\n');
const text = all.map((s) => `<text x="${s.label.x.toFixed(1)}" y="${s.label.y}" text-anchor="${s.label.anchor}"${s.lines.length > 1 ? ' font-weight="800"' : ''}${s.isNew ? ' fill="#0a7a4b"' : ''}>${esc(s.name)}</text>`).join('\n');
const lrt = [[[[-55, -16], [-53, -20], [-50, -24]], 'Bukit Panjang LRT', -49.6, -26.7, 'middle'], [[[29, -41], [25.5, -44], [22, -42]], 'Sengkang LRT', 21, -43, 'end'], [[[33, -45], [37, -48], [41, -46]], 'Punggol LRT', 42, -45.5, 'start']]
  .map(([p, t, x, y, a]) => `<path d="${d(p)}" fill="none" stroke="#7b8794" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 15"/><text x="${px(x)}" y="${py(y)}" text-anchor="${a}" fill="#5d6573" font-size="25">${t}</text>`).join('\n');
const legend = LINES.map((l, i) => { const x = 27 + (i % 2) * 34, y = 24.5 + Math.floor(i / 2) * 3.1; return `<path d="M${px(x)} ${py(y)}h70" stroke="${l.color}" stroke-width="14" stroke-linecap="round"/><text x="${px(x) + 92}" y="${py(y) + 10}" font-size="29">${l.name}</text>`; }).join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Map of Singapore's six MRT lines and their stations, December 2026" font-family="Inter, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-size="${FONT}" font-weight="600" fill="#0b1526">
<title>Singapore MRT map, December 2026</title>
<rect width="${W}" height="${H}" fill="#fffcf7"/>
<text x="${px(50)}" y="${py(-54)}" font-size="76" font-weight="800" font-family="Georgia, serif">Singapore MRT map</text>
<text x="${px(50)}" y="${py(-51.2)}" font-size="33" fill="#46505f">All stations open from 26 December 2026</text>
<text x="${px(-33.3)}" y="${py(-54.6)}" font-size="25" fill="#5d6573">RTS Link to Johor Bahru will start here</text>
${lrt}
<g>
${lines}
</g>
${dots}
<g stroke="#fffcf7" stroke-width="8" stroke-linejoin="round" paint-order="stroke">
${text}
</g>
${legend}
<circle cx="${px(27) + 35}" cy="${py(34)}" r="17" fill="#fff" stroke="#0b1526" stroke-width="6"/><text x="${px(27) + 92}" y="${py(34) + 10}" font-size="29">Change lines here</text>
<text x="${px(61) + 92}" y="${py(34) + 10}" font-size="29" fill="#0a7a4b" font-weight="800">Green name</text><text x="${px(61) + 278}" y="${py(34) + 10}" font-size="29">= opened in 2026</text>
<text x="${px(-60)}" y="${py(37)}" font-size="25" fill="#5d6573">Drawn by loveandlayover.in, not to scale. Not an official LTA map.</text>
</svg>
`;
// How trains really run, for the route planner (site/mrt-network.json). A line whose trains don't all go
// the whole way is split into services, so the planner knows where people have to change:
// - Expo and Changi Airport have their own train from Tanah Merah.
// - Circle Line trains from Dhoby Ghaut go round to Prince Edward Road and skip Marina Bay and Bayfront;
//   the full-loop trains don't go to Dhoby Ghaut. Change between them at Promenade.
function services() {
  const out = [];
  for (const l of LINES) {
    const names = l.stations.map((s) => s[1]), add = (stops) => out.push({ id: l.id, name: l.name, color: l.color, stops });
    if (l.id === 'CC') {
      const loop = names.slice(names.indexOf('Promenade'));
      add([...loop, 'Promenade']);
      add(names.slice(0, names.indexOf('Prince Edward Road') + 1));
    } else add(names);
    if (l.branch) add(l.branch.stations.map((s) => s[1]));
  }
  return out;
}
function network() {
  const sv = services();
  return { lines: sv.map(({ id, name, color }) => ({ id, name, color })), edges: sv.flatMap((x, n) => x.stops.slice(1).map((s, i) => [x.stops[i], s, n])) };
}
const out = path.join(__dirname, '..', 'site', 'images', 'mrt', 'singapore-mrt-map.svg');
if (require.main === module) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, svg);
  if (process.argv.includes('--png')) (async () => {
    const b = await require('playwright').chromium.launch();
    const p = await b.newPage({ viewport: { width: 2400, height: Math.round(2400 * H / W) } });
    await p.setContent(`<body style="margin:0"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="width:100%;display:block">`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: out.replace('.svg', '.png') });
    await b.close();
  })();
  fs.writeFileSync(path.join(__dirname, '..', 'site', 'mrt-network.json'), JSON.stringify(network()));
  console.log(`MRT map: ${all.length} stations${clashes.length ? `, ${clashes.length} label clashes:\n  ` + clashes.join('\n  ') : ', no label clashes'}`);
}
module.exports = { svg, clashes, stations: all, network };
