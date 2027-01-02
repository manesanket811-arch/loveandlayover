/**
 * Datadog RUM + Logs, loaded after the page has finished loading so it never
 * delays rendering. Included on every page via scripts/site-chrome.cjs.
 *
 * - Every session is tracked (the site is small, so this stays well within the
 *   free allowance); 20% of sessions also get a session replay.
 * - Key clicks are sent as RUM actions: booking the call, YouTube, Instagram and
 *   the WhatsApp Channel. Every Google Analytics event the pages send (Klook and
 *   partner clicks, WhatsApp chats, calculators, layover planner, filters...) is
 *   mirrored as a RUM action too, so both tools see the same things. Actions that
 *   happen before the SDK has loaded are kept and sent as soon as it is ready.
 * - Every view carries tags: section, topic (guides), lang, theme and channel (how the
 *   visitor got here: ai, search, youtube, social, campaign, other-site, direct or internal).
 * - Clicks to other websites send outbound_click (only the domain and path), emails
 *   email_click and PDFs or calendar files file_download. Taps on phone numbers are
 *   not recorded on purpose: some are crisis helplines.
 * - What is collected is described on privacy.html; keep the two in step.
 * - 404 pages log a warning with the missing path and where the visitor came from.
 * - The version is the git commit, stamped in by .github/workflows/deploy-pages.yml.
 * - Browser profiling is switched on (profilingSampleRate) but needs the
 *   Document-Policy: js-profiling response header, which GitHub Pages can't send.
 */
(function () {
  'use strict';

  // A copy opened on your own computer or home network isn't a visit: no Datadog, no Google Analytics
  if (/^$|^localhost$|^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|\.local$|^\[::1?\]$/.test(location.hostname)) {
    window['ga-disable-G-5D7GNE6JQL'] = true;
    return;
  }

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
    if (/^\/(move|live|travel|hindi|blog)\.html/.test(p)) return 'hubs';
    if (/^\/(singapore-news|singapore-this-month)|^\/singapore-events\//.test(p)) return 'news';
    if (/^\/(media-kit|work-with-us|indian-creators)/.test(p)) return 'brands';
    if (/calculator|planner|finder|checker|^\/(tools|singapore-today|singapore-salary-by-job|singapore-indian-places)\.html/.test(p)) return 'tools';
    if (/^\/(about|links|contact)\.html/.test(p)) return 'about';
    return 'other';
  }

  // How the visitor arrived at this page. Uses only the address and the referrer; nothing is stored.
  function channel() {
    var utm = (location.search.match(/[?&]utm_source=([^&]*)/) || [])[1] || '';
    var host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname : ''; } catch (err) {}
    if (!utm && host === location.hostname) return 'internal';
    var from = (utm + ' ' + host).toLowerCase();
    if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot|deepseek|grok|meta\.ai/.test(from)) return 'ai';
    if (/youtube|youtu\.be/.test(from)) return 'youtube';
    if (/instagram|facebook|whatsapp|linkedin|lnkd|twitter|t\.co$|reddit|pinterest|telegram|^ig /.test(from)) return 'social';
    if (/google|bing|duckduckgo|yahoo|ecosia|yandex|baidu|brave/.test(host)) return 'search';
    if (utm) return 'campaign';
    return host ? 'other-site' : 'direct';
  }

  // Tags on every view, action, error and log
  function tags() {
    var t = { section: section(), lang: document.documentElement.lang || 'en', channel: channel(), theme: document.documentElement.getAttribute('data-theme') || 'light' };
    var topic = document.querySelector('meta[property="article:section"]');
    if (topic) t.topic = topic.content;
    return t;
  }

  // Search words can hold an email address or a phone number by mistake: take them out
  function clean(ctx) {
    var out = {};
    for (var k in ctx || {}) out[k] = (k === 'search_term' || k === 'q') && typeof ctx[k] === 'string'
      ? ctx[k].replace(/\S+@\S+/g, '[email]').replace(/[+\d][\d\s-]{5,}\d/g, '[number]').slice(0, 80) : ctx[k];
    return out;
  }

  // Until the SDK is ready, actions wait here (at most 50)
  var ready = false, waiting = [];
  function action(name, ctx) {
    ctx = clean(ctx);
    if (ready) window.DD_RUM.addAction(name, ctx);
    else if (waiting.length < 50) waiting.push([name, ctx]);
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
    if (/^mailto:/i.test(href)) return 'email_click';
    if (/\.(pdf|ics)(\?|$)/i.test(href) && a.hostname === location.hostname) return 'file_download';
    // Partner links and WhatsApp chats are already counted through Google Analytics events
    if (/^https?:$/.test(a.protocol) && a.hostname !== location.hostname && !/sponsored/.test(a.rel) && !/wa\.me|whatsapp\.com|klook/.test(a.hostname)) return 'outbound_click';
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
      var ctx = { placement: placement(a) };
      if (name !== 'email_click') {
        ctx.link_text = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        ctx.link_url = name === 'outbound_click' ? a.origin + a.pathname : a.href;
      }
      if (name === 'outbound_click') {
        ctx.domain = a.hostname.replace(/^www\./, '');
        ctx.official = /(^|\.)(gov|go|nic)(\.[a-z]{2})?$/.test(a.hostname);
      }
      action(name, ctx);
    }, true);
  }

  // Mirror Google Analytics events (gtag('event', name, params)) as RUM actions
  function mirrorGtag() {
    var g = window.gtag;
    if (typeof g !== 'function' || g.__dd) return;
    // Events the page sent before this file ran are still in the data layer
    (window.dataLayer || []).forEach(function (e) { if (e && e[0] === 'event') action(String(e[1]), e[2]); });
    var wrapped = function () {
      try { if (arguments[0] === 'event') action(String(arguments[1]), arguments[2]); } catch (err) {}
      return g.apply(this, arguments);
    };
    wrapped.__dd = true;
    window.gtag = wrapped;
  }

  function tapped(el) {
    if (!el || !el.closest) return 'text';
    if (el.closest('a[href], button, input, select, textarea, label, summary, [role="button"], [role="slider"], [role="tab"]')) return 'control';
    if (el.closest('img, svg, canvas, video, picture')) return 'picture';
    return /pointer|zoom|grab/.test(getComputedStyle(el).cursor) ? 'control' : 'text';
  }

  function start() {
    load('datadog-rum.js', function () {
      if (!window.DD_RUM) return;
      try { window.DD_RUM.setGlobalContext(tags()); } catch (err) {}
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
        beforeSend: function (event, info) {
          // What was tapped: a control, a picture or plain text. A tap on text while reading needs no response,
          // so the dashboard counts dead taps on controls and pictures, and lists text taps separately.
          if (event.type === 'action' && event.action && event.action.type === 'click') {
            try { event.context.tapped = tapped(info.events[0].target); } catch (err) {}
          }
          return !(event.type === 'error' && event.error && event.error.resource && isGoogle(event.error.resource.url));
        }
      });
      ready = true;
      waiting.splice(0).forEach(function (w) { window.DD_RUM.addAction(w[0], w[1]); });
      if (IS_404) action('page_not_found', { path: location.pathname, referrer: document.referrer || 'direct' });
    });
    load('datadog-logs.js', function () {
      if (!window.DD_LOGS) return;
      try { window.DD_LOGS.setGlobalContext(tags()); } catch (err) {}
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
  }

  // Listen straight away, so quick clicks and early events aren't missed
  trackClicks();
  mirrorGtag();

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
