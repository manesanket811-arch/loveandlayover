// "About the authors" box on every blog post, just above the "Follow our life in Singapore"
// box: photo, who we are, how the guides are kept up to date, and links. Helps readers
// (and Google) see the guides come from first-hand experience. Hindi pages get Hindi text.
// Between <!-- author-box --> markers so re-running updates it. Part of build-all.
// Only facts already published on the site (About page, moving guide) are used here.
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const DIR = path.join(ROOT, 'blog');
const BLOCK = /<!-- author-box -->[\s\S]*?<!-- \/author-box -->\n\n/g;  // with the blank line it adds
const STYLE = '<style>.author-box{display:flex;gap:18px;align-items:flex-start;margin:40px 0 0;padding:22px;border:1px solid var(--line,#e8e2d9);border-radius:20px;background:var(--card, #fff)}.author-box img{width:88px;height:88px;border-radius:50%;object-fit:cover;flex:none}.author-box .ab-k{font-size:.74rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--accent,#b5561a)}.author-box h2{margin:4px 0 6px!important;font-size:1.25rem!important}.author-box p{margin:0 0 10px!important;font-size:.95rem!important;line-height:1.6!important;color:var(--ink-soft,#3a4352)}.author-box .ab-links{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:.9rem;font-weight:700}@media (max-width:560px){.author-box{flex-direction:column;gap:12px}.author-box img{width:72px;height:72px}}</style>';

const TEXT = {
  en: { k: 'About the authors', h: 'Sanket & Nikita',
    p: "We're an Indian (Marathi) couple who moved from India to Singapore for Sanket's job. We write these guides from our own experience of living here and travelling from here, check the details against official sources, and update them when rules or prices change.",
    about: 'About us', yt: 'Our YouTube', call: 'Ask us on a free call' },
  hi: { k: 'लेखकों के बारे में', h: 'संकेत और निकिता',
    p: 'हम एक भारतीय (मराठी) कपल हैं, जो संकेत की नौकरी के लिए भारत से सिंगापुर आए। ये गाइड हम यहाँ रहने और यहाँ से घूमने के अपने अनुभव से लिखते हैं, ऑफ़िशियल स्रोतों से जानकारी जाँचते हैं, और नियम या दाम बदलने पर अपडेट करते हैं।',
    about: 'हमारे बारे में', yt: 'हमारा YouTube', call: 'फ़्री कॉल पर पूछें' },
};

let added = 0, changed = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.html'))) {
  const p = path.join(DIR, f);
  let h = fs.readFileSync(p, 'utf8');
  const before = h;
  h = h.replace(/\n+(<!-- author-box -->)/g, '\n$1').replace(BLOCK, '');
  if (h.includes('<div class="post-follow">')) {
    const lang = (h.match(/<html lang="([a-z]+)"/) || [])[1] === 'hi' ? 'hi' : 'en';
    const t = TEXT[lang];
    const box = `<!-- author-box -->${STYLE}
<aside class="author-box" aria-label="${t.k}">
  <img src="/assets/self/authors.webp" alt="Sanket and Nikita" width="88" height="88" loading="lazy">
  <div><div class="ab-k">${t.k}</div><h2>${t.h}</h2><p>${t.p}</p>
  <div class="ab-links"><a href="/about.html">${t.about} →</a><a href="https://www.youtube.com/@LoveAndLayover" target="_blank" rel="noopener">${t.yt} →</a><a href="/ask-us.html">${t.call} →</a></div></div>
</aside>
<!-- /author-box -->`;
    h = h.replace('<div class="post-follow">', box + '\n\n<div class="post-follow">');
    added++;
  }
  if (h !== before) { fs.writeFileSync(p, h); changed++; }
}
console.log(`author box on ${added} posts (${changed} files changed)`);
