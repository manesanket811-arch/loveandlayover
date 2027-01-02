/**
 * Site-wide behaviour for every page:
 * header shadow, mobile menu, scroll reveal, footer year.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Header shadow on scroll
  var hdr = document.getElementById('hdr');
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Mobile menu
  var btn = document.getElementById('menuBtn');
  var nav = document.getElementById('siteNav');
  if (btn && nav) {
  var setMenu = function (open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });
  }

  // Scroll reveal
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // Count WhatsApp chats started from the site
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (a && window.gtag) window.gtag('event', 'whatsapp_click', { page_path: location.pathname });
  });

  // Count clicks on partner links: Klook (which product), Wise, and any other link marked sponsored (evisas.com)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-klook], a[data-partner], a[rel~="sponsored"]');
    if (!a || !window.gtag) return;
    var partner = a.getAttribute('data-partner') || (a.hasAttribute('data-klook') ? 'klook' : a.hostname.replace(/^www\./, '').split('.')[0]);
    window.gtag('event', 'affiliate_click', { partner: partner, affiliate_item: a.getAttribute('data-klook') || partner, page_path: location.pathname });
  });

  // Count taps on the "Next step" card inside a guide
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.next-step');
    if (a && window.gtag) window.gtag('event', 'next_step_click', { to: a.getAttribute('href'), page_path: location.pathname });
  });

  // ---------- Reading history (issue #60) ----------
  // Remembers the last guides, tools and videos read on this device (browser only, never sent anywhere),
  // so the homepage can say "Welcome back: continue reading" and put the visitor's topic first.
  (function () {
    var p = location.pathname;
    if (!/^\/(blog|destinations|videos)\/[^/]+\.html$/.test(p) && !/(calculator|planner|checker|finder)\.html$/.test(p)) return;
    var hdr = document.querySelector('header.hdr');
    var j = hdr ? hdr.getAttribute('data-journey') || '' : '';
    var h1 = document.querySelector('main h1');
    var t = ((h1 && h1.textContent) || document.title.replace(/\s*[|·–-]\s*Love.*$/, '')).replace(/\s+/g, ' ').trim().slice(0, 90);
    var H = [], item;
    try { H = JSON.parse(localStorage.getItem('ll-history') || '[]'); } catch (e) { return; }
    if (!Array.isArray(H)) H = [];
    var old = H.filter(function (x) { return x && x.u === p; })[0];
    item = { u: p, t: t, j: j, ts: Date.now(), pc: old ? old.pc || 0 : 0 };
    H = [item].concat(H.filter(function (x) { return x && x.u !== p; })).slice(0, 8);
    var save = function () { try { localStorage.setItem('ll-history', JSON.stringify(H)); } catch (e) {} };
    save();
    var tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false;
        var d = document.documentElement, max = d.scrollHeight - innerHeight;
        var pc = max > 0 ? Math.min(1, scrollY / max) : 1;
        if (pc > item.pc + 0.02) item.pc = Math.round(pc * 100) / 100;
      });
    }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
  })();

  // ---------- Dark mode toggle (issue #57) ----------
  var themeBtn = document.getElementById('themeBtn');
  var setThemeUi = function () {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (themeBtn) { themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false'); themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); }
  };
  setThemeUi();
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('ll-theme', next); } catch (e) {}
    setThemeUi();
    if (window.gtag) window.gtag('event', 'theme_toggle', { theme: next });
  });
  // Follow the device setting live, until the visitor picks a theme themselves
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var onMq = function (e) { var saved = null; try { saved = localStorage.getItem('ll-theme'); } catch (x) {} if (saved) return; document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light'); setThemeUi(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
  }

  // ---------- Reading progress bar (posts and guides) and back-to-top button ----------
  var article = document.querySelector('.post-layout, .article-wrapper, .article-content, .days, .day-box');
  var tall = function () { return document.documentElement.scrollHeight > window.innerHeight * 3; };
  if (article) {
    var bar = document.createElement('div');
    bar.className = 'read-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var plane = document.createElement('div');
    plane.className = 'read-plane'; plane.setAttribute('aria-hidden', 'true');
    plane.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 12c0-.8-.7-1.4-1.5-1.4h-5.2L10 3.5H8l2.4 7.1H5.3L3.6 8.4H2l1 3.6-1 3.6h1.6l1.7-2.2h5.1L8 20.5h2l4.8-7.1H20c.8 0 1.5-.6 1.5-1.4z"/></svg>';
    document.body.appendChild(plane);
  }
  var topBtn = document.createElement('button');
  topBtn.type = 'button'; topBtn.className = 'to-top'; topBtn.setAttribute('aria-label', 'Back to top');
  topBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  topBtn.addEventListener('click', function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    var skip = document.querySelector('.skip-link'); if (skip) skip.focus({ preventScroll: true });
  });
  document.body.appendChild(topBtn);
  if (document.querySelector('.action-bar')) topBtn.classList.add('above-bar');

  // ---------- Chat helper button (issue #124). The panel, its styles and its questions load on the first click. ----------
  var chatBtn = document.createElement('button'), chatHi = document.documentElement.lang === 'hi', chatFiles;
  chatBtn.type = 'button'; chatBtn.className = 'll-chat-btn' + (document.querySelector('.action-bar') ? ' above-bar' : '');
  chatBtn.setAttribute('aria-label', chatHi ? 'मुझसे कुछ भी पूछें' : 'Ask me anything'); chatBtn.setAttribute('aria-expanded', 'false'); chatBtn.setAttribute('aria-haspopup', 'dialog');
  // Two faces: a chat bubble with moving dots, and a plane that takes its place on hover
  chatBtn.innerHTML = '<span class="cb-ico" aria-hidden="true"><svg class="cb-chat" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.3a8 8 0 0 1-11.7 7.1L3.8 20.2l1.7-4.9a8 8 0 1 1 15-4z"/><g fill="currentColor" stroke="none"><circle cx="8.9" cy="11.4" r="1.25"/><circle cx="12.5" cy="11.4" r="1.25"/><circle cx="16.1" cy="11.4" r="1.25"/></g></svg>' +
    '<svg class="cb-plane" width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg></span>' +
    '<span class="cb-txt">' + (chatHi ? 'मुझसे कुछ भी पूछें' : 'Ask me anything') + '</span>';
  chatBtn.addEventListener('click', function () {
    if (!chatFiles) chatFiles = Promise.all([
      new Promise(function (ok, no) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/chat.css?v=2'; l.onload = ok; l.onerror = no; document.head.appendChild(l); }),
      new Promise(function (ok, no) { var c = document.createElement('script'); c.src = '/js/chat.js?v=3'; c.onload = ok; c.onerror = no; document.head.appendChild(c); })
    ]);
    chatFiles.then(function () { window.LLChat.open(chatBtn); }).catch(function () { chatFiles = null; location.href = '/ask-us.html'; });
  });
  document.body.appendChild(chatBtn); root.classList.add('ll-has-chat');
  var ticking = false;
  var onScrollUi = function () {
    ticking = false;
    var doc = document.documentElement, max = doc.scrollHeight - window.innerHeight;
    var pr = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    if (bar) { bar.style.transform = 'scaleX(' + pr + ')'; plane.style.transform = 'translateX(' + Math.round(pr * (doc.clientWidth - 20)) + 'px)'; plane.classList.toggle('on', pr > 0.01); }
    chatBtn.classList.toggle('mini', window.scrollY > 160);   // phones: icon only once you scroll
    topBtn.classList.toggle('show', tall() && window.scrollY > window.innerHeight * 1.5);
  };
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScrollUi); } }, { passive: true });
  onScrollUi();

  // ---------- Site search ----------
  // The header button opens an overlay; /search-index.json is fetched the first time.
  // Shortcuts: "/" or Ctrl/Cmd+K to open, arrows to move, Enter to open, Esc to close.
  var sBtn = document.getElementById('searchBtn');
  if (sBtn) {
    var sIndex = null, sLoading = null, sBox, sInput, sBody, sItems = [], sActive = -1, sTimer, sLogged = '';
    var SUGGEST = ['Singapore visa', 'Universal Studios', 'Trip cost', 'Honeymoon', 'December', 'Japan', 'Bali', 'Malaysia', 'Vegetarian food', 'Dubai'];
    // Words people type that mean something else on our pages
    var ALIAS = { sg: 'singapore', uss: 'universal studios', kl: 'kuala lumpur', jb: 'johor', hk: 'hong kong', usj: 'universal studios japan', veg: 'vegetarian', cheap: 'budget', plan: 'itinerary', flight: 'flights', korea: 'south korea', uae: 'dubai', bkk: 'bangkok' };
    var norm = function (t) { return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ''); };
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

    var load = function () {
      if (sIndex) return Promise.resolve(sIndex);
      if (!sLoading) sLoading = fetch('/search-index.json').then(function (r) { return r.json(); }).then(function (d) {
        sIndex = d.map(function (p) { p._t = norm(p.t); p._h = norm(p.h); p._d = norm(p.d); p._b = norm(p.b); return p; });
        return sIndex;
      });
      return sLoading;
    };

    var build = function () {
      sBox = document.createElement('div');
      sBox.className = 'll-search';
      sBox.setAttribute('role', 'dialog'); sBox.setAttribute('aria-modal', 'true'); sBox.setAttribute('aria-label', 'Search');
      sBox.innerHTML = '<div class="s-panel"><div class="s-bar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>' +
        '<input class="s-input" type="search" placeholder="Search guides, visas, costs, videos…" aria-label="Search the site" autocomplete="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-expanded="true" aria-controls="sResults">' +
        '<button class="s-close" type="button" aria-label="Close search">Esc</button></div><div class="s-body" id="sResults"></div>' +
        '<div class="s-foot">Not sure where to go? Try our <a href="/trip-finder.html">trip finder quiz</a>.</div></div>';
      document.body.appendChild(sBox);
      sInput = sBox.querySelector('.s-input'); sBody = sBox.querySelector('.s-body');
      sBox.addEventListener('click', function (e) {
        if (e.target === sBox || e.target.closest('.s-close')) close();
        var chip = e.target.closest('.s-chip');
        if (chip) { sInput.value = chip.textContent; run(); sInput.focus(); }
        var a = e.target.closest('a.s-item');
        if (a) log('search_select', a.getAttribute('href'));
      });
      sInput.addEventListener('input', function () { clearTimeout(sTimer); sTimer = setTimeout(run, 80); });
      sInput.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); }
        else if (e.key === 'Enter') { var a = sItems[sActive >= 0 ? sActive : 0]; if (a) { log('search_select', a.getAttribute('href')); location.href = a.getAttribute('href'); } }
      });
    };

    var log = function (name, href) {
      var q = (sInput && sInput.value || '').trim();
      if (!window.gtag || q.length < 2) return;
      if (name === 'search' && q === sLogged) return;
      if (name === 'search') sLogged = q;
      window.gtag('event', name, name === 'search' ? { search_term: q } : { search_term: q, link_url: href });
    };

    var suggestions = function () {
      sBody.innerHTML = '<p class="s-label">Popular searches</p><div class="s-chips">' + SUGGEST.map(function (t) { return '<button type="button" class="s-chip">' + esc(t) + '</button>'; }).join('') + '</div>';
      sItems = []; sActive = -1;
    };

    var score = function (p, words) {
      var total = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], s = 0, re = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (re.test(p._t)) s += 12; else if (p._t.indexOf(w) !== -1) s += 6;
        if (re.test(p._h)) s += 5;
        if (re.test(p._d)) s += 4;
        if (re.test(p._b)) s += 2; else if (p._b.indexOf(w) !== -1) s += 1;
        if (!s) return 0;           // every word must match somewhere
        total += s;
      }
      return total + ({ Guide: 3, Tool: 3, Post: 2, Page: 0, Video: 1 }[p.y] || 0);
    };

    var snippet = function (p, words) {
      var src = p.d || p.b, lower = norm(src), at = -1;
      for (var i = 0; i < words.length && at < 0; i++) at = lower.indexOf(words[i]);
      var start = at > 60 ? at - 50 : 0, out = (start ? '…' : '') + src.slice(start, start + 170);
      out = esc(out);
      words.forEach(function (w) { if (w.length > 1) out = out.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); });
      return out;
    };

    var run = function () {
      var q = norm(sInput.value).trim();
      if (!q) return suggestions();
      load().then(function (idx) {
        var words = q.split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return ALIAS[w] || w; }).join(' ').split(' ').filter(Boolean);
        var hits = idx.map(function (p) { return [score(p, words), p]; }).filter(function (x) { return x[0] > 0; })
          .sort(function (a, b) { return b[0] - a[0]; }).slice(0, 12);
        if (!hits.length) {
          sBody.innerHTML = '<p class="s-empty">No results for “' + esc(sInput.value.trim()) + '”. Try a country, like <b>Singapore</b> or <b>Japan</b>, or take our <a href="/trip-finder.html">trip finder quiz</a>.</p>';
          sItems = []; sActive = -1;
        } else {
          sBody.innerHTML = '<ul class="s-list">' + hits.map(function (x) {
            var p = x[1];
            return '<li><a class="s-item" href="' + esc(p.u) + '"><span class="s-thumb"' + (p.i ? ' style="background-image:url(\'' + esc(p.i) + '\')"' : '') + '></span>' +
              '<span class="s-text"><span class="s-title">' + esc(p.t) + '</span><span class="s-snip">' + snippet(p, words) + '</span></span><span class="s-type">' + esc(p.y) + '</span></a></li>';
          }).join('') + '</ul>';
          sItems = [].slice.call(sBody.querySelectorAll('a.s-item')); sActive = -1;
        }
        clearTimeout(sTimer); sTimer = setTimeout(function () { log('search'); }, 1200);
      }).catch(function () { sBody.innerHTML = '<p class="s-empty">Search is unavailable right now. Browse our <a href="/destinations/">guides</a> or <a href="/blog.html">blog</a>.</p>'; });
    };

    var move = function (d) {
      if (!sItems.length) return;
      if (sActive >= 0) sItems[sActive].classList.remove('active');
      sActive = (sActive + d + sItems.length) % sItems.length;
      sItems[sActive].classList.add('active'); sItems[sActive].scrollIntoView({ block: 'nearest' });
    };

    var open = function () {
      if (!sBox) build();
      sBox.classList.add('open'); root.classList.add('ll-search-open');
      sBtn.setAttribute('aria-expanded', 'true');
      if (!sInput.value) suggestions(); else run();
      setTimeout(function () { sInput.focus(); }, 30);
      load();
    };
    var close = function () {
      if (!sBox) return;
      log('search');
      sBox.classList.remove('open'); root.classList.remove('ll-search-open');
      sBtn.setAttribute('aria-expanded', 'false'); sBtn.focus();
    };

    sBtn.addEventListener('click', open);
    document.addEventListener('keydown', function (e) {
      var typing = /^(input|textarea|select)$/i.test((e.target.tagName || '')) || e.target.isContentEditable;
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) { e.preventDefault(); open(); }
      else if (e.key === 'Escape' && sBox && sBox.classList.contains('open')) close();
    });
  }
})();

/* ============================================================
 * Motion kit: living header, staggered scroll reveals, card tilt, magnetic
 * buttons, counting stats, partner logo marquee and image fade-in.
 * Skipped entirely for visitors who prefer reduced motion.
 * ============================================================ */
