/* MRT route planner for the MRT map guide (issue #139).
 * Reads /mrt-network.json (built by scripts/build-mrt-map.cjs from scripts/mrt-network.cjs), finds the
 * quickest route between two stations and lists the trains to take. Times are estimates: about 2 minutes
 * a stop and 5 minutes to change lines. It works without JavaScript errors even if the data can't load. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MRTPlanner = api;
})(typeof window !== 'undefined' ? window : this, function () {
  var STOP_MIN = 2, CHANGE_MIN = 5;

  // net: { lines: [{ id, name }], edges: [[stationA, stationB, lineIndex], ...] }. A line can appear twice
  // when its trains don't all go the whole way (Changi Airport, and the Circle Line from Dhoby Ghaut).
  function graph(net) {
    var adj = {}, linesAt = {}, names = [];
    var add = function (from, to) { (adj[from] = adj[from] || []).push(to); };
    var key = function (s, l) { return s + '\u0001' + l; };
    net.edges.forEach(function (e) {
      var a = e[0], b = e[1], l = e[2];
      [a, b].forEach(function (s) { if (names.indexOf(s) < 0) names.push(s); (linesAt[s] = linesAt[s] || []); if (linesAt[s].indexOf(l) < 0) linesAt[s].push(l); });
      add(key(a, l), { to: key(b, l), cost: STOP_MIN, kind: 'ride', line: l, from: a, stop: b });
      add(key(b, l), { to: key(a, l), cost: STOP_MIN, kind: 'ride', line: l, from: b, stop: a });
    });
    Object.keys(linesAt).forEach(function (s) {
      var ls = linesAt[s];
      ls.forEach(function (l1) { ls.forEach(function (l2) { if (l1 !== l2) add(key(s, l1), { to: key(s, l2), cost: CHANGE_MIN, kind: 'change', station: s, line: l2 }); }); });
    });
    return { adj: adj, linesAt: linesAt, names: names.sort(), key: key };
  }

  // Quickest route between two station names. Returns { minutes, stops, steps } or { error }.
  function route(net, fromName, toName) {
    if (!fromName || !toName) return { error: 'Pick a starting station and a destination.' };
    var g = graph(net), from = fromName, to = toName;
    if (g.names.indexOf(from) < 0 || g.names.indexOf(to) < 0) return { error: 'We could not find one of those stations. Pick a name from the list.' };
    if (from === to) return { error: 'You are already at that station.' };
    var dist = {}, prev = {}, done = {}, starts = g.linesAt[from].map(function (l) { return g.key(from, l); });
    starts.forEach(function (k) { dist[k] = 0; });
    var goal = null;
    for (;;) {
      var cur = null, best = Infinity;
      Object.keys(dist).forEach(function (k) { if (!done[k] && dist[k] < best) { best = dist[k]; cur = k; } });
      if (cur === null) break;
      done[cur] = true;
      if (cur.split('\u0001')[0] === to) { goal = cur; break; }
      (g.adj[cur] || []).forEach(function (e) {
        var nd = dist[cur] + e.cost;
        if (dist[e.to] === undefined || nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = { from: cur, edge: e }; }
      });
    }
    if (goal === null) return { error: 'There is no route between those stations on the network.' };
    var edges = [], k = goal;
    while (prev[k]) { edges.unshift(prev[k].edge); k = prev[k].from; }
    var steps = [], stops = 0;
    edges.forEach(function (e) {
      var last = steps[steps.length - 1];
      if (e.kind === 'ride') {
        stops++;
        if (last && last.type === 'ride' && last.line === e.line) { last.to = e.stop; last.stops++; }
        else steps.push({ type: 'ride', line: e.line, from: e.from, to: e.stop, stops: 1 });
      } else steps.push({ type: 'change', station: e.station, line: e.line });
    });
    return { minutes: dist[goal], stops: stops, steps: steps };
  }

  // Plain words for each step. A change on the same line says why.
  function describe(net, steps) {
    return steps.map(function (s, i) {
      var name = net.lines[s.line].name;
      if (s.type === 'ride') return 'Take the ' + name + ' from ' + s.from + ' to ' + s.to + ' (' + s.stops + (s.stops === 1 ? ' stop' : ' stops') + ').';
      var before = steps[i - 1], after = steps[i + 1], same = before && net.lines[before.line].name === name;
      return same ? 'Change trains at ' + s.station + '. The train you are on does not go to ' + after.to + '.' : 'Change at ' + s.station + ' to the ' + name + '.';
    });
  }

  // ----- the form on the guide page (<div data-mrt-plan>) -----
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function init(box) {
    var from = box.querySelector('#mrtFrom'), to = box.querySelector('#mrtTo'), list = box.querySelector('#mrt-stations');
    var out = box.querySelector('.mrt-out'), form = box.querySelector('form');
    var net = null;
    var fail = function () { out.textContent = 'The route planner could not load. Try again in a moment, or check the map above.'; };
    var show = function (r) {
      out.textContent = '';
      if (r.error) { out.appendChild(el('p', 'mrt-err', r.error)); return; }
      var head = el('p', 'mrt-total');
      head.appendChild(el('b', '', '≈ ' + r.minutes + ' minutes'));
      head.appendChild(document.createTextNode(' · ' + r.stops + (r.stops === 1 ? ' stop' : ' stops') + ' · estimate, not live'));
      out.appendChild(head);
      var ol = el('ol', 'mrt-steps');
      describe(net, r.steps).forEach(function (t) { ol.appendChild(el('li', '', t)); });
      out.appendChild(ol);
      out.appendChild(el('p', 'mrt-note', 'Trains run every few minutes, so add waiting time. Times are estimates; check the SG MRT app or Google Maps on the day.'));
    };
    fetch('/mrt-network.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
      net = data;
      var names = {};
      net.edges.forEach(function (e) { names[e[0]] = 1; names[e[1]] = 1; });
      Object.keys(names).sort().forEach(function (n) { list.appendChild(el('option', '', n)); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var a = from.value.trim(), b = to.value.trim();
        var pick = function (v) { var m = Object.keys(names).filter(function (n) { return n.toLowerCase() === v.toLowerCase(); }); return m[0] || v; };
        show(route(net, pick(a), pick(b)));
      });
      out.textContent = 'Choose a start and a destination, then press the button.';
    }).catch(fail);
  }
  if (typeof document !== 'undefined') {
    var box = document.querySelector('[data-mrt-plan]');
    if (box) init(box);
  }

  return { route: route, describe: describe, graph: graph, STOP_MIN: STOP_MIN, CHANGE_MIN: CHANGE_MIN };
});
