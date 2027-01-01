// Homepage globe: "How far does your budget go?" (section built by scripts/build-destinations.cjs).
// Loaded only when the section comes near the screen, and drawn only while it is on screen.
// Earth: NASA Blue Marble and Black Marble (public domain) in site/assets/globe/, lit by where the sun is now.
// Two canvases: #gbEarth (WebGL, or a small software drawing without it) and #gbCanvas on top (routes, planes, labels).
(function () {
  var sec = document.getElementById('globe'); if (!sec) return;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('gbCanvas'), c = cv.getContext && cv.getContext('2d'), box = cv.parentNode; if (!c) return;
  var P = JSON.parse($('gb-data').textContent), R = Math.PI / 180, D = 3.4;   // D: how far the camera is, in Earth radii
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, base = 0, F = 0, mx = 0, my = 0, rot = -84, tilt = 14, zoom = 1, push = 1, spin = 0, fly = null, held = false;
  var on = 'thailand', over = null, fit = [], spots = [], seen = false, raf = 0, last = 0, clock = 0;
  var moving = !still, tour = !still, next = 0, order = [], ready = 0;
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };
  var lakh = function (n) { return '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' lakh'; };
  var inr = function (n) { return n >= 1e5 ? lakh(n) : '₹' + n.toLocaleString('en-IN'); };
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var ease = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; };
  var find = function (s) { for (var i = 0; i < P.length; i++) if (P[i].s === s) return P[i]; };
  var vec = function (lat, lon) { lat *= R; lon *= R; return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var HOME = vec(28.614, 77.209), N = 48;
  var between = function (a, b, w, k) { var s = Math.sin(w) || 1, x = Math.sin((1 - k) * w) / s, y = Math.sin(k * w) / s; return [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]; };
  P.forEach(function (p) {
    p.v = vec(p.la, p.lo); p.w = Math.acos(clamp(dot(HOME, p.v), -1, 1)); p.km = Math.round(p.w * 6371 / 50) * 50;
    p.g = 0; p.a = 0; p.arc = [];   // g: how much of the route is drawn, a: how visible the label is
    for (var k = 0; k <= N; k++) { var up = 1 + Math.sin(k / N * Math.PI) * Math.min(p.w * .2, .3); p.arc.push(between(HOME, p.v, p.w, k / N).map(function (x) { return x * up; })); }
  });

  // Where the sun is overhead right now
  var sunAt = function () {
    var d = new Date(), day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
    var g = 2 * Math.PI * day / 365, B = 2 * Math.PI * (day - 80) / 365, h = d.getUTCHours() + d.getUTCMinutes() / 60;
    var late = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);   // minutes the sun runs ahead of the clock
    return vec(-23.44 * Math.cos(g + 2 * Math.PI * 10 / 365), (12 - h - late / 60) * 15);
  };
  var sun = sunAt(); setInterval(function () { sun = sunAt(); }, 6e4);

  // ---- The Earth ----
  var ev = $('gbEarth'), gl = null, U = {}, q = 1, imgs = [], soft = null;
  var FRAG = 'precision highp float;uniform vec2 c;uniform vec4 r;uniform vec3 s;uniform float F,D,w,on;uniform sampler2D a,b;' +
    'void main(){vec2 p=(gl_FragCoord.xy-c)/F;vec3 d=normalize(vec3(p,-1.));float h=D*length(d.xy);' +
    'vec3 side=normalize(vec3(p,.25));float lit=smoothstep(-.5,.6,dot(side,s));' +
    'float g=exp(-max(h-1.,0.)*13.)*(.2+.6*lit)*(1.-smoothstep(1.1,1.4,h));vec3 air=mix(vec3(.16,.3,.62),vec3(.42,.68,1.),lit);' +
    'vec4 o=vec4(air*g,g*.8);float e=clamp((1.-h)/w,0.,1.);' +
    'if(e>0.){vec3 n=vec3(0.,0.,D)+(-D*d.z-sqrt(max(0.,1.-h*h)))*d;float z=n.z*r.z-n.y*r.w,y=n.y*r.z+n.z*r.w;' +
    'vec2 t=vec2(atan(n.x*r.x-z*r.y,n.x*r.y+z*r.x)/6.2831853+.5,.5-asin(clamp(y,-1.,1.))/3.1415927);' +
    'vec3 m=mix(vec3(.05,.12,.25),texture2D(a,t).rgb,on);float ci=texture2D(b,t).r*on,l=dot(n,s),k=smoothstep(-.16,.24,l);' +
    'float sea=smoothstep(.02,.14,m.b-m.r);m=pow(m,vec3(.82));' +
    'vec3 light=m*(.42+1.05*max(l,0.))+sea*vec3(1.,.9,.7)*pow(max(dot(reflect(d,n),s),0.),30.)*.28;' +
    'vec3 dark=m*vec3(.1,.15,.27)+vec3(.012,.026,.06)+vec3(1.,.72,.38)*ci*(1.1+ci);' +
    'vec3 x=mix(dark,light,k)+vec3(.9,.36,.12)*exp(-l*l*70.)*.13;' +
    'float f=pow(1.-max(dot(n,-d),0.),3.2);x+=air*f*(.25+.75*k);o=mix(o,vec4(x,1.),e);}gl_FragColor=o;}';
  var startGL = function () {
    gl = ev.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    var pr = gl.createProgram(), ok = true;
    [[gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); ok = ok && gl.getShaderParameter(s, gl.COMPILE_STATUS); gl.attachShader(pr, s); });
    gl.linkProgram(pr); if (!ok || !gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var at = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    ['c', 'r', 's', 'F', 'D', 'w', 'on', 'a', 'b'].forEach(function (u) { U[u] = gl.getUniformLocation(pr, u); });
    gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1); gl.uniform1f(U.D, D);
  };
  startGL();
  if (!gl && ev.getContext('webgl')) { var fresh = ev.cloneNode(); ev.parentNode.replaceChild(fresh, ev); ev = fresh; }   // a canvas that held WebGL can't draw 2D
  ev.addEventListener('webglcontextlost', function () { gl = null; var f = ev.cloneNode(); ev.parentNode.replaceChild(f, ev); ev = f; size(); readPixels(); wake(); });
  var big = gl && Math.min(window.innerWidth, 1400) * Math.min(window.devicePixelRatio || 1, 2) > 1100 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 2048 ? 2048 : 1024;
  var readPixels = function () {   // without WebGL: the same pictures, drawn small by hand
    if (gl || !imgs[0] || !imgs[1]) return;
    soft = imgs.map(function (im) { var k = document.createElement('canvas'); k.width = 1024; k.height = 512; var x = k.getContext('2d'); x.drawImage(im, 0, 0, 1024, 512); return x.getImageData(0, 0, 1024, 512).data; });
  };
  ['day', 'night'].forEach(function (name, i) {
    var im = new Image(); im.decoding = 'async';
    im.onload = function () {
      imgs[i] = im;
      if (gl) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      else readPixels();
      if (imgs[0] && imgs[1]) { ready = Math.max(ready, .01); wake(); }
    };
    im.src = ev.getAttribute('data-' + name).replace('1024', big);
  });
  var earth = function (ca, sa, ct, st) {
    var sx = sun[0] * ca + sun[2] * sa, z = sun[2] * ca - sun[0] * sa, sv = [sx, sun[1] * ct - z * st, sun[1] * st + z * ct];
    if (gl) {
      gl.uniform2f(U.c, mx * q, (H - my) * q); gl.uniform4f(U.r, ca, sa, ct, st); gl.uniform3f(U.s, sv[0], sv[1], sv[2]);
      gl.uniform1f(U.F, F * q); gl.uniform1f(U.w, 1.6 / (base * zoom * q)); gl.uniform1f(U.on, ready); gl.drawArrays(gl.TRIANGLES, 0, 3); return;
    }
    var x2 = ev.getContext('2d'), n = 260, rad = base * zoom, im = x2.createImageData(n, n), o = im.data; x2.clearRect(0, 0, W, H);
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var X = (i + .5) / n * 2 - 1, Y = 1 - (j + .5) / n * 2, q2 = 1 - X * X - Y * Y; if (q2 < 0) continue;
      var Z = Math.sqrt(q2), z2 = Z * ct - Y * st, y2 = Y * ct + Z * st, lo = Math.atan2(X * ca - z2 * sa, X * sa + z2 * ca), la = Math.asin(clamp(y2, -1, 1));
      var t = 4 * (Math.min(511, (0.5 - la / Math.PI) * 512 | 0) * 1024 + ((lo / 2 / Math.PI + .5) * 1024 & 1023)), k = clamp((X * sv[0] + Y * sv[1] + Z * sv[2] + .15) * 2.6, 0, 1), to = 4 * (j * n + i);
      for (var h = 0; h < 3; h++) o[to + h] = soft ? soft[0][t + h] * (.22 + k) + soft[1][t] * (1 - k) * [1.5, 1.1, .6][h] + [4, 9, 20][h] : [18, 36, 70][h];
      o[to + 3] = 255 * Math.min(1, q2 * 40);
    }
    var tmp = earth.c || (earth.c = document.createElement('canvas')); tmp.width = tmp.height = n; tmp.getContext('2d').putImageData(im, 0, 0);
    x2.imageSmoothingQuality = 'high'; x2.drawImage(tmp, mx - rad, my - rad, rad * 2, rad * 2);
  };

  // ---- Routes, planes and labels ----
  var size = function () {
    var d = Math.min(window.devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; if (!W) return;
    cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    q = gl ? d * size.k : 1; ev.width = W * q; ev.height = H * q; if (gl) gl.viewport(0, 0, ev.width, ev.height);
    base = Math.min(W * .435, H * .42); mx = W * (W > 620 ? .53 : .5); my = H * .5;
  };
  size.k = 1;
  var pill = function (x, y, w, h) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, h / 2); else c.rect(x, y, w, h); c.fill(); };
  var draw = function (dt) {
    var ca = Math.cos(rot * R), sa = Math.sin(rot * R), ct = Math.cos(tilt * R), st = Math.sin(tilt * R); F = base * zoom * Math.sqrt(D * D - 1);
    // to screen: x, y, and whether the Earth is in the way
    var pr = function (v) {
      var x = v[0] * ca + v[2] * sa, z = v[2] * ca - v[0] * sa, y = v[1] * ct - z * st; z = v[1] * st + z * ct;
      var k = F / (D - z), X = mx + x * k, Y = my - y * k; return [X, Y, z * D > 1 || (z > -.1 && Math.hypot(X - mx, Y - my) > base * zoom), z];
    };
    earth(ca, sa, ct, st); c.clearRect(0, 0, W, H); c.lineCap = 'round'; spots = [];
    var cur = find(on), quick = still ? 1 : Math.min(1, dt / 260), small = W < 620;
    var line = function (p, a, b, width, colour) {
      c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); var pen = false;
      for (var k = Math.floor(a * N); k <= Math.ceil(b * N); k++) {
        var x = clamp(k, a * N, b * N), i = Math.min(N - 1, Math.floor(x)), f = x - i, A = p.arc[i], B = p.arc[i + 1], s = pr([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]);
        if (!s[2]) { pen = false; continue; } if (pen) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); pen = true;
      }
      c.stroke();
    };
    var at = function (p, k) { var i = Math.min(N - 1, Math.floor(k * N)), f = k * N - i, A = p.arc[i], B = p.arc[i + 1]; return pr([0, 1, 2].map(function (j) { return A[j] + (B[j] - A[j]) * f; })); };
    P.forEach(function (p) {
      var want = fit.indexOf(p) > -1 ? 1 : 0; p.g += (want - p.g) * (still ? 1 : Math.min(1, dt / 420)); if (Math.abs(want - p.g) < .004) p.g = want;
      if (!p.g || p === cur) return;
      line(p, 0, p.g, 1, 'rgba(255,196,130,.3)');
      var head = (clock * .00016 + Math.abs(p.lo) * .037) % 1.35; if (moving && p.g === 1 && head < 1.2) line(p, clamp(head - .2, 0, 1), Math.min(1, head), 1.8, 'rgba(255,214,160,.95)');
      var e = pr(p.v); if (!e[2]) return;
      spots.push([e[0], e[1], p]); var r = (p === over ? 6 : 3.6) * p.g;
      c.fillStyle = 'rgba(255,170,90,.28)'; c.beginPath(); c.arc(e[0], e[1], r * 2.1, 0, 7); c.fill(); c.fillStyle = '#ffd9a8'; c.beginPath(); c.arc(e[0], e[1], r, 0, 7); c.fill();
    });
    // the chosen trip: a bright route with a plane on it
    if (cur && cur.g) {
      var k = fly ? ease(fly.k) : 1, loop = fly || !moving ? k : Math.min(1, (clock - arrive) % 5200 / 3600), e2 = pr(cur.v);
      line(cur, 0, k, 7, 'rgba(240,165,89,.25)'); line(cur, 0, k, 2.6, '#ffb765');
      if (e2[2]) {
        spots.push([e2[0], e2[1], cur]);
        if (k > .96) { var wave = moving ? (clock % 1900) / 1900 : .4; c.strokeStyle = 'rgba(255,190,110,' + (1 - wave) * .9 + ')'; c.lineWidth = 2; c.beginPath(); c.arc(e2[0], e2[1], 6 + wave * 24, 0, 7); c.stroke(); }
        c.fillStyle = '#fff'; c.beginPath(); c.arc(e2[0], e2[1], 7, 0, 7); c.fill(); c.fillStyle = '#e8702f'; c.beginPath(); c.arc(e2[0], e2[1], 4.6, 0, 7); c.fill();
      }
      var s0 = at(cur, clamp(loop - .02, 0, 1)), s1 = at(cur, clamp(loop, .02, 1));
      if (s1[2] && loop < .985 && loop > .01) {
        c.save(); c.translate(s1[0], s1[1]); c.rotate(Math.atan2(s1[1] - s0[1], s1[0] - s0[0])); c.scale(small ? 1 : 1.25, small ? 1 : 1.25); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6;
        c.beginPath(); [[12, 0], [9, -1.8], [3, -2], [-3, -10], [-6, -10], [-3, -2], [-8, -1.6], [-10.5, -4.5], [-12.5, -4.5], [-11, 0], [-12.5, 4.5], [-10.5, 4.5], [-8, 1.6], [-3, 2], [-6, 10], [-3, 10], [3, 2], [9, 1.8]].forEach(function (z, i) { c[i ? 'lineTo' : 'moveTo'](z[0], z[1]); }); c.closePath(); c.fill(); c.restore();
      }
    }
    var h = pr(HOME); if (h[2]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(h[0], h[1], 4.5, 0, 7); c.fill(); }
    // labels: the chosen place first, then as many others as fit without touching
    var taken = [], free = function (b) { return taken.every(function (t) { return b[0] > t[0] + t[2] + 4 || b[0] + b[2] + 4 < t[0] || b[1] > t[1] + t[3] + 4 || b[1] + b[3] + 4 < t[1]; }); };
    var tag = function (p, e, main) {
      var size = main ? (small ? 17 : 20) : (small ? 12 : 13), font = main ? '900 ' + size + 'px Fraunces,Georgia,serif' : '600 ' + size + 'px Inter,system-ui,sans-serif';
      c.font = font; var w1 = c.measureText(p.n + ' ').width + 4; c.font = '700 ' + (main ? 14 : size) + 'px Inter,system-ui,sans-serif'; var w2 = c.measureText(p.price).width, w = w1 + w2 + (main ? 26 : 18), hh = main ? 36 : 24;
      var o = main ? 15 : 12, spotsFor = [[e[0] + o, e[1] - hh / 2], [e[0] - o - w, e[1] - hh / 2], [e[0] - w / 2, e[1] - hh - o], [e[0] - w / 2, e[1] + o]], b = null;
      if (p.side !== undefined) spotsFor.unshift(spotsFor[p.side]);
      for (var i = 0; i < spotsFor.length && !b; i++) { var z = spotsFor[i], t = [z[0], z[1], w, hh]; if (z[0] > (small ? 6 : W * .16) && z[0] + w < W - 6 && z[1] > 6 && z[1] + hh < H - 6 && free(t)) { b = t; if (i || p.side === undefined) p.side = p.side === undefined ? i : i ? i - 1 : p.side; } }
      if (b) { taken.push(b); p.b = b; } p.a += ((b ? 1 : 0) - p.a) * quick; if (p.a < .03 || !p.b) return;
      var x = p.b[0], y = p.b[1]; c.globalAlpha = p.a; c.fillStyle = main ? '#ffb765' : 'rgba(9,18,34,.82)'; pill(x, y, w, hh); c.textBaseline = 'middle';
      c.font = font; c.fillStyle = main ? '#1c1206' : '#fff'; c.fillText(p.n, x + (main ? 13 : 9), y + hh / 2 + 1); c.font = '700 ' + (main ? 14 : size) + 'px Inter,system-ui,sans-serif'; c.fillStyle = main ? '#4a2a08' : '#ffc988'; c.fillText(p.price, x + (main ? 13 : 9) + w1, y + hh / 2 + 1); c.globalAlpha = 1;
    };
    if (h[2]) taken.push([h[0] - 8, h[1] - 8, 16, 16]);
    if (cur && cur.g) { var e3 = pr(cur.v); taken.push([e3[0] - 9, e3[1] - 9, 18, 18]); if (e3[2] && (!fly || fly.k > .55)) tag(cur, e3, true); }
    if (h[2]) { c.font = '700 13px Inter,system-ui,sans-serif'; var wd = c.measureText('Delhi').width, hb = [h[0] - wd - 17, h[1] - 9, wd + 4, 18]; if (!free(hb)) hb[0] = h[0] + 13; if (free(hb)) { taken.push(hb); c.textBaseline = 'middle'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,16,30,.85)'; c.strokeText('Delhi', hb[0], h[1] + 1); c.fillStyle = '#fff'; c.fillText('Delhi', hb[0], h[1] + 1); } }
    var room = small ? 5 : 10;
    spots.filter(function (s) { return s[2] !== cur; }).sort(function (a, b) { return (b[2] === over) - (a[2] === over) || (b[2].a > .3) - (a[2].a > .3) || a[2].c - b[2].c; })
      .forEach(function (s) { var p = s[2], mid = Math.hypot(s[0] - mx, s[1] - my) < base * zoom * .93; if (p === over || (room > 0 && mid)) { tag(p, s, false); if (p.a > .03) room--; } else { p.a = 0; p.side = undefined; } });
    P.forEach(function (p) { if (!p.g) { p.a = 0; p.side = undefined; } });
  };

  // ---- Movement ----
  var arrive = 0, slow = 0, frames = 0;
  var tick = function (t) {
    raf = 0; if (!seen || !W) return;
    var real = last ? t - last : 16, dt = Math.min(60, real); last = t; if (moving) clock += dt;
    if (gl && size.k === 1 && frames < 90 && real < 300) { frames++; if (real > 30) slow++; if (slow > 30) { size.k = .6; size(); } }   // a slow phone gets a softer Earth, not a jerky one
    if (ready && ready < 1) ready = still ? 1 : Math.min(1, ready + dt / 700);
    if (fly) {
      fly.k = still ? 1 : Math.min(1, fly.k + dt / fly.ms); var e = ease(fly.k);
      rot = fly.r + fly.dr * e; tilt = fly.t + fly.dt * e; zoom = push * (fly.z + (fly.to - fly.z) * e - Math.sin(e * Math.PI) * fly.back);
      if (fly.k === 1) { fly = null; arrive = clock; next = clock + 4200; }
    } else if (!held && moving) {
      if (Math.abs(spin) > .02) { rot += spin * dt / 16; spin *= Math.pow(.95, dt / 16); } else rot -= dt * .0012;
      if (tour && clock > next && fit.length > 1) step();
    }
    draw(dt); if (moving || fly || held || (ready && ready < 1)) raf = requestAnimationFrame(tick); else { last = 0; settle(); }
  };
  var left = 0, settle = function () { if (left-- > 0) raf = requestAnimationFrame(tick); };   // when paused, a few more frames let labels finish
  var wake = function () { left = 24; if (!raf && seen) raf = requestAnimationFrame(tick); };
  var go = function (p) {   // turn so that Delhi and the place are both in view, closer for short trips
    var m = between(HOME, p.v, p.w, p.w > 1.6 ? .68 : .55), la = Math.asin(clamp(m[1], -1, 1)) / R, lo = Math.atan2(m[0], m[2]) / R;
    fly = { k: 0, ms: 1700 + p.w * 500, r: rot, dr: ((-lo - rot + 540) % 360 + 360) % 360 - 180, t: tilt, dt: clamp(la - 4, -32, 48) - tilt, z: zoom / push, to: clamp(1.42 - p.w * .38, 1, 1.32), back: Math.min(.12, p.w * .05) }; spin = 0;
  };
  var step = function () {
    order = order.filter(function (p) { return fit.indexOf(p) > -1 && p.s !== on; }); if (!order.length) order = fit.filter(function (p) { return p.s !== on; }).sort(function () { return Math.random() - .5; });
    pick(order.shift().s, true); if (order[0]) new Image().src = order[0].i;
  };
  var label = function () { var b = $('gbTour'); b.innerHTML = moving && tour ? '<i class="ps"></i>Pause' : '<i class="pl"></i>Take the tour'; };
  var hands = function () { tour = false; label(); };   // the visitor took over

  var card = function () {
    var d = find(on), e = $('gbCard'), now = ''; if (!d) return;
    try { now = new Date().toLocaleTimeString('en-IN', { timeZone: d.tz, hour: 'numeric', minute: '2-digit' }) + ' there now · '; } catch (x) { now = ''; }
    e.href = '/destinations/' + d.s + '.html'; e.setAttribute('data-dest', d.s);
    e.innerHTML = '<img src="' + esc(d.i) + '" alt="" width="640" height="400"><span class="gb-in"><b><img src="' + esc(d.f) + '" alt="" width="24" height="18">' + esc(d.n) + '</b><span>from ' + inr(d.c) + ' for 5 days</span><small>' + esc(now) + d.km.toLocaleString('en-IN') + ' km from Delhi</small><span class="vt ' + esc(d.v0) + '">' + esc(d.vl) + '</span><em>Read the guide →</em></span>';
  };
  var pick = function (s, turn) { on = s; card(); $('gbPlace').value = s; if (turn) go(find(s)); wake(); };
  var budget = function () {
    var b = +$('gbBudget').value; $('gbOut').textContent = inr(b); $('gbBudget').setAttribute('aria-valuetext', inr(b));
    fit = P.filter(function (d) { return d.c <= b; });
    $('gbCount').innerHTML = '<b>' + fit.length + ' of our ' + P.length + ' places</b> fit';
    $('gbPlace').innerHTML = fit.slice().sort(function (x, y) { return x.n.localeCompare(y.n); }).map(function (d) { return '<option value="' + esc(d.s) + '">' + esc(d.n) + ', ' + inr(d.c) + '</option>'; }).join('');
    var ok = fit.some(function (d) { return d.s === on; });
    if (ok) pick(on); else if (fit.length) pick(fit.slice().sort(function (x, y) { return y.c - x.c; })[0].s, true);
  };
  var ga = function (what) { if (window.gtag) window.gtag('event', 'globe_use', { action: what, destination: on }); };
  P.forEach(function (p) { p.price = p.c >= 1e5 ? '₹' + (p.c / 1e5).toFixed(1).replace('.0', '') + ' lakh' : '₹' + (p.c / 1e3).toFixed(1).replace('.0', '') + 'k'; });

  $('gbBudget').addEventListener('input', function () { hands(); budget(); });
  $('gbBudget').addEventListener('change', function () { ga('budget'); });
  $('gbPlace').addEventListener('change', function () { hands(); pick(this.value, true); ga('list'); });
  $('gbCard').addEventListener('click', function () { ga('guide'); });
  $('gbTour').addEventListener('click', function () { if (moving && tour) { moving = tour = false; } else { moving = tour = true; step(); } label(); ga('tour'); wake(); });
  [['gbIn', 1.25], ['gbOutz', .8]].forEach(function (z) { $(z[0]).addEventListener('click', function () { hands(); fly = null; var was = push; push = clamp(push * z[1], .8, 2.4); zoom *= push / was; wake(); }); });
  var from = null, near = function (e, m) { var b = null, r = cv.getBoundingClientRect(); spots.forEach(function (s) { var d = Math.hypot(s[0] - e.clientX + r.left, s[1] - e.clientY + r.top), t = s[2].a > .5 && s[2].b, x = e.clientX - r.left, y = e.clientY - r.top; if (t && x > t[0] && x < t[0] + t[2] && y > t[1] && y < t[1] + t[3]) d = 1; if (d < m) { m = d; b = s[2]; } }); return b; };
  cv.addEventListener('pointerdown', function (e) { from = [e.clientX, e.clientY, 0]; held = true; spin = 0; cv.style.cursor = 'grabbing'; wake(); });
  cv.addEventListener('pointermove', function (e) {
    if (!from) { var o = e.pointerType === 'mouse' ? near(e, 16) : null; if (o !== over) { over = o; wake(); } cv.style.cursor = o ? 'pointer' : 'grab'; return; }
    var dx = e.clientX - from[0], dy = e.clientY - from[1], k = 50 / (base * zoom); from = [e.clientX, e.clientY, from[2] + Math.abs(dx) + Math.abs(dy)];
    if (from[2] < 6) return; if (tour) hands(); fly = null;
    rot += dx * k; spin = still ? 0 : clamp(dx * k * .5, -3, 3); if (e.pointerType === 'mouse') tilt = clamp(tilt + dy * k, -55, 65); wake();
  });
  var end = function (e) { if (from && from[2] < 6 && e.type === 'pointerup') { var p = near(e, 26); if (p) { hands(); pick(p.s, true); ga('globe'); } } from = null; held = false; if (e.type === 'pointerleave') over = null; wake(); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { cv.addEventListener(k, end); });

  size(); budget(); label(); go(find(on)); sec.classList.add('on');
  window.addEventListener('resize', function () { size(); wake(); });
  if (document.fonts && document.fonts.load) document.fonts.load('900 19px Fraunces').then(wake, function () {});
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; last = 0; wake(); }).observe(cv); else { seen = true; wake(); }
})();