(function () {
  'use strict';
  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var fine = mq('(hover: hover) and (pointer: fine)');
  var root = document.documentElement;

  // Living header: compact after 80px; hides when scrolling down, returns when scrolling up
  var hdr = document.getElementById('hdr');
  if (hdr) {
    var last = window.scrollY, ticking = false;
    var update = function () {
      var y = window.scrollY, nav = document.getElementById('siteNav');
      hdr.classList.toggle('compact', y > 80);
      var busy = (nav && nav.classList.contains('open')) || root.classList.contains('ll-search-open') || hdr.contains(document.activeElement);
      if (!reduce && !busy && y > 480 && y > last + 6) hdr.classList.add('hide');
      else if (y < last - 6 || y < 480 || busy) hdr.classList.remove('hide');
      last = y; ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // Images fade in once loaded (only ones still loading, so nothing visible blinks)
  [].forEach.call(document.querySelectorAll('main img[loading="lazy"]'), function (img) {
    if (img.complete) return;
    img.classList.add('m-fade');
    var done = function () { img.classList.add('loaded'); };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });

  // "Updated today" / "Today" on fresh news (Singapore time), with a live dot
  (function () {
    var sg = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
    var yd = new Date(Date.now() + 8 * 3600e3 - 864e5).toISOString().slice(0, 10);
    [].forEach.call(document.querySelectorAll('.nitem time[datetime], .nlead time[datetime], .hn time[datetime], .brief-head time[datetime]'), function (t) {
      var d = t.getAttribute('datetime').slice(0, 10), upd = /^Updated/i.test(t.textContent.trim());
      if (d === sg) { t.textContent = upd ? 'Updated today' : 'Today'; t.classList.add('fresh'); }
      else if (d === yd) t.textContent = upd ? 'Updated yesterday' : 'Yesterday';
    });
  })();

  if (reduce) return;

  // Number tweening: animates every number inside a piece of text (keeps commas, decimals, ranges)
  var NUM = /\d[\d,]*(?:\.\d+)?/g;
  var tween = function (el, fromText, toText, ms) {
    var to = toText.match(NUM) || [], from = (fromText.match(NUM) || []).map(function (n) { return parseFloat(n.replace(/,/g, '')); });
    if (!to.length) { el.textContent = toText; return; }
    var ends = to.map(function (n) { return { v: parseFloat(n.replace(/,/g, '')), dec: (n.split('.')[1] || '').length, comma: n.indexOf(',') > -1 }; });
    var t0 = performance.now(), run = el._run = (el._run || 0) + 1; el.classList.add('m-roll'); el._rolling = true;
    (function step(t) {
      if (el._run !== run) return;   // a newer result has taken over
      var k = Math.max(0, Math.min((t - t0) / ms, 1)), e = 1 - Math.pow(1 - k, 3), i = 0;
      el.textContent = el._shown = k < 1 ? toText.replace(NUM, function () {
        var end = ends[i], start = from[i] != null ? from[i] : 0; i++;
        var v = start + (end.v - start) * e, s = end.dec ? v.toFixed(end.dec) : String(Math.round(v));
        return end.comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s;
      }) : toText;
      if (k < 1) requestAnimationFrame(step); else el._rolling = false;
    })(t0);
  };

  // Cost figures count up when they come into view
  if ('IntersectionObserver' in window) {
    var costs = [].filter.call(document.querySelectorAll('.cost-card b, .day-foot .cost'), function (el) { return /\d/.test(el.textContent); });
    var kio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { kio.unobserve(en.target); var txt = en.target.textContent; tween(en.target, '', txt, 1100); } });
    }, { threshold: 0.6 });
    costs.forEach(function (el) { kio.observe(el); });
  }

  // Calculator results roll to their new value as you type
  [].forEach.call(document.querySelectorAll('.r b.big, [data-roll]'), function (el) {
    // Rolling writes plain text into the element, which would delete any child elements (such as the
    // salary-by-job page's <span id="mid">), so only elements that hold plain text roll.
    if (el.children.length) return;
    var last = el.textContent;
    new MutationObserver(function () {
      var now = el.textContent;
      if (el._rolling) {
        if (now === el._shown) return;   // our own animation frame
        last = el._shown; el._run++; el._rolling = false;   // the calculator wrote a new result: start again from here
      }
      if (now !== last && /\d/.test(now) && /\d/.test(last)) { var prev = last; last = now; tween(el, prev, now, 450); }
      else last = now;
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  // Article and guide headers: slow zoom on the header photo
  [].forEach.call(document.querySelectorAll('.post-hero'), function (h) {
    if (!h.style.backgroundImage || h.querySelector('.ph-bg')) return;
    var bg = document.createElement('div'); bg.className = 'ph-bg'; bg.setAttribute('aria-hidden', 'true');
    bg.style.backgroundImage = h.style.backgroundImage;
    h.insertBefore(bg, h.firstChild); h.classList.add('kb');
  });

  // Guide itineraries: timeline line draws down the days as you scroll
  var tls = [].slice.call(document.querySelectorAll('.days'));
  if (tls.length) {
    tls.forEach(function (d) { d.classList.add('tl'); });
    var tlTick = false;
    var tlRun = function () {
      var mark = window.innerHeight * 0.62;
      tls.forEach(function (d) {
        var r = d.getBoundingClientRect(); if (!r.height) return;
        d.style.setProperty('--tl', Math.max(0, Math.min(1, (mark - r.top) / r.height)).toFixed(3));
        [].forEach.call(d.children, function (day) { if (day.classList.contains('day')) day.classList.toggle('passed', day.getBoundingClientRect().top + 26 < mark); });
      });
      tlTick = false;
    };
    window.addEventListener('scroll', function () { if (!tlTick) { tlTick = true; requestAnimationFrame(tlRun); } }, { passive: true });
    document.addEventListener('click', function (e) { if (e.target.closest('.plan-tabs')) setTimeout(tlRun, 60); });
    tlRun();
  }

  // Partner brands: turn a grid into two rows gliding in opposite directions
  // (homepage logo wall and the About page partner cards). Pauses on hover.
  [['.logo-wall', '.logo-tile', '.logo-more', 7], ['.partners', '.partner', null, 9]].forEach(function (cfg) {
    var wall = document.querySelector(cfg[0]);
    if (!wall) return;
    var items = [].slice.call(wall.querySelectorAll(cfg[1])), more = cfg[2] && wall.querySelector(cfg[2]);
    if (items.length < 4) return;
    var half = Math.ceil(items.length / 2), box = document.createElement('div');
    box.className = 'logo-marquee';
    [items.slice(0, half), items.slice(half)].forEach(function (set, r) {
      var row = document.createElement('div'), track = document.createElement('div');
      row.className = 'lm-row' + (r ? ' rev' : ''); track.className = 'lm-track';
      track.style.setProperty('--lm-dur', (set.length * cfg[3]) + 's');
      set.concat(set.map(function (t) { var c = t.cloneNode(true); c.setAttribute('aria-hidden', 'true'); return c; })).forEach(function (t) { track.appendChild(t); });
      row.appendChild(track); box.appendChild(row);
    });
    wall.textContent = ''; wall.appendChild(box); if (more) wall.appendChild(more);
    wall.classList.add('is-marquee');
    // items inside the moving rows load straight away and skip the fade-in
    [].forEach.call(box.querySelectorAll('img'), function (img) { img.loading = 'eager'; img.classList.remove('m-fade'); });
  });

  // Staggered scroll reveals for common blocks below the first screen
  if ('IntersectionObserver' in window) {
    var SEL = 'main h2, main .card, main .post, main .dcard, main .mp-card, main .nitem, main .hn, main .stat, main .start-grid > a, ' +
              'main .create-mini > div, main .brief-list > li, main .cost-card, main .table-wrap, main .post-faq details, main .partner, main .tile, main .step';
    var vh = window.innerHeight, seen = [], parents = [], counts = [];
    [].forEach.call(document.querySelectorAll(SEL), function (el) {
      if (el.closest('.reveal, .m-rv, .hero, .now-strip, .logo-marquee, header, footer, nav, [data-no-motion]')) return;
      if (el.getBoundingClientRect().top < vh * 0.9) return;   // already on screen: leave it alone
      var ox = getComputedStyle(el.parentNode).overflowX;
      if (ox === 'auto' || ox === 'scroll') return;            // inside a sideways swipe row: leave it alone
      var i = parents.indexOf(el.parentNode);
      if (i < 0) { parents.push(el.parentNode); counts.push(0); i = parents.length - 1; }
      el.style.setProperty('--rv-d', Math.min(counts[i]++, 7) * 75 + 'ms');
      el.classList.add('m-rv'); seen.push(el);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('m-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    seen.forEach(function (el) { io.observe(el); });
  }

  // Counting stats: "45K+", "14+" count up when they come into view (final text is unchanged)
  var counters = [].filter.call(document.querySelectorAll('.stat b, [data-count]'), function (el) { return /^\d[\d,]*(?:\.\d+)?[KkLM]?\+?$/.test(el.textContent.trim()); });
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return; cio.unobserve(en.target);
        var el = en.target, text = el.textContent.trim(), m = text.match(/^(\d[\d,]*(?:\.\d+)?)(.*)$/), end = parseFloat(m[1].replace(/,/g, '')), t0 = performance.now();
        el.style.fontVariantNumeric = 'tabular-nums';
        (function step(t) {
          var k = Math.min((t - t0) / 1300, 1), v = end * (1 - Math.pow(1 - k, 3));
          el.textContent = k < 1 ? Math.round(v) + m[2] : text;
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  // ---------- Contents list on guides: collapsed on phones and tablets, tap to open ----------
  [].forEach.call(document.querySelectorAll('.toc'), function (toc) {
    var h = toc.querySelector('h2');
    if (!h) return;
    h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-expanded', 'false');
    var toggle = function () {
      var open = toc.classList.toggle('open');
      h.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    h.addEventListener('click', toggle);
    h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    // close again after jumping to a section
    toc.addEventListener('click', function (e) { if (e.target.closest('a')) { toc.classList.remove('open'); h.setAttribute('aria-expanded', 'false'); } });
  });


  if (!fine) return;

  // Cards tilt gently towards the cursor
  [].forEach.call(document.querySelectorAll('main .card, main .dcard, main .mp-card, main .post'), function (c) {
    c.classList.add('m-tilt');
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--tx', (x * 7).toFixed(2) + 'deg'); c.style.setProperty('--ty', (-y * 7).toFixed(2) + 'deg');
      c.classList.add('tilting');
    });
    c.addEventListener('pointerleave', function () { c.classList.remove('tilting'); });
  });

  // Video cards: a muted preview plays after hovering for a moment
  var pvTimer = null, pvCard = null;
  var stopPreview = function () { clearTimeout(pvTimer); if (pvCard) { var f = pvCard.querySelector('.vprev'); if (f) f.remove(); pvCard = null; } };
  document.addEventListener('mouseover', function (e) {
    var card = e.target.closest && e.target.closest('a.vcard');
    if (card === pvCard) return;
    stopPreview();
    var m = card && card.getAttribute('href').match(/\/videos\/([\w-]{11})\.html/), th = card && card.querySelector('.vthumb');
    if (!m || !th) return;
    pvCard = card;
    pvTimer = setTimeout(function () {
      var f = document.createElement('iframe');
      f.className = 'vprev'; f.title = 'Preview'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
      f.allow = 'autoplay; encrypted-media';
      f.src = 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist=' + m[1] + '&modestbranding=1&rel=0';
      f.addEventListener('load', function () { setTimeout(function () { f.classList.add('on'); }, 500); });
      th.appendChild(f);
    }, 700);
  });
  document.addEventListener('mouseout', function (e) { if (pvCard && !pvCard.contains(e.relatedTarget)) stopPreview(); });

  // Main call-to-action buttons lean towards the cursor
  [].forEach.call(document.querySelectorAll('a.site-cta, .hero-cta .btn-primary, .btn-light'), function (b) {
    b.classList.add('m-mag');
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

})();

/* ============================================================
 * v2 interactions (issue #30): menu sheet, heading links, contents tracking,
 * "Read next", "Was this helpful?", photo lightbox and "Jump to section".
 * Runs on every device; motion respects "reduce motion".
 * ============================================================ */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var track = function (name, p) { if (window.gtag) window.gtag('event', name, p || {}); };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  // Menu sheet on phones: tap outside to close
  var nav = document.getElementById('siteNav'), mbtn = document.getElementById('menuBtn');
  if (nav && mbtn) document.addEventListener('click', function (e) {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !mbtn.contains(e.target)) mbtn.click();
  });

  var body = document.querySelector('.post-body');
  if (!body) return;

  // Heading links (hover a heading to copy a link to that section)
  [].forEach.call(body.querySelectorAll('h2[id], h3[id]'), function (h) {
    if (h.querySelector('.ll-anchor')) return;
    var a = document.createElement('a'); a.className = 'll-anchor'; a.href = '#' + h.id; a.textContent = '#'; a.setAttribute('aria-label', 'Link to this section');
    a.addEventListener('click', function () { try { navigator.clipboard.writeText(location.href.split('#')[0] + '#' + h.id); } catch (e) {} });
    h.appendChild(a);
  });

  // Contents: highlight the section you're reading
  var tocLinks = [].slice.call(document.querySelectorAll('.toc a[href^="#"]'));
  var heads = tocLinks.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); });
  var current = -1;
  var jumpBtn = null, jumpLabel = null, hindi = document.documentElement.lang === 'hi', jumpText = hindi ? 'किसी भाग पर जाएँ' : 'Jump to a section';
  var setActive = function (i) {
    if (i === current) return; current = i;
    tocLinks.forEach(function (a, k) { a.classList.toggle('active', k === i); });
    if (jumpLabel) jumpLabel.textContent = i >= 0 ? tocLinks[i].textContent.replace(/^\d+\s*/, '') : (hindi ? 'सभी भाग' : 'All sections');
  };
  if (tocLinks.length >= 3) {
    var tick = false;
    var onScroll = function () {
      tick = false;
      var mark = window.innerHeight * 0.28, idx = -1;
      heads.forEach(function (h, k) { if (h && h.getBoundingClientRect().top < mark) idx = k; });
      setActive(idx);
      if (jumpBtn) {
        var toc = document.querySelector('.toc'), past = toc && toc.getBoundingClientRect().bottom < 0;
        var end = body.getBoundingClientRect().bottom < window.innerHeight * 0.6;
        jumpBtn.classList.toggle('show', !!past && !end);
      }
    };
    // Phones: floating "Jump to a section" button (with the section you're in) that opens the contents
    jumpBtn = document.createElement('button'); jumpBtn.type = 'button'; jumpBtn.className = 'll-jump';
    jumpBtn.setAttribute('aria-haspopup', 'dialog');
    jumpBtn.innerHTML = '<span class="lj-t"><small>' + jumpText + '</small><span></span></span>'; jumpLabel = jumpBtn.querySelector('span span'); jumpLabel.textContent = hindi ? 'सभी भाग' : 'All sections';
    document.body.appendChild(jumpBtn);
    jumpBtn.addEventListener('click', function () {
      var scrim = document.createElement('div'); scrim.className = 'll-jscrim';
      var sheet = document.createElement('div'); sheet.className = 'll-jsheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', hindi ? 'विषय सूची' : 'Contents');
      sheet.innerHTML = '<h3>' + (hindi ? 'विषय सूची' : 'Contents') + '</h3>' + tocLinks.map(function (a, k) { return '<a href="' + a.getAttribute('href') + '"' + (k === current ? ' class="active"' : '') + '>' + a.textContent.replace(/^\d+\s*/, '') + '</a>'; }).join('');
      var close = function () { scrim.remove(); sheet.remove(); document.removeEventListener('keydown', esc); };
      var esc = function (e) { if (e.key === 'Escape') { close(); jumpBtn.focus(); } };
      document.addEventListener('keydown', esc);
      scrim.addEventListener('click', close); sheet.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
      document.body.appendChild(scrim); document.body.appendChild(sheet);
      var here = sheet.querySelector('a.active') || sheet.querySelector('a'); here.focus({ preventScroll: true }); sheet.scrollTop = here.offsetTop - 120;
      track('jump_to_section');
    });
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  // Photo lightbox
  body.addEventListener('click', function (e) {
    var img = e.target.closest('img');
    if (!img || img.closest('a')) return;
    // Drawings (SVG) can report no natural size: go by how wide they're shown
    if (/\.svg(\?|$)/.test(img.currentSrc || img.src) ? img.clientWidth < 200 : img.naturalWidth < 300) return;
    var box = document.createElement('div'); box.className = 'll-lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Photo');
    var big = new Image(); big.src = img.currentSrc || img.src; big.alt = img.alt || '';
    box.appendChild(big);
    if (img.alt) { var p = document.createElement('p'); p.textContent = img.alt; box.appendChild(p); }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'll-lb-x'; x.textContent = '×'; x.setAttribute('aria-label', hindi ? 'बंद करें' : 'Close');
    box.appendChild(x);
    // Tap the picture to zoom in on that spot, tap again to zoom back out; drag to look around
    big.addEventListener('click', function (ev) {
      var r = big.getBoundingClientRect(), fx = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
      big.style.animation = 'none';
      if (!box.classList.contains('zoomed')) {
        big.style.width = Math.round(Math.max(r.width * 2.5, /\.svg/.test(big.src) ? 1600 : 900)) + 'px'; box.classList.add('zoomed');
        box.scrollLeft = big.offsetLeft + big.offsetWidth * fx - box.clientWidth / 2; box.scrollTop = big.offsetTop + big.offsetHeight * fy - box.clientHeight / 2;
      } else { big.style.width = ''; box.classList.remove('zoomed'); }
    });
    var close = function () { box.remove(); document.removeEventListener('keydown', esc); };
    var esc = function (ev) { if (ev.key === 'Escape') close(); };
    box.addEventListener('click', function (ev) { if (ev.target !== big) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(box); x.focus({ preventScroll: true });
    track('photo_open');
  });

  // "Was this helpful?" at the end of the guide
  var key = 'll-helpful:' + location.pathname;
  var helpful = document.createElement('div'); helpful.className = 'll-helpful';
  var done = store.get(key);
  var thanks = function (ans) { helpful.classList.add('done'); helpful.innerHTML = '<span class="ll-h-thanks">' + (ans === 'yes' ? 'Thanks! Glad it helped 🙌 Share it with someone planning the same.' : 'Thanks for telling us. Message us on WhatsApp and we\'ll answer your question.') + '</span>'; };
  if (done) thanks(done);
  else {
    helpful.innerHTML = '<b>Was this guide helpful?</b><div class="ll-h-btns"><button type="button" data-a="yes">👍 Yes</button><button type="button" data-a="no">👎 Not really</button></div>';
    helpful.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var ans = b.getAttribute('data-a'); store.set(key, ans); track('guide_helpful', { answer: ans, page_path: location.pathname });
      if (ans === 'yes' && !reduce) {
        var r = b.getBoundingClientRect();
        for (var i = 0; i < 10; i++) {
          var s = document.createElement('span'); s.className = 'll-burst'; s.textContent = ['🎉', '✨', '❤️', '🙌'][i % 4];
          s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = r.top + 'px';
          s.style.setProperty('--bx', (Math.random() * 160 - 80) + 'px'); s.style.setProperty('--by', (-60 - Math.random() * 110) + 'px'); s.style.setProperty('--br', (Math.random() * 120 - 60) + 'deg');
          document.body.appendChild(s); setTimeout(function (el) { el.remove(); }.bind(null, s), 950);
        }
      }
      thanks(ans);
    });
  }
  var follow = document.querySelector('.post-follow, .author-box, .ll-author');
  if (follow && follow.parentNode) follow.parentNode.insertBefore(helpful, follow); else body.appendChild(helpful);

  // "Read next": the first related guide slides in about halfway, where most readers are when they leave
  // (skipping the one the guide's own "Next step" card already offers)
  var step = document.querySelector('a.next-step');
  var rel = [].filter.call(document.querySelectorAll('.related a[href], .related-posts a[href]'), function (a) { return !step || a.getAttribute('href') !== step.getAttribute('href'); })[0];
  if (rel && !sessionStorage.getItem('ll-next-off')) {
    var title = (rel.querySelector('h3, h4, b, strong') || rel).textContent.trim();
    var im = rel.querySelector('img');
    var bg = !im && rel.querySelector('[style*="background-image"]');
    var src = im ? (im.currentSrc || im.src) : bg ? (bg.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/) || [])[1] : '';
    if (title) {
      var card = document.createElement('a'); card.className = 'll-next'; card.href = rel.getAttribute('href');
      card.innerHTML = (src ? '<img src="' + src + '" alt="" loading="lazy">' : '') + '<span><small>' + (document.documentElement.lang === 'hi' ? 'आगे पढ़ें' : 'Read next') + '</small><b></b></span><button type="button" aria-label="Close">×</button>';
      card.querySelector('b').textContent = title.slice(0, 120);
      card.addEventListener('click', function (e) {
        if (e.target.closest('button')) { e.preventDefault(); card.classList.remove('show'); try { sessionStorage.setItem('ll-next-off', '1'); } catch (er) {} return; }
        track('read_next_click', { to: card.getAttribute('href') });
      });
      document.body.appendChild(card);
      var nt = false;
      window.addEventListener('scroll', function () {
        if (nt) return; nt = true;
        requestAnimationFrame(function () {
          nt = false;
          var max = document.documentElement.scrollHeight - window.innerHeight, k = max > 0 ? window.scrollY / max : 0;
          var footerTop = (document.querySelector('footer.ftr') || document.body).getBoundingClientRect().top;
          card.classList.toggle('show', k > 0.45 && footerTop > window.innerHeight * 0.9 && !card.dataset.off);
        });
      }, { passive: true });
    }
  }
})();

