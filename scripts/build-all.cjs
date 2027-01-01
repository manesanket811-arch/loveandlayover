// Rebuild every generated part of the site, in dependency order. Safe to run any time:
// running it twice in a row changes nothing. Used by .github/workflows/rebuild-site.yml
// (on every push that touches data or scripts) and by the scheduled Claude tasks.
// Usage: node scripts/build-all.cjs
const { execFileSync } = require('child_process');
const path = require('path');

const STEPS = [
  'build-visa-free-post',  // data/posts/visa-free-countries-for-indians.json from the guides
  'build-posts',           // blog/*.html from data/posts
  'build-mrt-map',         // MRT map (images/mrt) and the route planner's network (mrt-network.json)
  'build-home',            // index.html (v2 homepage; marker sections are filled by the steps below)
  'build-shop',            // ask-us pages from data/shop.json (feature/shop only)
  'apply-affiliates',      // Klook boxes, partner links, WhatsApp Channel buttons
  'apply-call-cta',        // 'Book a free call' button in each post's follow box (after build-posts)
  'build-news',            // singapore-news.html + homepage news strip
  'build-salary-calc',     // singapore-salary-calculator.html
  'build-salary-by-job',   // singapore-salary-by-job.html from data/salary-by-job.json (issue #83)
  'build-move-planner',    // singapore-move-planner.html (personal move plan, issue #52)
  'build-area-finder',     // singapore-area-finder.html from data/areas.json (issue #99)
  'build-today',           // singapore-today.html from data/today-places.json (issue #117)
  'build-leave-planner',   // singapore-leave-planner.html (issue #87)
  'build-malaysia-trip',   // malaysia-trip-checker.html (issue #76)
  'build-month-events',    // singapore-this-month.html + singapore-events/*
  'build-directory',       // singapore-directory.html from data/directory.json (only once it has listings)
  'build-indian-places',   // singapore-indian-places.html from data/singapore-indian-places.json
  'build-redirects',       // forwarding pages for retired URLs
  'apply-site-chrome',     // shared header/footer on hand-written pages
  'build-guides',          // destinations/<slug>.html
  'build-destinations',    // destinations/index.html, visa-checker.html, homepage globe, Travel page month picks
  'build-home-map',        // homepage 'Our journey so far' map
  'build-trip-finder',     // trip-finder.html
  'build-photo-credits',   // credits.html
  'fix-alts',              // alt text on images
  'build-video-pages',     // videos/*.html (after fix-alts, as in update-videos.yml)
  'build-videos-index',    // videos.html (v2, every video card in the HTML)
  'build-page-videos',     // YouTube players in hand-written blog pages (after videos-data)
  'build-blog',            // blog.html
  'build-transfer-calc',   // SGD→INR rate (data/fx.json) baked into the transfer calculator
  'build-hubs',            // move.html, live.html, travel.html (journey hubs)
  'build-media-kit',       // numbers block on media-kit.html (data/channel-stats.json + site counts)
  'apply-author-box',      // 'About the authors' box above the follow box on every post
  'apply-lang-switch',     // EN | हिंदी switch on guides that have a translation
  'apply-hindi-links',     // 'हिंदी में' line on English pages with a Hindi guide on the topic (data/hindi-links.json)
  'apply-mobile-heroes',   // phone-sized header photos (images/destinations/m, from make-mobile-heroes)
  'apply-journey',         // journey tag on every header (colours + menu highlight), after all builders
  'build-sitemap',         // sitemap.xml
  'build-search-index',    // search-index.json
  'build-chat-index',      // chat-index.json: questions and pages for the chat helper
  'stamp-assets',          // content-hash ?v= cache-busting on /css/* and /js/*
  'build-owner-map',       // docs/SITE-MAP.md, the owner's map of the site (not published)
];

for (const step of STEPS) {
  const out = execFileSync(process.execPath, [path.join(__dirname, `${step}.cjs`)], { encoding: 'utf8' }).trim().split('\n').pop();
  console.log(`✓ ${step.padEnd(22)} ${out}`);
}
