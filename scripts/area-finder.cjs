// Which area of Singapore suits me? (issue #99). travel() and suggest() also run in the page
// (build-area-finder.cjs), so keep them self-contained.
// Train minutes: 1.42 per stop + 0.59 per km, fitted to every hop in SBS Transit's official first and last train
// tables for the North East and Downtown lines. The older North-South and East-West lines are slower: 17% more, so that
// Woodlands, Pasir Ris and Boon Lay to Raffles Place match published journey times (43–47, 34–36 and 35–36 minutes).
// A change of line costs 5 minutes.
const { LINES } = require('./mrt-network.cjs');
const D = require('../data/areas.json');

const km = (a, b) => Math.hypot((a[0] - b[0]) * 110.57, (a[1] - b[1]) * 111.29);
const NAMES = Object.keys(D.stations), IX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const hops = [];
{
  let line = 0;
  const add = (names, slow) => { for (let i = 1; i < names.length; i++) hops.push([IX[names[i - 1]], IX[names[i]], line, +((1.42 + 0.59 * km(D.stations[names[i - 1]], D.stations[names[i]])) * (slow ? 1.17 : 1)).toFixed(1)]); line++; };
  for (const l of LINES) {
    const names = l.stations.map((s) => s[1]);
    if (l.id === 'CC') names.push('Promenade'); // the loop closes at Bayfront–Promenade
    const slow = l.id === 'NS' || l.id === 'EW';
    add(names, slow);
    if (l.branch) add(l.branch.stations.map((s) => s[1]), slow); // the airport branch: change at Tanah Merah
  }
}
const near = (list, s) => { const [n, d] = list.map((t) => [t[0], km(t.slice(1), D.stations[s])]).sort((a, b) => a[1] - b[1])[0]; return [n, +d.toFixed(1)]; };
// What the page needs: names, hops, and each area's rents, stations, nearest temple and school
const DATA = {
  names: NAMES, hops,
  areas: D.areas.map((a) => ({ id: a.id, name: a.name, rents: a.rents, good: a.good, think: a.think, st: a.stations.map((s) => [IX[s], near(D.temples, s), near(D.schools, s)]) })),
};

// Minutes and changes from one station to every other: { index: [minutes, changes] }
function travel(N, from) {
  var dist = {}, best = {}, todo = {}, near = {};
  N.hops.forEach(function (h) { [[h[0], h[1]], [h[1], h[0]]].forEach(function (p) { var k = p[0] + '|' + h[2]; (near[k] = near[k] || []).push([p[1] + '|' + h[2], h[3], 0]); }); });
  var keys = Object.keys(near), at = {};
  keys.forEach(function (k) { var s = k.split('|')[0]; (at[s] = at[s] || []).push(k); });
  keys.forEach(function (k) { at[k.split('|')[0]].forEach(function (j) { if (j !== k) near[k].push([j, 5, 1]); }); });
  (at[from] || []).forEach(function (k) { todo[k] = dist[k] = [0, 0]; });
  for (;;) {
    var u = null; for (var k in todo) if (u === null || todo[k][0] < todo[u][0]) u = k;
    if (u === null) break;
    var d = todo[u], s = u.split('|')[0]; delete todo[u];
    if (!best[s] || d[0] < best[s][0]) best[s] = d;
    near[u].forEach(function (e) { var t = d[0] + e[1]; if (!dist[e[0]] || t < dist[e[0]][0] - 1e-9) todo[e[0]] = dist[e[0]] = [t, d[1] + e[2]]; });
  }
  return best;
}

// o: { size: '3'|'4'|'5'|'share', budget, offices: [station names], max: minutes, care: ['food','temple','school','jb','direct'] }
// Returns every area with a rent for that size, best first. fits: within the rent and the ride you asked for.
function suggest(o, N) {
  var ix = function (n) { return N.names.indexOf(n); }, near = function (x, far) { return Math.max(0, 1 - x / far); }, has = function (c) { return o.care.indexOf(c) >= 0; };
  var offices = o.offices.map(ix).filter(function (i) { return i >= 0; }).map(function (i) { return travel(N, i); });
  var li = travel(N, ix('Little India')), fp = travel(N, ix('Farrer Park')), wd = travel(N, ix('Woodlands'));
  return N.areas.map(function (a) {
    var rent = o.size === 'share' ? a.rents['4'] && Math.round(a.rents['4'] / 30) * 10 : a.rents[o.size], top = null;
    if (!rent) return null;
    a.st.forEach(function (s) {
      var rides = offices.map(function (t) { return t[s[0]]; }), over = rent / o.budget - 1;
      var worst = rides.reduce(function (m, r) { return Math.max(m, r[0]); }, 0), sum = rides.reduce(function (m, r) { return m + r[0]; }, 0);
      var food = Math.min(li[s[0]][0], fp[s[0]][0]), jb = wd[s[0]][0], direct = rides.every(function (r) { return !r[1]; });
      var p = over <= 0 ? 20 + 15 * Math.min(1, -over / 0.3) : 20 - 150 * over;
      if (rides.length) p += 45 * (1 - sum / rides.length / 70) - 1.5 * Math.max(0, worst - o.max);
      if (has('food')) p += 15 * near(food, 40); if (has('temple')) p += 15 * near(s[1][1], 3); if (has('school')) p += 15 * near(s[2][1], 5);
      if (has('jb')) p += 15 * near(jb, 45); if (has('direct') && rides.length && direct) p += 15;
      if (!top || p > top.score) top = { id: a.id, name: a.name, good: a.good, think: a.think, rent: rent, station: N.names[s[0]], rides: rides, worst: worst, food: food, jb: jb, temple: s[1], school: s[2], score: p, fits: over <= 0 && worst <= o.max, rentOk: over <= 0, rideOk: worst <= o.max };
    });
    return top;
  }).filter(Boolean).sort(function (a, b) { return b.fits - a.fits || b.score - a.score; });
}
module.exports = { DATA, travel, suggest };
if (require.main === module) {
  const t = (a, b) => travel(DATA, IX[a])[IX[b]].map((x) => Math.round(x)).join(' min, changes ');
  for (const [a, b] of [['Punggol', 'HarbourFront'], ['Bukit Panjang', 'Expo'], ['Tanah Merah', 'Changi Airport'], ['Woodlands', 'Raffles Place'], ['Woodlands', 'Orchard'], ['Pasir Ris', 'Raffles Place'], ['Boon Lay', 'Raffles Place'], ['Tampines', 'one-north'], ['Jurong East', 'Raffles Place'], ['Bishan', 'HarbourFront'], ['Woodlands North', 'Bayshore']]) console.log(a, '→', b, t(a, b));
}