/* ---------- Hubs and homepage: "Singapore now" strip and topic tabs ---------- */
(function () {
  'use strict';
  var now = document.querySelector('[data-sg-now]');
  if (now) {
    var set = function (key, b, span) {
      var el = now.querySelector('[data-now="' + key + '"]'); if (!el) return;
      if (b != null) el.querySelector('b').textContent = b;
      if (span != null) el.querySelector('span').textContent = span;
    };
    // Next public holiday, counted in Singapore time
    try {
      var hol = JSON.parse(now.getAttribute('data-holidays') || '[]');
      var today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
      var next = hol.filter(function (h) { return h.d >= today; }).sort(function (a, b) { return a.d.localeCompare(b.d); })[0];
      if (next) {
        var days = Math.round((Date.parse(next.d) - Date.parse(today)) / 864e5);
        set('holiday', days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : 'In ' + days + ' days', next.n + ' · ' + new Date(next.d + 'T00:00:00Z').toLocaleDateString('en-SG', { day: 'numeric', month: 'short', timeZone: 'UTC' }));
      }
    } catch (e) {}
    // Weather: NEA 2-hour forecast for the city area (data.gov.sg)
    var wIcon = function (t) { t = t.toLowerCase(); return /thunder/.test(t) ? '⛈️' : /heavy|showers|rain/.test(t) ? '🌧️' : /cloudy/.test(t) && /partly/.test(t) ? '⛅' : /cloud|overcast|hazy|haze|mist/.test(t) ? '☁️' : /night/.test(t) ? '🌙' : '☀️'; };
    var weatherFail = function () { set('weather', 'Singapore', 'What you can do today →'); };
    if (window.fetch) {
      fetch('https://api-open.data.gov.sg/v2/real-time/api/two-hr-forecast').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var items = d && d.data && d.data.items, f = items && items[0] && items[0].forecasts;
        var city = f && (f.filter(function (x) { return x.area === 'City'; })[0] || f[0]);
        if (!city) return weatherFail();
        set('weather', wIcon(city.forecast) + ' ' + city.forecast, 'Next 2 hours in the city · plan your day →');
      }).catch(weatherFail);
      // Fresher exchange rate when available (same ECB source as the calculator)
      fetch('https://api.frankfurter.dev/v1/latest?base=SGD&symbols=INR').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.rates && d.rates.INR > 0) set('fx', '₹' + d.rates.INR.toFixed(2), 'ECB rate, ' + new Date(d.date + 'T00:00:00Z').toLocaleDateString('en-SG', { day: 'numeric', month: 'short', timeZone: 'UTC' }) + ' · check a transfer →');
      }).catch(function () {});
    } else weatherFail();
  }

  // Topic tabs on hubs: filter the guide cards
  [].forEach.call(document.querySelectorAll('[data-htabs]'), function (bar) {
    var grid = bar.nextElementSibling; if (!grid) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var t = b.getAttribute('data-t');
      [].forEach.call(bar.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      grid.classList.add('filtering');
      [].forEach.call(grid.children, function (c) { c.hidden = t !== 'all' && c.getAttribute('data-topic') !== t; c.classList.remove('m-rv'); c.classList.add('m-in'); });
      if (window.gtag) window.gtag('event', 'hub_filter', { topic: t, page_path: location.pathname });
    });
  });
})();

