/**
 * Datadog RUM + Logs, loaded after the page has finished loading so it never
 * delays rendering. Included on every page via scripts/site-chrome.cjs.
 *
 * - Every session is tracked (the site is small, so this stays well within the
 *   free allowance); 20% of sessions also get a session replay.
 * - Key clicks are sent as RUM actions: booking the call, YouTube, Instagram and
 *   the WhatsApp Channel. Every Google Analytics event the pages send (Klook and
 *   partner clicks, WhatsApp chats, calculators, layover planner, filters...) is
 *   mirrored as a RUM action too, so both tools see the same things.
 * - 404 pages log a warning with the missing path and where the visitor came from.
 * - The version is the git commit, stamped in by .github/workflows/deploy-pages.yml.
 * - Browser profiling is switched on (profilingSampleRate) but needs the
 *   Document-Policy: js-profiling response header, which GitHub Pages can't send.
 */
(function () {
  'use strict';

  var CDN = 'https://www.datadoghq-browser-agent.com/us5/v7/';
  var CLIENT_TOKEN = 'pub398e9055d3a8e18d44a22e64e505b1fa';
  var SITE = 'us5.datadoghq.com';
  var SERVICE = 'love-and-layovers';
  var VERSION = '__BUILD_VERSION__';
  if (VERSION.indexOf('BUILD_VERSION') !== -1) VERSION = 'dev';
  var IS_404 = /^Page Not Found/.test(document.title);

  // Ad blockers and Google tags fail often and aren't our bugs
  function isGoogle(url) {
    return !!url && (url.indexOf('google-analytics.com') !== -1 || url.indexOf('googletagmanager.com') !== -1);
  }

  // Check JSON-LD scripts for NewsArticle without serializing the entire <head>
  function isNewsArticle() {
    var scripts = document.head.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < scripts.length; i++) {
      if (/"NewsArticle"/.test(scripts[i].textContent || '')) return true;
    }
    return false;
  }

  // Which part of the site a page belongs to, for grouping in dashboards
  function section() {
    var p = location.pathname;
    if (IS_404) return '404';
    if (p === '/' || p === '/index.html') return 'home';
    if (p.indexOf('/blog/') === 0) return isNewsArticle() ? 'news' : 'blog';
    if (p.indexOf('/destinations/') === 0) return 'destinations';
    if (p.indexOf('/videos') === 0) return 'videos';
    if (p.indexOf('/ask-us') === 0) return 'ask-us';
    if (/calculator|planner|trip-finder|visa-checker/.test(p)) return 'tools';
    return 'other';
  }

  function action(name, ctx) {
    if (window.DD_RUM && window.DD_RUM.addAction) window.DD_RUM.addAction(name, ctx || {});
  }

  function load(file, onload) {
    var s = document.createElement('script');
    s.src = CDN + file;
    s.async = true;
    s.onload = onload;
    document.head.appendChild(s);
  }

  // Name the clicks we care about (null = not interesting). Klook/partner links and
  // WhatsApp chats already send GA events from site.js (affiliate_click, whatsapp_click),
  // which mirrorGtag() passes on, so they aren't repeated here.
  function classify(a) {
    var href = a.getAttribute('href') || '';
    if (/\/ask-us\.html/.test(href)) return 'book_call_link';
    if (href.indexOf('sub_confirmation') !== -1) return 'youtube_subscribe_click';
    if (/youtube\.com|youtu\.be/.test(href)) return 'youtube_click';
    if (a.hasAttribute('data-wa-channel') || href.indexOf('whatsapp.com/channel') !== -1) return 'whatsapp_channel_click';
    if (href.indexOf('instagram.com') !== -1) return 'instagram_click';
    return null;
  }

  // Where on the page the link sits: the nearest named box around it
  function placement(a) {
    var box = a.parentElement && a.parentElement.closest('[class], header, footer, nav');
    while (box && box.className && /^(row|btns?|wrap|inner)$/.test(box.className.split(' ')[0])) box = box.parentElement && box.parentElement.closest('[class], header, footer, nav');
    if (!box) return undefined;
    return box.className ? box.className.split(' ')[0] : box.tagName.toLowerCase();
  }

  function trackClicks() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var name = classify(a);
      if (!name) return;
      action(name, {
        link_text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
        link_url: a.href,
        placement: placement(a)
      });
    }, true);
  }

  // Mirror Google Analytics events (gtag('event', name, params)) as RUM actions
  function mirrorGtag() {
    var g = window.gtag;
    if (typeof g !== 'function' || g.__dd) return;
    var wrapped = function () {
      try { if (arguments[0] === 'event') action(String(arguments[1]), arguments[2]); } catch (err) {}
      return g.apply(this, arguments);
    };
    wrapped.__dd = true;
    window.gtag = wrapped;
  }

  function start() {
    load('datadog-rum.js', function () {
      if (!window.DD_RUM) return;
      window.DD_RUM.init({
        applicationId: '2b36cb95-5c53-4b4c-afd7-5cc7207d8d8c',
        clientToken: CLIENT_TOKEN,
        site: SITE,
        service: SERVICE,
        env: 'production',
        version: VERSION,
        sessionSampleRate: 100,
        sessionReplaySampleRate: 20,
        // Needed for DD_RUM.startFeatureOperation (critical operations, used by the site chat helper)
        enableExperimentalFeatures: ['feature_operation_vital'],
        // Browser profiling (JS call stacks during long tasks) on 20% of sessions. Browsers only
        // allow it when the HTML is served with the header "Document-Policy: js-profiling";
        // GitHub Pages can't add headers, so this collects nothing until the site sits behind
        // something that can (e.g. Cloudflare). Harmless meanwhile: the SDK skips it.
        profilingSampleRate: 20,
        trackResources: true,
        trackUserInteractions: true,
        trackLongTasks: true,
        defaultPrivacyLevel: 'mask-user-input',
        beforeSend: function (event) {
          return !(event.type === 'error' && event.error && event.error.resource && isGoogle(event.error.resource.url));
        }
      });
      try { window.DD_RUM.setGlobalContextProperty('section', section()); } catch (err) {}
      if (IS_404) action('page_not_found', { path: location.pathname, referrer: document.referrer || 'direct' });
    });
    load('datadog-logs.js', function () {
      if (!window.DD_LOGS) return;
      window.DD_LOGS.init({
        clientToken: CLIENT_TOKEN,
        site: SITE,
        service: SERVICE,
        env: 'production',
        version: VERSION,
        sessionSampleRate: 100,
        forwardErrorsToLogs: true,
        beforeSend: function (log) { return !(log.http && isGoogle(log.http.url)); }
      });
      if (IS_404) window.DD_LOGS.logger.warn('404: ' + location.pathname, { path: location.pathname, referrer: document.referrer || 'direct' });
    });
    trackClicks();
    mirrorGtag();
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
