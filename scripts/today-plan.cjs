// "What can I do in Singapore today?" (issue #117). slot() and plan() also run in the page
// (build-today.cjs), so keep them self-contained. Places, hours and prices: data/today-places.json.
const T = require('../data/today-places.json');
const { DATA: NET, travel } = require('./area-finder.cjs');

// Where people stay: [station, label, area as in today-places.json]
const FROM = [['Bugis', 'Bugis or Bras Basah', 'bugis'], ['Little India', 'Little India or Farrer Park', 'littleindia'], ['Chinatown', 'Chinatown', 'chinatown'], ['Clarke Quay', 'Clarke Quay', 'river'], ['Orchard', 'Orchard Road', 'orchard'], ['Bayfront', 'Marina Bay', 'marina'], ['City Hall', 'City Hall', 'civic'], ['Lavender', 'Lavender', ''], ['HarbourFront', 'Sentosa or HarbourFront', 'sentosa'], ['Paya Lebar', 'Paya Lebar or Geylang', ''], ['Changi Airport', 'Changi Airport', 'jewel'], ['Jurong East', 'Jurong', ''], ['Woodlands', 'Woodlands', '']];
const stations = [...new Set([...FROM.map((f) => f[0]), ...T.places.map((p) => p.st)])];
for (const s of stations) if (!NET.names.includes(s)) throw new Error('today-places: no station ' + s);
// Train minutes between every two stations we use: { from: { to: minutes } }
const mins = Object.fromEntries(stations.map((a) => { const t = travel(NET, NET.names.indexOf(a)); return [a, Object.fromEntries(stations.map((b) => [b, Math.round(t[NET.names.indexOf(b)][0])]))]; }));
const DATA = { places: T.places, mins, from: FROM };

// when: now, morning, afternoon or evening; now: minutes after midnight → [start, days from today]
function slot(when, now) {
  if (when === 'now') return now < 525 ? [540, 0] : now > 1230 ? [540, 1] : [Math.ceil((now + 10) / 15) * 15, 0];
  var s = { morning: 540, afternoon: 780, evening: 1020 }[when];
  return [s, now > s + 30 ? 1 : 0];
}

