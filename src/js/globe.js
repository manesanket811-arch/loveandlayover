// Homepage globe: "How far does your budget go?", a satellite Earth you can dive into (section built by
// scripts/build-destinations.cjs). Loaded only when the section comes near the screen, drawn only while it is on screen.
// #gbEarth: the Earth (WebGL). #gbCanvas: stars, flight lines, names, pins. Close-ups in site/assets/globe/ load one place at a time
// (made by scripts/globe-images.py).
(function () {
  var sec = document.getElementById('globe'); if (!sec) return;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('gbCanvas'), ev = $('gbEarth'), c = cv.getContext('2d'), box = cv.parentNode, dir = ev.getAttribute('data-dir');
  var P = JSON.parse($('gb-data').textContent), R = Math.PI / 180, KM = 6371;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, F = 0, mx = 0, my = 0, q = 1, small = false, seen = false, raf = 0, last = 0, clock = 0, left = 0;
  var on = null, over = null, fit = [], spots = [], held = false, idle = true, moving = !still;
  var sway = .56;
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); }, mix = function (a, b, k) { return a + (b - a) * k; };
  var ease = function (x) { return x * x * x * (x * (x * 6 - 15) + 10); };
  var inr = function (n) { return n >= 1e5 ? '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' lakh' : '₹' + n.toLocaleString('en-IN'); };
  var vec = function (la, lo) { la *= R; lo *= R; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, add = function (a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var east = function (lo) { return [Math.cos(lo * R), 0, -Math.sin(lo * R)]; };
  var HOME = vec(28.614, 77.209);
  P.forEach(function (p) { p.v = vec(p.la, p.lo); p.E = east(p.lo); p.N = cross(p.v, p.E); p.km = Math.round(Math.acos(clamp(dot(HOME, p.v), -1, 1)) * KM / 50) * 50; p.a = 0; p.price = p.c >= 1e5 ? '₹' + (p.c / 1e5).toFixed(1).replace('.0', '') + ' lakh' : '₹' + (p.c / 1e3).toFixed(1).replace('.0', '') + 'k'; });
  // flight lines: a great circle from Delhi, lifted off the ground; g is how much of the line is drawn
  var N = 36; P.forEach(function (p) {
    var w = Math.acos(clamp(dot(HOME, p.v), -1, 1)), sw = Math.sin(w) || 1; p.g = 0; p.ms = 500 + w * 700; p.arc = [];
    for (var i = 0; i <= N; i++) { var k = i / N, h = 1 + Math.sin(k * Math.PI) * Math.min(w * .17, .28), A = Math.sin((1 - k) * w) / sw * h, B = Math.sin(k * w) / sw * h; p.arc.push([HOME[0] * A + p.v[0] * B, HOME[1] * A + p.v[1] * B, HOME[2] * A + p.v[2] * B]); }
  });
  P.sort(function (a, b) { return a.c - b.c || a.n.localeCompare(b.n); });
  // names that help people find their way; the pins carry the rest
  var NAMES = [['India', 22.5, 79, 1], ['China', 35, 103, 1], ['Russia', 62, 97, 1], ['Saudi Arabia', 24, 44.5, 0], ['Iran', 32.5, 54, 0], ['Mongolia', 46.8, 103, 0], ['Myanmar', 21.5, 96, 0], ['United States', 39.5, -99, 1], ['Brazil', -10, -52, 1], ['Algeria', 28, 2.5, 0], ['Ethiopia', 8.5, 39.5, 0], ['Tanzania', -6.5, 35, 0], ['Argentina', -35, -65, 0], ['Poland', 52, 19.5, 0], ['Sweden', 63, 16, 0],
    ['Indian Ocean', -12, 78, 2], ['Arabian Sea', 15, 64, 2], ['Bay of Bengal', 14, 88, 2], ['Pacific Ocean', 18, 155, 2], ['Pacific Ocean', -5, -130, 2], ['Atlantic Ocean', 30, -42, 2], ['South China Sea', 14.5, 114, 2], ['Southern Ocean', -58, 60, 2], ['Arctic Ocean', 82, 40, 2]].map(function (x) { return { n: x[0], v: vec(x[1], x[2]), k: x[3] }; });

  // ---- Camera: looks at a point on the ground from a distance, tilted and turned, like a drone. 1 = one Earth radius ----
  var FAR = 3.1, cam = { la: 14, lo: still ? 84 : -20, d: still ? FAR : 7, pitch: 0, head: 0 }, fly = null, spin = [0, 0];
  var C, T, f, u, r, up;   // camera, target, forward, up, right
  var aim = function () {
    T = vec(cam.la, cam.lo); var E = east(cam.lo), N = cross(T, E), h = cam.head * R, p = cam.pitch * R; up = T;
    var hd = add([E[0] * Math.sin(h), E[1] * Math.sin(h), E[2] * Math.sin(h)], N, Math.cos(h));
    var off = add([T[0] * Math.cos(p), T[1] * Math.cos(p), T[2] * Math.cos(p)], hd, -Math.sin(p)); cam.off = off.map(function (x) { return x * cam.d; });
    C = add(T, off, cam.d); f = off.map(function (x) { return -x; }); u = add([hd[0] * Math.cos(p), hd[1] * Math.cos(p), hd[2] * Math.cos(p)], T, Math.sin(p)); r = cross(f, u);
  };
  var shift = 0;   // moves the picture aside so the panel never covers the place
  var see = function (v, lift) {
    var w = add(v, C, -1); if (lift) w = add(w, v, lift); var z = dot(w, f); if (z <= 0) return null;
    return [mx + dot(w, r) / z * F, my - dot(w, u) / z * F, dot(v, C) > 1.0 + 1e-6];
  };

  // ---- The Earth ----
  // Close-ups: six nested squares around a place, from 2,000 km down to 16 km across, in one 1536 px sheet
  var FRAG = 'precision highp float;uniform vec2 c;uniform vec3 C,O,f,u,r;uniform float F,cc,on,ka,kb,px;uniform vec3 pa,Ea,Na,pb,Eb,Nb;uniform sampler2D w,a,b;' +
    'vec4 cell(sampler2D s,vec2 p,float h,vec3 k,vec4 o){vec2 t=p/h;float m=max(abs(t.x),abs(t.y));if(m>.995)return o;vec2 g=(t*vec2(.5,-.5)+.5)*(k.z-1.)+.5;vec3 x=texture2D(s,(k.xy+g)/1536.).rgb;return vec4(mix(o.rgb,x,smoothstep(.995,.74,m)),1.);}' +
    'vec3 near(sampler2D s,vec3 x,vec3 e,vec3 n,vec3 base,float on){if(on<=0.||dot(x,x)>.05)return base;vec2 p=vec2(dot(x,e),dot(x,n));vec4 o=vec4(base,0.);' +
    'o=cell(s,p,.1570796,vec3(1024.,1024.,512.),o);o=cell(s,p,.0523599,vec3(512.,1024.,512.),o);o=cell(s,p,.0183260,vec3(0.,1024.,512.),o);o=cell(s,p,.0073304,vec3(1024.,512.,512.),o);o=cell(s,p,.0029671,vec3(1024.,0.,512.),o);o=cell(s,p,.0012217,vec3(0.,0.,1024.),o);return mix(base,o.rgb,on);}' +
    'void main(){vec2 p=(gl_FragCoord.xy-c)/F;vec3 d=normalize(f+p.x*r+p.y*u);float B=dot(C,d),q=B*B-cc,h=sqrt(max(0.,1.+cc-B*B));if(B>0.)h=sqrt(1.+cc);' +
    'float low=exp(-cc*9.);vec3 sky=mix(vec3(.42,.66,1.),vec3(.58,.76,.96),low);float o1=max(h-1.,0.);' +
    'float g=exp(-o1*mix(75.,70.,low))*mix(.62,1.,low)+exp(-o1*14.)*mix(.13,.25,low);vec4 o=vec4(sky*g,g);' +
    'if(q>0.&&B<0.){float s=sqrt(q),t=cc/(-B+s);vec3 x=O+t*d,n=normalize(C+t*d);vec2 m=vec2(atan(n.x,n.z)/6.2831853+.5,.5-asin(clamp(n.y,-1.,1.))/3.1415927);' +
    'vec3 k=mix(vec3(.02,.06,.14),texture2D(w,m).rgb,on);k=near(b,x+pb,Eb,Nb,k,kb);k=near(a,x+pa,Ea,Na,k,ka);' +
    'float gy=dot(k,vec3(.33));k=mix(k,clamp((mix(vec3(gy),k,1.22)-.42)*1.22+.44,0.,1.3),low);k-=max(k-.6,0.)*.55*low;' +
    'float l=max(dot(n,-d),0.);k*=mix(.62+.5*pow(l,.6),1.06,low);' +   // a soft edge, no night side
    'float haze=mix(pow(1.-l,4.2)*.62,1.-exp(-t*5.),low);k=mix(k,sky,clamp(haze,0.,.93));' +
    'float e=clamp(s/px,0.,1.);o=mix(o,vec4(k,1.),e);}gl_FragColor=o;}';
  var gl = ev.getContext('webgl', { premultipliedAlpha: true, antialias: false }), U = {}, pr;
  var build = function () {
    pr = gl.createProgram(); [[gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); });
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var at = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    ['c', 'C', 'O', 'f', 'u', 'r', 'F', 'cc', 'on', 'ka', 'kb', 'px', 'pa', 'Ea', 'Na', 'pb', 'Eb', 'Nb', 'w', 'a', 'b'].forEach(function (x) { U[x] = gl.getUniformLocation(pr, x); });
    ['w', 'a', 'b'].forEach(function (x, i) { gl.uniform1i(U[x], i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([8, 20, 40])); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
  };
  ev.addEventListener('webglcontextlost', function () { gl = null; if (on) home(); sec.classList.add('gb-flat'); wake(); });
  if (gl) build(); sec.classList.toggle('gb-flat', !gl);
  var load = function (name) { return fetch(dir + name + '.webp').then(function (x) { if (!x.ok) throw 0; return x.blob(); }).then(function (b) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(b); }); }); };
  var put = function (unit, im) { if (!gl) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); wake(); };
  var world = 0, near = [null, null], turn = 0;   // near: the place on each close-up sheet, { p, k: how visible, im }
  if (gl) load('world-' + (window.innerWidth * (window.devicePixelRatio || 1) > 1400 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 ? 4096 : 2048)).then(function (im) { put(0, im); gl.activeTexture(gl.TEXTURE0); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); world = .01; sec.classList.add('gb-on'); wake(); });
  var closeup = function (p) {
    if (near[0] && near[0].p === p || near[1] && near[1].p === p) { var i = near[0] && near[0].p === p ? 0 : 1; turn = i; return Promise.resolve(); }
    turn = 1 - turn; var t = turn; near[t] = null; return load(p.s).then(function (im) { if (turn !== t && near[t]) return; put(1 + t, im); near[t] = { p: p, k: 0 }; }, function () {});
  };
  var earth = function () {
    var s3 = function (n, v) { gl.uniform3f(U[n], v[0], v[1], v[2]); };
    gl.uniform2f(U.c, mx * q, (H - my) * q); s3('C', C); s3('O', cam.off); s3('f', f); s3('u', u); s3('r', r); gl.uniform1f(U.F, F * q); gl.uniform1f(U.on, world);
    var cc = 2 * cam.d * Math.cos(cam.pitch * R) + cam.d * cam.d; gl.uniform1f(U.cc, cc); gl.uniform1f(U.px, Math.sqrt(2 * (1.5 * Math.sqrt(cc) / (F * q))));
    near.forEach(function (x, i) { var n = 'ab'[i]; gl.uniform1f(U['k' + n], x ? x.k : 0); if (x) { s3('p' + n, add(T, x.p.v, -1)); s3('E' + n, x.p.E); s3('N' + n, x.p.N); } }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---- Stars, names and pins ----
  var stars = []; for (var i = 0; i < 420; i++) { var fr = function (x) { x = Math.sin(i * x) * 43758.5; return x - Math.floor(x); }, z = fr(12.9) * 2 - 1, a = fr(78.2) * 6.283, m = Math.sqrt(1 - z * z); stars.push([m * Math.cos(a), z, m * Math.sin(a), fr(37.7)]); }
  var size = function () {
    var d = Math.min(window.devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; if (!W) return; small = window.innerWidth < 861;
    cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); q = Math.min(d, 1700 / W) * size.k; ev.width = W * q; ev.height = H * q; if (gl) gl.viewport(0, 0, ev.width, ev.height);
    // at the far point the whole Earth fits: radius on screen = F / sqrt((1+d)^2 - 1)
    F = (small ? Math.min(W * .46, H * .42) : Math.min(H * .41, W * .28)) * Math.sqrt((1 + FAR) * (1 + FAR) - 1); mx = small ? W / 2 : W * .64; my = H * (small ? .47 : .5); if (small) sec.style.setProperty('--bt', box.offsetTop + 'px');
  };
  size.k = 1;
  var write = function (t, x, y, font, colour, al) { c.font = font; c.textAlign = al || 'left'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.72)'; c.strokeText(t, x, y); c.fillStyle = colour; c.fillText(t, x, y); };
  var SANS = 'px Inter,system-ui,sans-serif';
  // one stretch of a flight line (a to b, 0 to 1); the part behind the Earth is left out. Returns where it ends on screen.
  var route = function (p, a, b, width, colour) {
    var i0 = Math.floor(a * N), i1 = Math.ceil(b * N), cc = dot(C, C), pen = false, s = null; c.strokeStyle = colour; c.lineWidth = width; c.beginPath();
    for (var i = i0; i <= i1; i++) {
      var k = clamp(i, a * N, b * N), j = Math.min(N - 1, Math.floor(k)), x = add(p.arc[j], add(p.arc[j + 1], p.arc[j], -1), k - j), d = add(x, C, -1), z = dot(d, f), len = Math.sqrt(dot(d, d)), t = -dot(C, d) / len, m = cc - t * t;
      s = z <= 0 || (m < 1 && t - Math.sqrt(1 - m) < len - .004) ? null : [mx + dot(d, r) / z * F, my - dot(d, u) / z * F];
      if (!s) { pen = false; continue; } if (pen) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); pen = true;
    }
    c.stroke(); return s;
  };
  var growing = false;
  var draw = function (dt) {
    aim(); if (gl) earth(); c.clearRect(0, 0, W, H); if (!gl) { c.fillStyle = '#12365f'; c.beginPath(); c.arc(mx, my, F / Math.sqrt((1 + FAR) * (1 + FAR) - 1), 0, 7); c.fill(); } c.textBaseline = 'middle'; c.lineJoin = 'round';
    var high = Math.hypot(C[0], C[1], C[2]), R1 = F / Math.sqrt(Math.max(1e-4, high * high - 1)), mid = see([0, 0, 0]) || [mx, my];
    if (cam.d > .5) stars.forEach(function (s) { var k = dot(s, f); if (k < .2) return; var x = mx + dot(s, r) / k * F * .32, y = my - dot(s, u) / k * F * .32; if (x < 0 || x > W || y < 0 || y > H || Math.hypot(x - mid[0], y - mid[1]) < R1 * 1.03) return; c.globalAlpha = (.25 + .75 * s[3]) * clamp(cam.d - .5, 0, 1); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, .4 + s[3] * s[3] * s[3] * 1.1, 0, 7); c.fill(); }); c.globalAlpha = 1;
    var deep = clamp((cam.d - .5) / .5, 0, 1), busy = [], free = function (b) { return busy.every(function (t) { return b[0] > t[0] + t[2] + 3 || b[0] + b[2] + 3 < t[0] || b[1] > t[1] + t[3] || b[1] + b[3] < t[1]; }); };
    var face = function (v) { return dot(v, C) / high; }, rim = 1 / high + .1; spots = [];
    // flight lines: they grow out of Delhi when the budget reaches a place, and go back when it no longer does
    growing = false; c.lineCap = 'round';
    P.forEach(function (p) {
      var goal = p.in && clock >= p.due ? 1 : 0; if (p.in && !goal) growing = true;
      if (p.g !== goal) { p.g = still ? goal : clamp(p.g + dt / (goal ? p.ms : -p.ms * .55), 0, 1); growing = true; }
      if (!p.g || deep < .02) return; var hot = p === over || p.s === on, g = 1 - Math.pow(1 - p.g, 2); c.globalAlpha = deep;
      if (hot) route(p, 0, g, 6, 'rgba(255,122,26,.28)'); var tip = route(p, 0, g, hot ? 2.6 : small ? 1.1 : 1.4, hot ? '#ff9a4d' : p.g < 1 ? 'rgba(255,178,122,.95)' : 'rgba(255,178,122,.5)');
      if (p.g < 1 && tip) { c.fillStyle = 'rgba(255,178,122,.35)'; c.beginPath(); c.arc(tip[0], tip[1], 6, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(tip[0], tip[1], 2.4, 0, 7); c.fill(); }
      else if (p.g === 1 && moving) { var run = (clock * .00022 + Math.abs(p.lo) * .037) % 1.9; if (run < 1.16) route(p, clamp(run - .16, 0, 1), Math.min(1, run), small ? 1.8 : 2.2, '#ffe2c4'); }   // a light travelling to the place
    }); c.globalAlpha = 1;
    // pins
    var hs = see(HOME), list = []; if (hs && hs[2] && cam.d > .25) busy.push([hs[0] - 6, hs[1] - 6, 12, 12]);
    P.forEach(function (p) {
      var s = see(p.v), ok = p.in && s && s[2] && face(p.v) > rim - .1 * (1 - deep) - .02 && s[0] > -20 && s[0] < W + 20 && s[1] > -20 && s[1] < H + 20; p.a += ((ok && p.g > .92 ? 1 : 0) - p.a) * (still ? 1 : Math.min(1, dt / 220)); if (s && p.a > .02) { p.at = s; list.push(p); if (ok) spots.push(p); }
    });
    list.sort(function (a, b) { return (b.s === on) - (a.s === on) || (b === over) - (a === over) || face(b.v) - face(a.v); });
    list.forEach(function (p) { busy.push([p.at[0] - 6, p.at[1] - 6, 12, 12]); });
    list.forEach(function (p) {
      var x = p.at[0], y = p.at[1], me = p.s === on, hot = me || p === over; c.globalAlpha = p.a;
      if (me && cam.d < .6) {   // on the ground: a pin standing on the landmark
        var ph = 34; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y, 9, 4, 0, 0, 7); c.fill(); c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 4, y - 14, x - 13, y - ph + 16, x - 13, y - ph); c.arc(x, y - ph, 13, Math.PI, 0); c.bezierCurveTo(x + 13, y - ph + 16, x + 4, y - 14, x, y); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - ph, 5, 0, 7); c.fill();
        write(p.m, x, y - ph - 27, '700 ' + (small ? 16 : 19) + SANS, '#fff', 'center'); c.globalAlpha = 1; return;
      }
      var rr = hot ? 6.5 : small ? 4 : 4.5; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y, rr + 1.8, 0, 7); c.fill(); c.fillStyle = hot ? '#ff7a1a' : '#fff'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
      if (cam.d < .25 && !hot) { c.globalAlpha = 1; return; }
      var fs = hot ? 15 : small ? 12 : 13, fo = '600 ' + fs + SANS; c.font = fo; var w1 = c.measureText(p.n).width; c.font = '700 ' + fs + SANS; var w2 = c.measureText(p.price).width, w = w1 + w2 + 6, h = fs + 4, b = null;
      [[x + rr + 5, y - h / 2], [x - rr - 5 - w, y - h / 2], [x - w / 2, y - rr - h - 2], [x - w / 2, y + rr + 3]].some(function (o) { var t = [o[0], o[1], w, h]; if (o[0] > 4 && o[0] + w < W - (small ? 60 : 4) && (small || o[0] > W * .31 || cam.d < 1) && free(t)) { b = t; return true; } });
      if (b) { busy.push(b); write(p.n, b[0], b[1] + h / 2, fo, '#fff'); write(p.price, b[0] + w1 + 6, b[1] + h / 2, '700 ' + fs + SANS, '#ffb27a'); } c.globalAlpha = 1;
    });
    // Delhi, and the names of large countries and seas
    if (hs && hs[2] && cam.d > .25) { c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath(); c.rect(hs[0] - 4, hs[1] - 4, 8, 8); c.stroke(); c.fill(); var hb = [hs[0] - 48, hs[1] - 8, 42, 16]; if (free(hb)) { busy.push(hb); write('Delhi', hs[0] - 8, hs[1], '600 13' + SANS, '#fff', 'right'); } }
    if (cam.d > .25) NAMES.forEach(function (n) { var s = see(n.v), e = face(n.v) - rim; if (!s || e < .05) return; var sea = n.k === 2, fo = (sea ? 'italic 500 ' : n.k ? '700 ' : '600 ') + (small ? 11 : n.k === 1 ? 14 : 12.5) + SANS, t = n.k === 1 ? n.n.toUpperCase() : n.n; c.font = fo; var w = c.measureText(t).width, b = [s[0] - w / 2, s[1] - 8, w, 16]; if (!free(b) || b[0] < (small ? 2 : W * .31) || b[0] + w > W) return; busy.push(b); c.globalAlpha = clamp(e * 6, 0, 1) * clamp((cam.d - .25) * 4, 0, 1) * (sea ? .8 : .9); if (sea) { c.fillStyle = '#a9cdf2'; c.textAlign = 'center'; c.fillText(t, s[0], s[1]); } else write(t, s[0], s[1], fo, '#e9edf2', 'center'); c.globalAlpha = 1; });
    // compass and the line at the bottom
    $('gbNeedle').style.transform = 'rotate(' + -cam.head + 'deg)'; var al = (high - 1) * KM, la = Math.abs(cam.la).toFixed(2) + '°' + (cam.la < 0 ? 'S' : 'N'), lo = Math.abs(cam.lo).toFixed(2) + '°' + (cam.lo < 0 ? 'W' : 'E'); $('gbAlt').textContent = 'Camera ' + (al < 100 ? al.toFixed(1) : Math.round(al).toLocaleString('en-IN')) + ' km  ·  ' + la + ' ' + lo;
  };

  // ---- Movement ----
  var wrap = function (x) { return ((x + 540) % 360 + 360) % 360 - 180; }, slow = 0, frames = 0;
  var tick = function (t) {
    raf = 0; if (!seen || !W) return; var real = last ? t - last : 16, dt = Math.min(50, real); last = t; clock += dt;
    if (gl && size.k === 1 && world === 1 && frames < 90 && real < 300) { frames++; if (real > 30) slow++; if (slow > 30) { size.k = .6; size(); } }
    if (world && world < 1) world = still ? 1 : Math.min(1, world + dt / 500); near.forEach(function (x) { if (x && x.k < 1) x.k = still ? 1 : Math.min(1, x.k + dt / 450); });
    if (fly && world) {
      fly.t = still ? 1 : Math.min(1, fly.t + dt / fly.ms); var k = fly.t, a = fly.a, b = fly.b;
      // up, across, down: the height follows a hill, and most of the way is covered while high
      var m = ease(clamp((k - fly.w0) / (fly.w1 - fly.w0), 0, 1)), ld = Math.log(a.d) * (1 - ease(k)) + Math.log(b.d) * ease(k) + fly.hill * Math.pow(Math.sin(Math.PI * ease(k)), 2);
      cam.la = mix(a.la, b.la, m); cam.lo = wrap(a.lo + fly.dlo * m); cam.d = Math.exp(ld); cam.pitch = mix(a.pitch, b.pitch, ease(clamp((k - fly.p0) / (1 - fly.p0), 0, 1))) * 1; if (b.pitch < a.pitch) cam.pitch = mix(a.pitch, b.pitch, ease(clamp(k * 2.2, 0, 1)));
      cam.head = a.head + fly.dh * ease(k); if (k === 1) fly = null;
    } else if (!held && world) {
      if (Math.abs(spin[0]) + Math.abs(spin[1]) > .002) { move(spin[0] * dt / 16, spin[1] * dt / 16); var z = Math.pow(.93, dt / 16); spin = [spin[0] * z, spin[1] * z]; }
      else if (moving && idle) { if (on) cam.head = wrap(cam.head + dt * .0032); else { sway += dt * .00014; cam.lo = wrap(cam.lo + clamp(wrap(70 + 34 * Math.sin(sway) - cam.lo), -dt * .006, dt * .006)); } }   // a slow turn around the place; the Earth sways so that India and its flight lines stay in view
    }
    draw(dt); if ((idle && moving) || growing || fly || held || spin[0] || spin[1] || left-- > 0) { if (Math.abs(spin[0]) + Math.abs(spin[1]) < .002) spin = [0, 0]; raf = requestAnimationFrame(tick); } else last = 0;
  };
  var wake = function () { left = 40; if (!raf && seen) raf = requestAnimationFrame(tick); };
  var to = function (b, ms) {
    var a = { la: cam.la, lo: cam.lo, d: cam.d, pitch: cam.pitch, head: wrap(cam.head) }, dlo = wrap(b.lo - a.lo), way = Math.acos(clamp(dot(vec(a.la, a.lo), vec(b.la, b.lo)), -1, 1));
    var top = clamp(way * 1.5, 0, 2.2), hill = Math.max(0, Math.log(Math.max(top, .001)) - (Math.log(a.d) + Math.log(b.d)) / 2), near0 = a.d < .3;
    fly = { a: a, b: b, t: 0, dlo: dlo, dh: wrap(b.head - a.head), hill: hill, ms: ms || 2600 + Math.min(1800, way * 900) + (near0 && b.d < .3 ? 900 : 0), w0: near0 ? .2 : 0, w1: b.d < .3 ? .66 : .9, p0: .55 }; spin = [0, 0]; idle = true; wake();
  };
  var move = function (dx, dy) {   // degrees on screen, turned into degrees on the ground
    var h = cam.head * R, k = 1 / Math.max(.25, Math.cos(cam.la * R)); cam.lo = wrap(cam.lo - (dx * Math.cos(h) - dy * Math.sin(h)) * k); cam.la = clamp(cam.la + dy * Math.cos(h) + dx * Math.sin(h), -78, 82);
  };
  var home = function (ms) { on = null; sway = .56; sec.classList.remove('gb-open'); to({ la: 16, lo: 88, d: FAR, pitch: 0, head: 0 }, ms); mark(); };

  // ---- Places ----
  var list = $('gbList'); P.forEach(function (p) { p.el = list.querySelector('[data-s="' + p.s + '"]'); });
  var mark = function () { P.forEach(function (p) { p.el.classList.toggle('on', p.s === on); }); };
  var pick = function (s) {
    var p = P.filter(function (x) { return x.s === s; })[0]; if (!p) return; on = s; mark(); over = null;
    $('gbImg').src = p.i; $('gbName').textContent = p.n; $('gbSpot').textContent = p.m; $('gbPrice').textContent = 'from ' + inr(p.c); var v = $('gbVisa'); v.textContent = p.vl; v.className = 'vt ' + p.v0; $('gbGo').href = '/destinations/' + p.s + '.html';
    var now = ''; try { now = new Date().toLocaleTimeString('en-IN', { timeZone: p.tz, hour: 'numeric', minute: '2-digit' }) + ' there now · '; } catch (x) { now = ''; } $('gbInfo').textContent = now + p.km.toLocaleString('en-IN') + ' km from Delhi';
    sec.classList.add('gb-open'); var go = function () { if (on === s) to({ la: p.la, lo: p.lo, d: small ? .0038 : .0034, pitch: 60, head: wrap(cam.head) + (cam.d < .3 ? 30 : -25) }); };
    if (gl) { Promise.race([closeup(p), new Promise(function (ok) { setTimeout(ok, 350); })]).then(go); } else go();
  };
  var budget = function (first) {
    var b = +$('gbBudget').value, add1 = 0; $('gbOut').textContent = inr(b); $('gbBudget').setAttribute('aria-valuetext', inr(b)); $('gbBudget').style.setProperty('--k', (b - $('gbBudget').min) / ($('gbBudget').max - $('gbBudget').min) * 100 + '%');
    fit = P.filter(function (d) { return d.c <= b; });
    P.forEach(function (p) { var was = p.in; p.in = fit.indexOf(p) > -1; if (p.in && !was) p.due = still ? 0 : clock + (first ? 2400 : 0) + add1++ * 50; p.el.hidden = !p.in; }); $('gbNum').textContent = fit.length + ' of our ' + P.length + ' places'; wake();
  };
  var ga = function (what) { if (window.gtag) window.gtag('event', 'globe_use', { action: what, destination: on || '' }); };

  $('gbBudget').addEventListener('input', function () { if (on || (!fly && (cam.d !== FAR || Math.abs(wrap(cam.lo - 70)) > 40))) home(on ? 0 : 1100); budget(); }); $('gbBudget').addEventListener('change', function () { ga('budget'); });
  list.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { pick(b.parentNode.getAttribute('data-s')); ga('list'); } });
  $('gbBack').addEventListener('click', function () { home(); ga('back'); }); $('gbHome').addEventListener('click', function () { home(); ga('back'); }); $('gbGo').addEventListener('click', function () { ga('guide'); });
  $('gbMove').addEventListener('click', function () { moving = !moving; idle = true; spin = [0, 0]; this.setAttribute('aria-label', moving ? 'Pause the movement' : 'Start the movement'); this.classList.toggle('off', !moving); ga('pause'); wake(); }); $('gbMove').classList.toggle('off', !moving); if (!moving) $('gbMove').setAttribute('aria-label', 'Start the movement');
  $('gbNorth').addEventListener('click', function () { to({ la: cam.la, lo: cam.lo, d: cam.d, pitch: 0, head: 0 }, 900); idle = false; });
  [['gbIn', .5], ['gbOutz', 2]].forEach(function (z) { $(z[0]).addEventListener('click', function () { cv.setAttribute('data-zoom', clamp(cam.d * z[1], .0016, FAR * 1.3).toFixed(4)); to({ la: cam.la, lo: cam.lo, d: clamp(cam.d * z[1], .0016, FAR * 1.3), pitch: cam.d * z[1] > .3 ? 0 : cam.pitch, head: cam.head }, 500); idle = false; }); });
  var from = null, hit = function (e, m) { var b = null, q = cv.getBoundingClientRect(); spots.forEach(function (p) { var d = Math.hypot(p.at[0] - e.clientX + q.left, p.at[1] - e.clientY + q.top); if (d < m) { m = d; b = p; } }); return b; };
  cv.addEventListener('pointerdown', function (e) { from = [e.clientX, e.clientY, 0]; held = true; spin = [0, 0]; cv.style.cursor = 'grabbing'; wake(); });
  cv.addEventListener('pointermove', function (e) {
    if (!from) { var o = e.pointerType === 'mouse' ? hit(e, 18) : null; if (o !== over) { over = o; wake(); } cv.style.cursor = o ? 'pointer' : 'grab'; return; }
    var dx = e.clientX - from[0], dy = e.pointerType === 'mouse' || on ? e.clientY - from[1] : 0, k = Math.min(cam.d, 2.2) / F / R; from = [e.clientX, e.clientY, from[2] + Math.abs(dx) + Math.abs(dy)]; if (from[2] < 6) return;
    fly = null; idle = false; move(dx * k, dy * k); spin = still ? [0, 0] : [dx * k * .6, dy * k * .6]; wake();
  });
  var end = function (e) { if (from && from[2] < 6 && e.type === 'pointerup') { var p = hit(e, 26); if (p) { pick(p.s); ga('globe'); } } from = null; held = false; if (e.type === 'pointerleave') over = null; wake(); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { cv.addEventListener(k, end); });

  size(); budget(true); if (!gl) sec.classList.add('gb-on'); if (!still) to({ la: 16, lo: 88, d: FAR, pitch: 0, head: 0 }, 3400); else home();
  window.addEventListener('resize', function () { size(); wake(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; last = 0; wake(); }, { threshold: .15 }).observe(cv); else { seen = true; wake(); }
})();
