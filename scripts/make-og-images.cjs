// Make social share images (1200×630 JPEG, shown when a link is shared on WhatsApp,
// Facebook, X…) for blog posts that don't have one: images/og/blog-<slug>.jpg.
// Each card is the post's hero photo with a dark gradient, the title (Hindi posts use a
// Devanagari font) and the site name. build-posts picks the file up automatically.
//
// Needs Playwright (Chromium), so it isn't part of build-all. Run after adding a post:
//   node scripts/make-og-images.cjs                 (posts without an image)
//   node scripts/make-og-images.cjs slug [slug…]    (redo specific posts)
// Extra pages that aren't posts are listed in EXTRA below.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('playwright');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const POSTS = path.join(REPO, 'data', 'posts');
const OG = path.join(ROOT, 'images', 'og');
const EXTRA = [
  { file: 'hindi.jpg', title: 'सिंगापुर, आसान हिंदी में', kicker: 'हिंदी गाइड · नौकरी, वीज़ा, सैलरी', hero: 'gardens-by-the-bay-hero', lang: 'hi' },
  { file: 'move.jpg', title: 'Your move to Singapore, step by step', kicker: 'Moving to Singapore from India', hero: 'singapore-hdb-hero', lang: 'en' },
  { file: 'live.jpg', title: 'Life in Singapore, made easier', kicker: 'Living in Singapore as an Indian', hero: 'singapore-hero', lang: 'en' },
  { file: 'travel.jpg', title: 'Singapore and beyond, planned for you', kicker: 'Travel guides for Indians', hero: 'gardens-by-the-bay-hero', lang: 'en' },
  { file: 'sgd-to-inr-transfer-calculator.jpg', title: 'SGD to INR Transfer Calculator', kicker: 'Sending money to India · Free tool', hero: 'singapore-hero', lang: 'en' },
  { file: 'indian-creators-singapore.jpg', title: 'Indian creators in Singapore', kicker: 'For brands & agencies', hero: 'singapore-hero', lang: 'en' },
  { file: 'media-kit.jpg', title: 'Love & Layovers media kit', kicker: 'For brands · Singapore creators', hero: 'singapore-hero', lang: 'en' },
  { file: 'compass-score-calculator.jpg', title: 'COMPASS Score Calculator', kicker: 'Singapore Employment Pass · Free tool', hero: 'singapore-hero', lang: 'en' },
  { file: 'tools.jpg', title: 'Free tools for your Singapore plans', kicker: 'Calculators & planners · Free', hero: 'singapore-hero', lang: 'en' },
  { file: 'singapore-area-finder.jpg', title: 'Which area of Singapore suits you?', kicker: 'Area finder · Free tool', hero: 'singapore-hdb-hero', lang: 'en' },
  { file: 'singapore-today.jpg', title: 'What can I do in Singapore today?', kicker: 'Day planner · Free tool', hero: 'merlion-hero', lang: 'en' },
  { file: 'singapore-leave-planner.jpg', title: '3 days of leave, 9 days off', kicker: 'Leave planner 2027 · Free tool', hero: 'gardens-by-the-bay-hero', lang: 'en' },
  { file: 'changi-layover-planner.jpg', title: 'Changi Layover Planner', kicker: 'Free tool · Singapore layovers', hero: 'jewel-changi-hero', lang: 'en' },
];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function card({ title, kicker, hero, lang }) {
  const img = 'file://' + path.join(ROOT, 'images', 'destinations', `${hero}.webp`);
  const font = 'file://' + path.join(ROOT, 'fonts', 'fraunces-latin-opsz-normal.woff2');
  const titleFont = lang === 'hi' ? '"FreeSans", "Noto Sans Devanagari", sans-serif' : '"Fraunces", Georgia, serif';
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
  @font-face { font-family: Fraunces; src: url('${font}') format('woff2'); font-weight: 100 900; }
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; font-family: Inter, "FreeSans", sans-serif; }
  .c { position: relative; width: 1200px; height: 630px; background: var(--deep, #0a1628) url('${img}') center / cover; overflow: hidden; }
  .c::before { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,22,40,.95) 0%, rgba(10,22,40,.82) 48%, rgba(10,22,40,.25) 100%); }
  .in { position: absolute; left: 72px; right: 300px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; color: #fff; }
  .k { color: #f0a559; font-weight: 800; font-size: 26px; letter-spacing: .1em; text-transform: uppercase; margin-bottom: 22px; }
  h1 { font-family: ${titleFont}; font-weight: ${lang === 'hi' ? 700 : 900}; font-size: ${title.length > 48 ? 56 : 66}px; line-height: ${lang === 'hi' ? 1.3 : 1.08}; }
  .b { position: absolute; left: 72px; bottom: 44px; font-weight: 700; font-size: 26px; color: rgba(255,255,255,.88); }
  .b span { color: #f0a559; }
</style></head><body><div class="c"><div class="in"><div class="k">${esc(kicker)}</div><h1>${esc(title)}</h1></div>
<div class="b">Love &amp; Layovers · <span>loveandlayover.in</span></div></div></body></html>`;
}

(async () => {
  const only = process.argv.slice(2);
  const jobs = [];
  for (const f of fs.readdirSync(POSTS).filter(f => f.endsWith('.json'))) {
    const p = JSON.parse(fs.readFileSync(path.join(POSTS, f), 'utf8'));
    const out = path.join(OG, `blog-${p.slug}.jpg`);
    if (only.length ? !only.includes(p.slug) : fs.existsSync(out)) continue;
    const lang = p.lang || 'en';
    jobs.push({ out, title: p.h1, hero: p.hero, lang,
      kicker: p.news ? `Singapore news · ${p.newsTopic || 'Update'}` : lang === 'hi' ? 'हिंदी गाइड · Singapore' : 'Guide · Singapore' });
  }
  for (const e of EXTRA) {
    const out = path.join(OG, e.file);
    if (only.length ? !only.includes(e.file.replace(/\.jpg$/, '')) : fs.existsSync(out)) continue;
    jobs.push({ out, ...e });
  }
  if (!jobs.length) return console.log('share images: nothing to make');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const j of jobs) {
    // load from a file so the file:// photo and font are allowed
    const tmp = path.join(os.tmpdir(), 'll-og-card.html');
    fs.writeFileSync(tmp, card(j));
    await page.goto('file://' + tmp, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: j.out, type: 'jpeg', quality: 84 });
    console.log('✓', path.relative(ROOT, j.out));
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