/* ---------- Homepage: rotating headline word, photo slideshow, search box opens site search ---------- */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rot = document.querySelector('[data-rot]');
  if (rot && !reduce) {
    var words = rot.getAttribute('data-rot').split('|'), i = 0;
    setInterval(function () {
      var cur = rot.querySelector('em'); i = (i + 1) % words.length;
      cur.classList.add('out');
      setTimeout(function () { var n = document.createElement('em'); n.className = 'in'; n.textContent = words[i]; rot.replaceChild(n, cur); }, 330);
    }, 2600);
  }
  var pic = document.querySelector('[data-slides]');
  if (pic && !reduce) {
    try {
      var slides = JSON.parse(pic.getAttribute('data-slides')), k = slides.length - 1, base = pic.querySelector('img');
      setInterval(function () {
        if (document.hidden || !pic.offsetWidth) return;   // hidden on phones: don't download slides
        k = (k + 1) % slides.length;
        var n = new Image(); n.className = 'next'; n.alt = base.alt; n.src = slides[k];
        n.onload = function () {
          base.parentNode.insertBefore(n, base.nextSibling);
          requestAnimationFrame(function () { n.classList.add('on'); });
          setTimeout(function () { base.src = n.src; n.remove(); }, 950);
        };
      }, 4500);
    } catch (e) {}
  }
  var hs = document.querySelector('[data-home-search]'), sb = document.getElementById('searchBtn');
  if (hs && sb) {
    var open = function (q) {
      sb.click();
      setTimeout(function () { var si = document.querySelector('.ll-search .s-input'); if (si) { si.value = q || ''; si.dispatchEvent(new Event('input', { bubbles: true })); si.focus(); } }, 60);
    };
    hs.addEventListener('submit', function (e) { e.preventDefault(); open(hs.querySelector('input').value); });
    hs.querySelector('input').addEventListener('focus', function () { if (!this.value) { this.blur(); open(''); } });
  }
})();

