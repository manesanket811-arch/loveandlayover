/**
 * Shareable result cards for the site's tools (layover planner, trip cost and
 * salary calculators). Draws a 1080×1350 branded image of the visitor's result
 * (Instagram portrait size, also fine for WhatsApp) and either opens the phone's
 * share sheet with the image or downloads it.
 *
 * Usage on a page:
 *   <script src="/js/share-card.js" defer></script>
 *   LLShareCard.attach(buttonElement, function () {
 *     return { kicker: 'My layover plan', title: 'Go into the city', big: '8 hours at Changi',
 *              lines: [['10:15 am', 'MRT into the city'], ...], url: 'loveandlayover.in/changi-layover-planner',
 *              file: 'layover-plan', text: 'Message for the share sheet', event: 'layover_plan' };
 *   });
 */
(function () {
  'use strict';
  var W = 1080, H = 1350, PAD = 84;
  var NAVY = '#0a1628', ORANGE = '#f0a559', MUTED = 'rgba(255,255,255,.72)';

  function wrap(ctx, text, maxW) {
    var words = String(text).split(/\s+/), out = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    });
    if (line) out.push(line);
    return out;
  }

  function fit(ctx, text, maxW, size, weight, family, maxLines) {
    // Shrink the font until the text fits in maxLines
    for (var s = size; s > 28; s -= 4) {
      ctx.font = weight + ' ' + s + 'px ' + family;
      var lines = wrap(ctx, text, maxW);
      if (lines.length <= maxLines) return { lines: lines, size: s };
    }
    ctx.font = weight + ' 28px ' + family;
    return { lines: wrap(ctx, text, maxW).slice(0, maxLines), size: 28 };
  }

  function draw(d) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var serif = '"Fraunces", Georgia, serif', sans = '"Inter", "Segoe UI", Arial, sans-serif';

    // Background: navy with a warm glow
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W - 120, 140, 10, W - 120, 140, 620);
    g.addColorStop(0, 'rgba(212,105,29,.55)'); g.addColorStop(1, 'rgba(212,105,29,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    var y = PAD + 20;
    // Brand
    ctx.fillStyle = '#fff'; ctx.font = '800 40px ' + serif; ctx.textBaseline = 'top';
    ctx.fillText('Love & Layovers', PAD, y);
    y += 96;

    // Kicker
    ctx.fillStyle = ORANGE; ctx.font = '800 30px ' + sans;
    ctx.fillText(String(d.kicker || '').toUpperCase(), PAD, y);
    y += 58;

    // Title (verdict)
    var t = fit(ctx, d.title || '', W - PAD * 2, 84, '900', serif, 3);
    ctx.fillStyle = '#fff';
    t.lines.forEach(function (l) { ctx.font = '900 ' + t.size + 'px ' + serif; ctx.fillText(l, PAD, y); y += t.size * 1.12; });
    y += 18;

    // Big figure / subtitle
    if (d.big) {
      var b = fit(ctx, d.big, W - PAD * 2, 46, '700', sans, 2);
      ctx.fillStyle = ORANGE;
      b.lines.forEach(function (l) { ctx.font = '700 ' + b.size + 'px ' + sans; ctx.fillText(l, PAD, y); y += b.size * 1.25; });
      y += 22;
    }

    // Rows
    var rows = (d.lines || []).slice(0, 8), footTop = H - PAD - 120;
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    for (var i = 0; i < rows.length && y < footTop - 70; i++) {
      ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
      y += 22;
      var label = String(rows[i][0] || ''), value = String(rows[i][1] || '');
      ctx.font = '800 32px ' + sans; ctx.fillStyle = ORANGE;
      var lw = label ? Math.min(ctx.measureText(label).width, 300) : 0;
      if (label) ctx.fillText(label, PAD, y, 300);
      ctx.font = '600 32px ' + sans; ctx.fillStyle = '#fff';
      var vx = PAD + (label ? Math.max(lw, 170) + 28 : 0);
      var vl = wrap(ctx, value, W - PAD - vx).slice(0, 2);
      vl.forEach(function (l, k) { ctx.fillText(l, vx, y + k * 40); });
      y += Math.max(1, vl.length) * 40 + 18;
    }

    // Footer
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    ctx.fillRect(PAD, footTop, W - PAD * 2, 2);
    ctx.fillStyle = MUTED; ctx.font = '600 30px ' + sans;
    ctx.fillText('Make yours free at', PAD, footTop + 30);
    ctx.fillStyle = '#fff'; ctx.font = '800 36px ' + sans;
    ctx.fillText(d.url || 'loveandlayover.in', PAD, footTop + 74, W - PAD * 2);
    ctx.fillStyle = MUTED; ctx.font = '600 26px ' + sans; ctx.textAlign = 'right';
    ctx.fillText('@loveandlayover', W - PAD, footTop + 32);
    ctx.textAlign = 'left';
    return c;
  }

  function toBlob(canvas) {
    return new Promise(function (res) {
      if (canvas.toBlob) canvas.toBlob(res, 'image/png');
      else res(null);
    });
  }

  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function attach(btn, getData) {
    if (!btn || !document.createElement('canvas').getContext) { if (btn) btn.hidden = true; return; }
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var d = getData();
      btn.disabled = true; btn.textContent = 'Making your image…';
      var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      ready.then(function () { return toBlob(draw(d)); }).then(function (blob) {
        if (!blob) throw new Error('no image');
        var name = (d.file || 'love-and-layovers') + '.png';
        var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
        var how = 'download';
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          how = 'share';
          return navigator.share({ files: [file], text: d.text || '' }).catch(function () {}).then(function () { return how; });
        }
        download(blob, name);
        return how;
      }).then(function (how) {
        if (window.gtag) window.gtag('event', 'share_image', { tool: d.event || d.file, method: how });
        btn.textContent = how === 'share' ? label : 'Image saved ✓';
      }).catch(function () {
        btn.textContent = 'Couldn’t make the image';
      }).then(function () {
        btn.disabled = false;
        setTimeout(function () { btn.textContent = label; }, 2500);
      });
    });
  }

  window.LLShareCard = { attach: attach, draw: draw };
})();
