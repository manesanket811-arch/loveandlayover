/* Videos page: "start here" list that plays in the big player, topic rows, and the library */
(function () {
  'use strict';
  var PAGE = 12;   // same as scripts/build-videos-index.cjs
  var track = function (name, data) { if (window.gtag) window.gtag('event', name, data); };
  var all = function (sel, box) { return [].slice.call((box || document).querySelectorAll(sel)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Player list ----------
  var player = document.querySelector('.vs .lite[data-yt]'), list = document.querySelector('.vs-list');
  if (player && list) {
    var now = document.querySelector('[data-now]'), link = document.querySelector('[data-now-link]');
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-play]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   // open in a new tab still works
      e.preventDefault();
      var id = a.getAttribute('data-play'), title = a.querySelector('b').textContent, frame = player.querySelector('iframe');
      all('a[data-play]', list).forEach(function (x) { if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
      now.textContent = title; link.href = a.getAttribute('href');
      player.setAttribute('data-yt', id); player.setAttribute('aria-label', 'Play video: ' + title);
      if (frame) { frame.title = title; frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1'; }
      else player.click();   // site.js starts the player
      var top = player.getBoundingClientRect().top;
      if (top < 60) window.scrollTo({ top: window.pageYOffset + top - 80, behavior: calm ? 'auto' : 'smooth' });
      track('videos_start_list', { video_id: id });
    });
  }

  // ---------- Topic rows: arrows, only when there is more to see ----------
  all('.vt').forEach(function (box) {
    var row = box.querySelector('.vt-row'), nav = box.querySelector('.vt-nav'), btns = all('button', nav);
    var update = function () {
      var max = row.scrollWidth - row.clientWidth;
      nav.hidden = max < 8;
      btns[0].disabled = row.scrollLeft < 8; btns[1].disabled = row.scrollLeft > max - 8;
    };
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      row.scrollBy({ left: +b.getAttribute('data-dir') * row.clientWidth * .85, behavior: calm ? 'auto' : 'smooth' });
    });
    row.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); update();
  });

  // ---------- Library: search, topic and "Show more" ----------
  var box = document.querySelector('[data-vfind]'); if (!box) return;
  var libs = all('[data-vlib]').map(function (el) { return { el: el, cards: all('[data-topic]', el), more: el.querySelector('[data-vmore]'), limit: PAGE }; });
  var empty = document.querySelector('[data-vempty]'), q = box.querySelector('[data-vq]'), topic = 'all', timer;
  var run = function () {
    var words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), total = 0;
    libs.forEach(function (lib) {
      var hits = 0;
      lib.cards.forEach(function (c) {
        var ok = (topic === 'all' || c.getAttribute('data-topic') === topic) && words.every(function (w) { return c.getAttribute('data-q').indexOf(w) > -1; });
        if (ok) hits++;
        c.hidden = !ok || hits > lib.limit;
        if (!c.hidden) { c.classList.remove('m-rv'); c.classList.add('m-in'); }
      });
      lib.el.hidden = !hits; lib.el.querySelector('[data-vcount]').textContent = hits; lib.more.hidden = hits <= lib.limit; total += hits;
    });
    empty.hidden = total > 0;
  };
  var reset = function () { libs.forEach(function (l) { l.limit = PAGE; }); run(); };
  var choose = function (t) {
    topic = t;
    all('button[data-t]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === t ? 'true' : 'false'); });
    var on = box.querySelector('button[aria-pressed="true"]'), chips = on.parentNode;
    chips.scrollLeft += on.getBoundingClientRect().left - chips.getBoundingClientRect().left - 16;   // keep the chosen chip in view on phones
    reset(); track('videos_filter', { topic: t });
  };
  box.addEventListener('click', function (e) { var b = e.target.closest('button[data-t]'); if (b) choose(b.getAttribute('data-t')); });
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { reset(); if (q.value.length > 2) track('videos_search', { q: q.value.slice(0, 40) }); }, 150); });
  libs.forEach(function (lib) {
    lib.more.addEventListener('click', function () {
      var next = lib.cards.filter(function (c) { return !c.hidden; }).length;
      lib.limit += PAGE * 2; run();
      var seen = lib.cards.filter(function (c) { return !c.hidden; }); if (seen[next]) seen[next].focus({ preventScroll: true });
    });
  });
  all('a[data-show]').forEach(function (a) { a.addEventListener('click', function () { q.value = ''; choose(a.getAttribute('data-show')); }); });
})();