/* ---------- Destination guides: trip budget calculator. Tools page: journey filter ---------- */
(function () {
  'use strict';
  [].forEach.call(document.querySelectorAll('[data-tbc]'), function (box) {
    var lo = +box.getAttribute('data-lo'), hi = +box.getAttribute('data-hi'), used = false;
    var d = box.querySelector('[data-i="d"]'), p = box.querySelector('[data-i="p"]'), out = box.querySelector('[data-total]');
    var inr = function (n) { n = Math.round(n / 1000) * 1000; return n >= 100000 ? '₹' + (n / 100000).toFixed(n >= 1000000 ? 1 : 2).replace(/\.?0+$/, '') + ' lakh' : '₹' + n.toLocaleString('en-IN'); };
    var run = function () {
      var days = +d.value, ppl = +p.value;
      box.querySelector('[data-o="d"]').textContent = days; box.querySelector('[data-o="p"]').textContent = ppl;
      out.textContent = inr(lo * days * ppl) + ' – ' + inr(hi * days * ppl);
    };
    box.addEventListener('input', function () { run(); if (!used && window.gtag) { used = true; window.gtag('event', 'trip_budget_use', { country: box.getAttribute('data-country') }); } });
    run();
  });
  var bar = document.querySelector('[data-tfilter]');
  if (bar) {
    var grid = document.querySelector('.tools');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !grid) return;
      var j = b.getAttribute('data-j');
      [].forEach.call(bar.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      grid.classList.add('filtering');
      [].forEach.call(grid.querySelectorAll('a.tool'), function (t) { var tj = t.getAttribute('data-j'); t.hidden = j !== 'all' && tj !== j && tj !== 'ask'; });
      if (window.gtag) window.gtag('event', 'tools_filter', { journey: j });
    });
  }
})();

