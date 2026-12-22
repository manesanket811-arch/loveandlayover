// Singapore leave planner: the calendar and the planning rules. planLeave and tripIdeas also run in the page
// (build-leave-planner.cjs), so keep them self-contained.
// Next year: update CAL from MOM (public holidays) and MOE (school holidays), then run tests/leave-planner.test.cjs.
const CAL = {
  from: '2027-01-01', to: '2028-01-02', // ends on the Sunday after New Year's Day 2028
  hol: {
    '2027-01-01': "New Year's Day", '2027-02-06': 'Chinese New Year', '2027-02-07': 'Chinese New Year', '2027-02-08': 'Chinese New Year',
    '2027-03-10': 'Hari Raya Puasa', '2027-03-26': 'Good Friday', '2027-05-01': 'Labour Day', '2027-05-17': 'Hari Raya Haji', '2027-05-20': 'Vesak Day',
    '2027-08-09': 'National Day', '2027-10-28': 'Deepavali', '2027-12-25': 'Christmas Day', '2028-01-01': "New Year's Day 2028",
  },
  school: [['2027-01-01', '2027-01-03'], ['2027-03-13', '2027-03-21'], ['2027-05-29', '2027-06-27'], ['2027-09-04', '2027-09-12'], ['2027-11-20', '2028-01-02']],
  schoolExtra: ['2027-02-09', '2027-05-03', '2027-07-05', '2027-08-10', '2027-09-03'],
  // Public holidays on a Saturday: no Monday off, but most five-day-week staff get another day off or pay
  saturday: ['2027-02-06', '2027-05-01', '2027-12-25'],
};

// o: { leave, style: short|mix|long, kids: any|with|avoid, must: 'YYYY-MM-DD' or '', months: [blocked 1–12], skip: [[from, to]], today }
function planLeave(o, C) {
  var DAY = 86400000, t0 = Date.parse(C.from), N = Math.round((Date.parse(C.to) - t0) / DAY) + 1;
  var iso = function (i) { return new Date(t0 + i * DAY).toISOString().slice(0, 10); }, idx = function (s) { return Math.round((Date.parse(s) - t0) / DAY); };
  var off = [], sch = [], mon = [], i, j;
  for (i = 0; i < N; i++) { var w = new Date(t0 + i * DAY).getUTCDay(), s = iso(i); off[i] = w === 0 || w === 6 || !!C.hol[s]; mon[i] = +s.slice(5, 7); sch[i] = C.school.some(function (r) { return s >= r[0] && s <= r[1]; }); }
  var closed = function (k) { return off[k] || sch[k] || C.schoolExtra.indexOf(iso(k)) >= 0; };
  var skip = (o.skip || []).map(function (r) { return [idx(r[0]), idx(r[1])]; });
  var start = Math.max(0, o.today ? idx(o.today) + 1 : 0), must = o.must ? idx(o.must) : -1, GAP = 14;
  var kind = function (len) { return o.style === 'long' ? (len >= 9 && len <= 16 ? 1 : 0) : len >= 4 && len <= 6 ? 1 : o.style === 'mix' && len >= 9 && len <= 10 ? 2 : 0; };
  // Every run of days off that starts and ends next to a working day
  var wins = [], free = [];
  for (i = start; i < N; i++) {
    wins[i] = [];
    if (i > 0 && off[i - 1]) continue;
    for (j = i, w = 0; j < N && j - i < 16; j++) {
      if (!off[j]) { if ((o.months || []).indexOf(mon[j]) >= 0 || (o.kids === 'with' && !closed(j)) || (o.kids === 'avoid' && sch[j])) break; w++; }
      if (w > o.leave) break;
      if (j + 1 < N && off[j + 1]) continue;
      var len = j - i + 1, bad = skip.some(function (r) { return i <= r[1] && j >= r[0]; });
      if (!w) { if (len >= 3) free.push([i, j]); } else if (kind(len) && !bad) wins[i].push([i, j, w, kind(len)]);
    }
  }
  // Best plan from day d on, with b days of leave: most days off for the leave, well spaced; a mix also prefers fewer, longer breaks.
  // big counts the long trips in a mix; need is how many it must have; m is 1 once the must-have date is covered.
  var memo = {}, need = 0, maxBig = o.style === 'mix' ? (o.leave >= 14 ? 2 : 1) : 0;
  var go = function (d, b, big, m) {
    if (d >= N) return big >= need && m ? { v: 0, w: null } : null;
    var key = d + ',' + b + ',' + big + ',' + m; if (key in memo) return memo[key];
    var pick = go(d + 1, b, big, m);
    (wins[d] || []).forEach(function (x) {
      var isBig = x[3] === 2 ? 1 : 0;
      if (x[2] > b || big + isBig > maxBig) return;
      var r = go(x[1] + 1 + GAP, b - x[2], big + isBig, m || (must >= x[0] && must <= x[1]) ? 1 : 0);
      if (!r) return;
      var v = r.v + (x[1] - x[0] + 1) * 1000 - (o.style === 'mix' ? 900 : 10) - x[2] * 10 + (r.w ? Math.min(60, r.w[0] - x[1]) / 10 : 0);
      if (!pick || v > pick.v) pick = { v: v, w: x, n: r };
    });
    return (memo[key] = pick);
  };
  // Drop the wishes one by one if nothing fits
  var plan = null, note = '', want = maxBig ? 1 : 0, tries = [[want, must >= 0], [0, must >= 0], [want, false], [0, false]];
  for (i = 0; i < 4 && !plan; i++) {
    memo = {}; need = tries[i][0];
    plan = go(start, o.leave, 0, tries[i][1] ? 0 : 1);
    if (plan && !plan.w) plan = null;
    if (plan) note = must >= 0 && !tries[i][1] ? 'must' : want && !need ? 'big' : '';
  }
  var out = { breaks: [], total: 0, used: 0, free: [], note: note };
  for (var p = plan; p && p.w; p = p.n) {
    var x = p.w, b = { from: iso(x[0]), to: iso(x[1]), days: x[1] - x[0] + 1, cost: x[2], leave: [], hols: [] };
    for (j = x[0]; j <= x[1]; j++) { var h = C.hol[iso(j)]; if (!off[j]) b.leave.push(iso(j)); if (h && b.hols.indexOf(h) < 0) b.hols.push(h); }
    out.breaks.push(b); out.total += b.days; out.used += b.cost;
  }
  out.free = free.filter(function (r) { return !out.breaks.some(function (b) { return iso(r[0]) <= b.to && iso(r[1]) >= b.from; }); }).map(function (r) { return { from: iso(r[0]), to: iso(r[1]), days: r[1] - r[0] + 1, hols: [C.hol[iso(r[0])] || C.hol[iso(r[1])]] }; });
  return out;
}

// Up to three places that suit a break: long enough, in season, not already suggested, then easiest visa and most popular first
function tripIdeas(b, trips, seen) {
  var m = +new Date((Date.parse(b.from) + Date.parse(b.to)) / 2).toISOString().slice(5, 7), ease = { free: 0, arrival: 1, evisa: 2, visa: 3 };
  return trips.filter(function (t) { return b.days >= t.min && b.days <= t.max && t.months.indexOf(m) >= 0; })
    .map(function (t, i) { return { t: t, r: (seen[t.slug] || 0) * 10 + ease[t.visa] + i / 10 }; })
    .sort(function (a, c) { return a.r - c.r; }).slice(0, 3).map(function (x) { seen[x.t.slug] = (seen[x.t.slug] || 0) + 1; return x.t; });
}
module.exports = { CAL, planLeave, tripIdeas };
