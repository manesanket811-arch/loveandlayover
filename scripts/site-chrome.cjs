// Shared site header and footer markup (styled by css/chrome.css, behaviour in js/site.js).
// Used by the page generators and by scripts/apply-site-chrome.cjs.
//   header(current, { cta })  current: 'destinations' | 'videos' | 'blog' | 'about' | ''
//   footer()
//   HEAD_LINKS: stylesheet tags to put in <head>
//   SCRIPT: script tag to put before </body>

// Opens a WhatsApp chat with us (+65 8896 4156) with a short greeting filled in
const WHATSAPP = 'https://wa.me/6588964156?text=Hi%20Sanket%20%26%20Nikita%21%20I%20found%20you%20on%20loveandlayover.in%20and%20wanted%20to%20get%20in%20touch.';

// Our WhatsApp Channel (broadcast updates people follow). Set "whatsappChannel" in
// data/partners.json, then rebuild the pages; every "Join our WhatsApp Channel" button
// stays out of the pages while it's empty.
// Weekly email sign-up box (Beehiiv). '' if no newsletter link is set in data/partners.json
const NEWSLETTER = String(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'partners.json'), 'utf8')).newsletter || '').trim();
const NEWSLETTER_FORM = String(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'partners.json'), 'utf8')).newsletterForm || '').trim();
// The Beehiiv form loads only when the box scrolls into view, so it never slows the first paint.
// Without JavaScript, a plain Subscribe button (noscript) keeps sign-ups working.
const newsletterBox = () => NEWSLETTER ? `<aside class="nl-box" aria-label="Weekly email">
  <div class="nl-text"><small>Weekly email</small><b>Singapore this week, in your inbox</b><p>The useful Singapore news, new guides and money tips for Indians, in one short email. Free, and you can unsubscribe any time.</p></div>
  <div class="nl-form">${NEWSLETTER_FORM ? `<div class="nl-slot" data-beehiiv-form="${NEWSLETTER_FORM}"></div>` : ''}${NEWSLETTER_FORM ? `<noscript><a class="btn btn-primary" href="${NEWSLETTER}" target="_blank" rel="noopener" data-newsletter>Subscribe free</a></noscript>` : `<a class="btn btn-primary" href="${NEWSLETTER}" target="_blank" rel="noopener" data-newsletter>Subscribe free</a>`}</div>
${NEWSLETTER_FORM ? `<script>(function(){var s=document.currentScript,box=s.parentNode,slot=box.querySelector('.nl-slot');if(!slot)return;function go(){if(slot.dataset.loaded)return;slot.dataset.loaded='1';var j=document.createElement('script');j.async=true;j.src='https://subscribe-forms.beehiiv.com/v3/loader.js';j.setAttribute('data-beehiiv-form',slot.getAttribute('data-beehiiv-form'));slot.appendChild(j);}if('IntersectionObserver' in window){var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){o.disconnect();go();}},{rootMargin:'400px'});o.observe(box);}else go();})();</script>` : ''}
</aside>` : '';
const WA_CHANNEL = String(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'partners.json'), 'utf8')).whatsappChannel || '').trim();
const WA_PATH = 'M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.5-.5.3-.5a.6.6 0 0 0 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.5 13.5 0 0 0 5.2 4.6c1.9.8 2.7.9 3.6.7a3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.1-.3-.2-.6-.4M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.9 9.9 0 1 1 12 21.8m8.4-18.3A11.8 11.8 0 0 0 1.8 17.7L.1 24l6.4-1.7A11.8 11.8 0 0 0 12 23.7 11.8 11.8 0 0 0 20.4 3.5';
const WA_ICON = (size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-3px"><path d="${WA_PATH}"/></svg>`;
// Green "Join our WhatsApp Channel" button ('' until the channel link is set)
const waChannelBtn = (label = 'Join our WhatsApp Channel', cls = 'btn') => WA_CHANNEL
  ? `<a class="${cls} btn-wa" href="${WA_CHANNEL}" target="_blank" rel="noopener" data-wa-channel style="background:#25d366;color:#0a1628">${WA_ICON()} ${label}</a>` : '';

const { icon } = require('./icons.cjs');
// Main navigation: three journeys (with a dropdown panel on desktop), then Tools, News, For brands
const ICON_SEARCH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';
const JOURNEYS = [
  { key: 'move', label: 'Move', href: '/move.html', blurb: 'Jobs, passes, salary', links: [
      ['Moving to Singapore from India', '/blog/moving-to-singapore-from-india.html'], ['Getting a job', '/blog/how-to-get-a-job-in-singapore.html'],
      ['What changes in 2027', '/blog/singapore-changes-2027-for-indians.html'], ['Renting a flat', '/blog/renting-a-flat-in-singapore.html'], ['Where to live', '/blog/where-to-live-in-singapore-for-indians.html'],
      ['First 30 days', '/blog/first-30-days-in-singapore.html'], ['Dependant\'s Pass', '/blog/dependants-pass-singapore.html'], ['Changing or losing your job', '/blog/losing-or-changing-your-job-in-singapore.html']],
    tool: ['planner', 'Move planner', 'Your dated checklist from job offer to month 3.', '/singapore-move-planner.html'] },
  { key: 'live', label: 'Live', href: '/live.html', blurb: 'Money, family, life', links: [
      ['Send money to India', '/blog/send-money-from-singapore-to-india.html'], ['Income tax', '/blog/singapore-income-tax-for-indians.html'], ['MRT map and fares', '/blog/singapore-mrt-map-and-guide.html'], ['Indian groceries', '/blog/indian-groceries-in-singapore.html'],
      ['Schools for Indian kids', '/blog/schools-for-indian-kids-in-singapore.html'], ['Healthcare', '/blog/healthcare-in-singapore-for-expats.html'],
      ['Public holidays 2027', '/blog/singapore-public-holidays-2027.html'], ['Things to do this month', '/singapore-this-month.html']],
    tool: ['transfer', 'SGD to INR transfer calculator', 'Today\'s rate and the hidden cost of any transfer quote.', '/sgd-to-inr-transfer-calculator.html'] },
  { key: 'travel', label: 'Travel', href: '/travel.html', blurb: 'Singapore & beyond', links: [
      ['Singapore trip cost', '/blog/singapore-trip-cost-from-india.html'], ['Singapore visa for Indians', '/blog/singapore-visa-for-indians.html'],
      ['5-day itinerary', '/blog/singapore-5-day-itinerary.html'], ['Places to visit', '/blog/places-to-visit-in-singapore.html'],
      ['All destinations', '/destinations/'], ['Visa-free countries', '/blog/visa-free-countries-for-indians.html']],
    tool: ['layover', 'Changi layover planner', 'Airside, Jewel or the city: a plan for your layover.', '/changi-layover-planner.html'] },
];
// Old section keys used by the page builders, mapped to the new menu
const CURRENT = { destinations: 'travel', work: 'brands' };

function header(current = '') {
  const cur = CURRENT[current] || current;
  const mega = (j) => `<div class="nv-mega" role="group" aria-label="${j.label}">
          <div class="nv-links"><a class="nv-all" href="${j.href}">All of ${j.label} →</a>${j.links.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</div>
          <a class="nv-tool" href="${j.tool[3]}"><span class="nv-ic">${icon(j.tool[0], 22)}</span><b>${j.tool[1]}</b><span>${j.tool[2]}</span><em>Try it free →</em></a>
        </div>`;
  const items = JOURNEYS.map((j) => `      <div class="nv nv-${j.key}">
        <a class="nv-a" href="${j.href}"${cur === j.key ? ' aria-current="page"' : ''}><i class="nv-dot" aria-hidden="true"></i>${j.label}<small>${j.blurb}</small></a>
        ${mega(j)}
      </div>`).join('\n');
  return `<header class="hdr" id="hdr">
  <div class="hdr-wrap hdr-in">
    <a href="/" class="site-brand"><img src="/public/images/brand/logo-mark.svg" alt="Love and Layovers logo" width="36" height="36">Love &amp; Layovers</a>
    <button class="theme-btn" id="themeBtn" type="button" aria-label="Switch to dark mode" aria-pressed="false"><svg class="ti-moon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><svg class="ti-sun" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg></button>
    <button class="search-btn" id="searchBtn" type="button" aria-label="Search guides, posts and videos" aria-haspopup="dialog">${ICON_SEARCH}<span class="search-btn-label">Search</span></button>
    <button class="menu-btn" id="menuBtn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="siteNav"><span></span><span></span><span></span></button>
    <nav class="site-nav" id="siteNav" aria-label="Main navigation">
      <span class="nv-grab" aria-hidden="true"></span>
${items}
      <a class="nv-a nv-plain" href="/tools.html"${cur === 'tools' ? ' aria-current="page"' : ''}>Tools</a>
      <a class="nv-a nv-plain" href="/singapore-news.html"${cur === 'news' ? ' aria-current="page"' : ''}>News</a>
      <a class="nv-a nv-plain" href="/hindi.html" lang="hi"${cur === 'hindi' ? ' aria-current="page"' : ''}>हिंदी</a>
      <a class="nv-a nv-plain nv-more" href="/videos.html"${cur === 'videos' ? ' aria-current="page"' : ''}>Videos</a>
      <a class="nv-a nv-plain nv-more" href="/about.html"${cur === 'about' ? ' aria-current="page"' : ''}>About us</a>
      <a href="/media-kit.html" class="site-cta"${cur === 'brands' ? ' aria-current="page"' : ''}>For brands</a>
    </nav>
  </div>
</header>`;
}

function footer() {
  const col = (h, links) => `<div class="ftr-col"><h3>${h}</h3>${links.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</div>`;
  return `<footer class="ftr">
  <div class="ftr-wrap">
    <div class="ftr-grid">
      <div class="ftr-about">
        <a href="/" class="site-brand"><img src="/public/images/brand/logo-mark-light.svg" alt="Love and Layovers logo" width="30" height="30">Love &amp; Layovers</a>
        <p>Sanket &amp; Nikita, an Indian couple in Singapore. Honest guides, free tools and vlogs for Indians moving to, living in and visiting Singapore.</p>
        <div class="ftr-social">
          <a href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1" target="_blank" rel="noopener" aria-label="YouTube">▶ YouTube</a>
          <a href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener" aria-label="Instagram">◎ Instagram</a>
${WA_CHANNEL ? `          <a href="${WA_CHANNEL}" target="_blank" rel="noopener" data-wa-channel aria-label="Follow our WhatsApp Channel">${WA_ICON(14)} Channel</a>\n` : ''}          <a href="${WHATSAPP}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">${WA_ICON(14)} WhatsApp</a>
        </div>
      </div>
      ${col('Move', [['Moving to Singapore', '/move.html'], ['Getting a job', '/blog/how-to-get-a-job-in-singapore.html'], ['Salary &amp; EP calculator', '/singapore-salary-calculator.html'], ['COMPASS calculator', '/compass-score-calculator.html'], ['Where to live', '/blog/where-to-live-in-singapore-for-indians.html'], ['What changes in 2027', '/blog/singapore-changes-2027-for-indians.html']])}
      ${col('Live', [['Living in Singapore', '/live.html'], ['SGD to INR calculator', '/sgd-to-inr-transfer-calculator.html'], ['MRT map', '/blog/singapore-mrt-map-and-guide.html'], ['Singapore news', '/singapore-news.html'], ['This month in Singapore', '/singapore-this-month.html'], ['Indian groceries', '/blog/indian-groceries-in-singapore.html']])}
      ${col('Travel', [['Travel guides', '/travel.html'], ['Trip cost calculator', '/singapore-trip-cost-calculator.html'], ['Changi layover planner', '/changi-layover-planner.html'], ['Destinations', '/destinations/'], ['Visa checker', '/visa-checker.html'], ['Trip finder quiz', '/trip-finder.html']])}
      ${col('More', [['All free tools', '/tools.html'], ['Videos', '/videos.html'], ['Blog', '/blog.html'], ['About us', '/about.html'], ['<span lang="hi">हिंदी गाइड</span>', '/hindi.html']])}
      ${col('Brands', [['Media kit', '/media-kit.html'], ['Indian creators in Singapore', '/indian-creators-singapore.html'], ['Work with us', '/work-with-us.html']])}
    </div>
    <div class="ftr-bottom">
      <span>&copy; <span id="year">${new Date().getUTCFullYear()}</span> Love and Layovers · Sanket &amp; Nikita · <a href="/credits.html">Photo credits</a> · <a href="/about.html#affiliate-disclosure">Partner links</a></span>
      <a class="mail" href="mailto:theloveandlayover@gmail.com">theloveandlayover@gmail.com</a>
    </div>
  </div>
</footer>`;
}

// Theme (issue #57): set data-theme on <html> before the page paints, from the visitor's saved
// choice or their device setting, so dark mode never flashes white.
const THEME_INIT = '<script data-theme-init>(function(){var t;try{t=localStorage.getItem("ll-theme")}catch(e){}if(t!=="dark"&&t!=="light")t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})()</script>';
const HEAD_LINKS = THEME_INIT + '\n<link rel="stylesheet" href="/css/chrome.css?v=20">';
// Self-hosted fonts (css/fonts.css). Preload the two files every page needs first.
const FONTS = '<link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="/fonts/fraunces-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="/css/fonts.css?v=1">';
// Matches the old Google Fonts tags (two preconnects + the stylesheet) so they can be swapped for FONTS
const GOOGLE_FONTS = /(<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n?)?(<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n?)?<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*" rel="stylesheet">/;
// Google Analytics 4 (every page must have this, or its visits and clicks aren't counted)
const GA_ID = 'G-5D7GNE6JQL';
const GA = `<!-- GA loads on first interaction or 3 s after load, so it never slows the first paint; hits queue in dataLayer until then -->
<script>(function(){var d=0;function g(){if(d)return;d=1;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${GA_ID}';document.head.appendChild(s)}['pointerdown','keydown','scroll','touchstart'].forEach(function(e){addEventListener(e,g,{once:true,passive:true})});addEventListener('load',function(){setTimeout(g,3000)})})();</script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${GA_ID}');
</script>`;
const SCRIPT = '<script src="/js/site.js?v=17" defer></script>\n<script src="/js/datadog.js" defer></script>';

module.exports = { JOURNEYS, header, footer, HEAD_LINKS, SCRIPT, WHATSAPP, WA_CHANNEL, waChannelBtn, NEWSLETTER, newsletterBox, GA, GA_ID, FONTS, GOOGLE_FONTS };

// CLI: node scripts/site-chrome.cjs header <current> [cta] | footer
if (require.main === module) {
  const [what, current, cta] = process.argv.slice(2);
  process.stdout.write(what === 'footer' ? footer() : header(current || '', cta ? { cta } : {}));
}