/* ---------- Video pages: fold long descriptions ---------- */
(function () {
  'use strict';
  var d = document.querySelector('.vp-desc');
  if (!d || d.scrollHeight < 260) return;
  d.classList.add('ll-fold');
  var b = document.createElement('button'); b.type = 'button'; b.className = 'll-more'; b.textContent = 'Show full description ↓'; b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', function () { var open = d.classList.toggle('ll-fold') === false; b.textContent = open ? 'Show less ↑' : 'Show full description ↓'; b.setAttribute('aria-expanded', open ? 'true' : 'false'); });
  d.parentNode.insertBefore(b, d.nextSibling);
})();

/* ---------- Video pages: click-to-play player, sharper posters, chapters, copy links ---------- */
(function () {
  'use strict';
  var track = function (n, p) { if (window.gtag) window.gtag('event', n, p || {}); };
  var play = function (btn, start) {
    var id = btn.getAttribute('data-yt'), f = btn.querySelector('iframe');
    var src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1' + (start ? '&start=' + start : '');
    if (f) { f.src = src; return; }
    f = document.createElement('iframe');
    f.src = src; f.title = btn.getAttribute('aria-label') || 'Video'; f.allowFullscreen = true;
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    btn.classList.add('on'); btn.textContent = ''; btn.appendChild(f);
    track('video_play', { video_id: id, placement: 'video_page' });
  };
  // The player that is already in the page (long videos): count the first tap on it as a play
  var ready = document.querySelector('.lite.on iframe'), counted = false;
  if (ready) window.addEventListener('blur', function () { if (!counted && document.activeElement === ready) { counted = true; track('video_play', { video_id: ready.parentNode.getAttribute('data-yt'), placement: 'video_page' }); } });
  [].forEach.call(document.querySelectorAll('.lite[data-yt]:not(.on)'), function (btn) {
    // Swap in a sharper poster when YouTube has one (the 120x90 grey placeholder means "none")
    var id = btn.getAttribute('data-yt'), sizes = btn.getAttribute('data-short') === '1' ? ['sddefault'] : (window.innerWidth <= 760 ? ['sddefault'] : ['maxresdefault', 'sddefault']);
    (function tryNext(i) {
      if (i >= sizes.length) return;
      var im = new Image();
      im.onload = function () { if (im.naturalWidth > 120 && !btn.classList.contains('on')) btn.style.backgroundImage = 'url("' + im.src + '")'; else tryNext(i + 1); };
      im.onerror = function () { tryNext(i + 1); };
      im.src = 'https://i.ytimg.com/vi/' + id + '/' + sizes[i] + '.jpg';
    })(0);
    btn.addEventListener('click', function () { if (!btn.classList.contains('on')) play(btn); });
  });
  var chs = document.querySelector('[data-chapters]'), player = document.querySelector('.vh .lite[data-yt]');
  if (chs && player) chs.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-t]'); if (!a) return;
    e.preventDefault();
    [].forEach.call(chs.querySelectorAll('a'), function (x) { x.classList.toggle('playing', x === a); });
    play(player, +a.getAttribute('data-t'));
    player.scrollIntoView({ behavior: 'smooth', block: 'center' });
    track('chapter_click', { video_id: player.getAttribute('data-yt'), start: +a.getAttribute('data-t') });
  });
  [].forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      var t = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute('data-copy')) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; }, function () { b.textContent = 'Copy failed'; });
      setTimeout(function () { b.textContent = t; }, 1800); track('share', { method: 'copy', page_path: location.pathname });
    });
  });
  [].forEach.call(document.querySelectorAll('[data-share="whatsapp"]'), function (a) { a.addEventListener('click', function () { track('share', { method: 'whatsapp', page_path: location.pathname }); }); });
})();

/* ---------- Guides: videos are a picture until tapped (markup: scripts/video-embed.cjs) ---------- */
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a.pv-play[data-video]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  var id = a.getAttribute('data-video'), f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1';
  f.title = (a.getAttribute('aria-label') || 'Video').replace(/^Play video: /, '');
  f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true;
  a.parentNode.replaceChild(f, a); f.focus();
  if (window.gtag) window.gtag('event', 'video_play', { video_id: id, placement: 'guide' });
});
