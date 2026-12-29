// The MRT map and guide (issue #92): one list of stations feeds the map, the guide and these checks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { LINES, LRT } = require('../scripts/mrt-network.cjs');
const map = require('../scripts/build-mrt-map.cjs');
const ROOT = path.join(__dirname, '..', 'site');
const guide = fs.readFileSync(path.join(ROOT, 'blog', 'singapore-mrt-map-and-guide.html'), 'utf8');

test('MRT network: the number of stations LTA gives for each line', () => {
  const n = Object.fromEntries(LINES.map((l) => [l.id, l.stations.length]));
  assert.deepEqual(n, { NS: 27, EW: 33, NE: 17, CC: 33, DT: 37, TE: 29 });
  const codes = LINES.flatMap((l) => l.stations.map((s) => s[0]));
  assert.equal(new Set(codes).size, codes.length, 'a station code is used twice');
  assert.equal(map.stations.length, 149);
});

test('MRT map: every station sits on its line', () => {
  for (const l of LINES) for (const [pts, list] of [[l.path, l.stations], ...(l.branch ? [[l.branch.path, l.branch.stations]] : [])]) for (const [, name, x, y] of list) {
    const d = Math.min(...pts.slice(1).map((b, i) => {
      const a = pts[i], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)));
      return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy);
    }));
    assert.ok(d < 0.75, `${name} is ${d.toFixed(2)} away from the ${l.name}`);
  }
});

test('MRT map: no overlapping names, and the published file is current', () => {
  assert.deepEqual(map.clashes, []);
  assert.equal(fs.readFileSync(path.join(ROOT, 'images', 'mrt', 'singapore-mrt-map.svg'), 'utf8'), map.svg, 'run: node scripts/build-mrt-map.cjs --png');
  assert.ok(fs.existsSync(path.join(ROOT, 'images', 'mrt', 'singapore-mrt-map.png')));
});

test('MRT guide: lists every line and station, and shows the map', () => {
  for (const l of LINES) for (const s of l.stations) assert.ok(guide.includes(`<span>${s[0]} ${s[1]}</span>`), `${s[0]} ${s[1]} is missing`);
  for (const l of LRT) for (const s of l.stations) assert.ok(guide.includes(`<span>${s}</span>`), `${s} (LRT) is missing`);
  assert.ok(guide.includes('/images/mrt/singapore-mrt-map.svg'));
  assert.ok(guide.includes('149 stations'));
});

// The route planner (issue #139): quickest route, with the trains and changes to take
const planner = require('../src/js/mrt-planner.js');
const net = require(path.join(ROOT, 'mrt-network.json'));
test('route planner: finds the quickest route and the changes on it', () => {
  const b = planner.route(net, 'Bishan', 'Bugis');
  assert.ok(b.steps.some((s) => s.type === 'change' && s.station === 'Newton'), 'Bishan to Bugis changes at Newton');
  const w = planner.route(net, 'Woodlands', 'Punggol');
  assert.ok(w.steps.filter((s) => s.type === 'change').length >= 2, 'Woodlands to Punggol needs two changes');
  assert.equal(w.minutes, w.stops * planner.STOP_MIN + w.steps.filter((s) => s.type === 'change').length * planner.CHANGE_MIN, 'minutes add up');
});
test('route planner: a clear message for bad input', () => {
  assert.match(planner.route(net, 'Orchard', 'Orchard').error, /already/);
  assert.match(planner.route(net, 'Jurong East', 'Nowhere Road').error, /could not find/);
  assert.match(planner.route(net, '', 'Orchard').error, /Pick/);
});
test('route planner: the guide has the form and loads the script', () => {
  assert.match(guide, /data-mrt-plan/);
  assert.match(guide, /\/js\/mrt-planner\.js/);
});

// Issue #145: trains that don't run the whole line
test('route planner: knows where you must change on the same line', () => {
  const changes = (a, b) => planner.route(net, a, b).steps.filter((s) => s.type === 'change').map((s) => s.station);
  assert.deepEqual(changes('Jurong East', 'Changi Airport'), ['Tanah Merah']);
  assert.deepEqual(changes('Changi Airport', 'Bugis').slice(0, 1).every((s) => ['Tanah Merah', 'Expo'].includes(s)), true);
  assert.deepEqual(changes('Expo', 'Changi Airport'), []);
  for (const a of ['Bras Basah', 'Esplanade']) assert.deepEqual(changes(a, 'Bayfront'), ['Promenade'], a);
  assert.deepEqual(changes('Dhoby Ghaut', 'Bayfront'), ['Marina Bay'], 'the red line to Marina Bay is as quick');
  assert.deepEqual(changes('Esplanade', 'Stadium'), []);
  assert.deepEqual(changes('Bayfront', 'Stadium'), []);
  assert.deepEqual(changes('HarbourFront', 'Bayfront'), []);
  const r = planner.route(net, 'Jurong East', 'Changi Airport');
  assert.equal(planner.describe(net, r.steps)[1], 'Change trains at Tanah Merah. The train you are on does not go to Changi Airport.');
});