// o: { start, hours, day (0 Sunday), date (YYYY-MM-DD), rain (0 dry, 1 showers possible, 2 raining), who (0 couple, 1 small kids, 2 teens, 3 parents),
//      budget (S$ an adult for tickets), from (index in N.from), like: [...], skip: [ids] }
// Returns { stops: [{ id, go, walk, start, end, wait, a, c, note, plan b }], a, c, end } or null when nothing fits.
function plan(o, N) {
  var end = Math.min(o.start + o.hours * 60, o.who === 1 ? 1320 : 1410), F = N.from[o.from], P = {}, slack = 20;
  var list = N.places.filter(function (p) {
    P[p.id] = p;
    return o.skip.indexOf(p.id) < 0 && (p.closed || []).indexOf(o.day) < 0 && p.who[o.who] > 0 && p.a <= o.budget && !(o.rain === 2 && p.w === 0);
  });
  var leg = function (a, b) { if (a.area && a.area === b.area) return 10; var m = N.mins[a.st][b.st]; return m ? m + 6 + a.x + b.x : 10; };
  var season = function (p) { return p.season && o.date <= p.season.to ? p.season : null; };
  // When a visit can begin if you arrive at t: the start, or null
  var begin = function (p, t, len) {
    if (p.shows) { var s = p.shows.concat(p.late && o.day > 4 ? [p.late] : []).filter(function (x) { return x >= t; })[0]; return s === undefined ? null : s; }
    var open = (season(p) || {}).open || p.open;
    t = Math.ceil(t / 5) * 5; // tidy times
    for (var i = 0; i < open.length; i++) if (Math.max(t, open[i][0]) + len <= open[i][1]) return Math.max(t, open[i][0]);
    return null;
  };
  var price = function (p, s, child) { var late = p.a2 && s >= p.a2[0]; return child ? (late ? p.a2[2] : p.a === 0 ? 0 : p.c) : late ? p.a2[1] : p.a; };
  var lunch = o.start <= 720 && end >= 810, dinner = o.start <= 1110 && end >= 1200;
  var beam = [{ t: o.start, at: { st: F[0], area: F[2], x: 5 }, score: 0, spent: 0, l: 0, d: 0, stops: [], kinds: {} }], best = null;

  var step = function (s, p) {
    if (s.stops.some(function (x) { return x.id === p.id; })) return null;
    var go = leg(s.at, p), t = s.t + go, len = p.mins + (p.meal && o.who === 1 ? 10 : 0), b = begin(p, t, len);
    if (b === null) return null;
    var wait = b - t, fin = b + len, a = price(p, b);
    if (wait > (p.shows ? 45 : 20) || fin > end + slack || s.spent + a > o.budget) return null;
    var isL = b >= 675 && b <= 870, isD = b >= 1065 && b <= 1260, v;
    if (p.meal) {
      if (!(isL && !s.l || isD && !s.d)) return null;
      v = 16 + p.who[o.who] * 4 - Math.max(0, b - (isL ? 780 : 1170)) * .4; // don't leave people hungry
    } else {
      v = p.who[o.who] * 10 * Math.pow(len / 60, .75);
      if (p.shows) v += 36;
      p.like.forEach(function (k) { if (o.like.indexOf(k) >= 0) v += 14 * Math.sqrt(len / 60); if (s.kinds[k]) v -= 5 * s.kinds[k]; });
      if (o.like.length && !p.like.some(function (k) { return o.like.indexOf(k) >= 0; })) v -= 8;
      if (p.best) v += b >= p.best[0] && b <= p.best[1] ? 9 : -4;
      if (p.a > 0 && o.budget > 60) v += 6;
      if (p.w === 0 && b >= 645 && b < 930) v -= o.who === 1 || o.who === 3 ? 14 : 8; // midday sun
    }
    if (o.rain) v += [[-12, -3, 4], [0, -6, 8]][o.rain - 1][p.w];
    v -= go * (p.eat ? .3 : o.who === 1 || o.who === 3 ? .65 : .55) + wait * .5; // a long visit is worth the ride
    var kinds = {}; for (var k in s.kinds) kinds[k] = s.kinds[k];
    p.like.forEach(function (k) { kinds[k] = (kinds[k] || 0) + 1; });
    return { t: fin, at: p, score: s.score + v, spent: s.spent + a, kinds: kinds, l: s.l || p.meal && isL || p.eat && b <= 780 && fin >= 720, d: s.d || p.meal && isD || p.eat && fin >= 1140,
      stops: s.stops.concat([{ id: p.id, go: go, walk: go === 10, wait: wait, start: b, end: fin, a: a, c: price(p, b, true) }]) };
  };
  for (var depth = 0; depth < 9 && beam.length; depth++) {
    var next = [];
    beam.forEach(function (s) { list.forEach(function (p) { var n = step(s, p); if (n) next.push(n); }); });
    next.forEach(function (s) {
      if (s.stops.every(function (x) { return P[x.id].meal; })) return;
      var v = s.score - .3 * Math.max(0, end - s.t) - (lunch && !s.l ? 70 : 0) - (dinner && !s.d ? 60 : 0);
      if (!best || v > best.v) best = { v: v, s: s };
    });
    beam = next.sort(function (a, b) { return (b.score - .4 * b.t) - (a.score - .4 * a.t); }).slice(0, 120);
  }
  if (!best) return null;
  var used = best.s.stops.map(function (x) { return x.id; }), kid = 0;
  best.s.stops.forEach(function (x) {
    var p = P[x.id], sn = season(p), near = null;
    if (sn) x.note = sn.note;
    if (kid !== null) kid = x.c === undefined ? null : kid + x.c;
    // If it rains: the nearest indoor place that's open then
    if (p.w === 0 && o.rain < 2) list.forEach(function (q) {
      if (q.w !== 2 || q.meal || used.indexOf(q.id) >= 0) return;
      var g = leg(p, q), len = Math.min(q.mins, 60); if (g > 35 || begin(q, x.start, len) === null || begin(q, x.start, len) > x.start + 15 || best.s.spent - x.a + price(q, x.start) > o.budget) return;
      if (!near || g < near[1]) near = [q.id, g];
    });
    if (near) x.b = near[0];
  });
  return { stops: best.s.stops, a: best.s.spent, c: kid, end: best.s.t };
}
module.exports = { T, DATA, FROM, slot, plan };
