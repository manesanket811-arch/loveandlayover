// Build blog posts (blog/<slug>.html) from data/posts/<slug>.json, in the same design
// as the rest of the blog: photo header, contents list, FAQs, related posts.
// Usage: node scripts/build-posts.cjs [slug…]   then: node scripts/apply-affiliates.cjs
// (apply-affiliates adds the Klook box for posts listed in data/klook.json).
//
// Post fields: slug, title (≤ 60 chars), description (≤ 155), h1, h1Html (optional, may
// hold <em>), crumb, dek, read (minutes), hero (key in images/destinations/credits.json),
// videoKeywords, about (schema.org things), related (3 post slugs), published, modified,
// body (HTML: p, h2, h3, ul, table in .table-wrap, .tip, .note, .place, .cost-cards),
// faq ([question, answer] pairs, optional).
const fs = require('fs');
const path = require('path');
const { timed } = require('./timed.cjs');
const rents = require('./rents.cjs');
const prices = require('./prices.cjs');
const tariffs = require('./tariffs.cjs');
const fx = require('./fx.cjs');
const grocery = require('./grocery.cjs');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS, waChannelBtn, newsletterBox } = require('./site-chrome.cjs');
const { altFor } = require('./image-alts.cjs');

const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');  // ROOT = the published site folder
const SITE = 'https://www.loveandlayover.in';
const DATA = path.join(REPO, 'data', 'posts');
const credits = JSON.parse(fs.readFileSync(path.join(ROOT, 'images', 'destinations', 'credits.json'), 'utf8'));
// Videos: put {{video:ID}} in the body where a player should go (ID from videos-data.json).
// Each renders a real lazy-loaded player (see video-embed.cjs).
// The older form, "video": "ID" with {{video}} in the body, still works.
const VE = require('./video-embed.cjs');

// One clear next step inside the most-read guides (data/next-steps.json)
const NEXT = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'next-steps.json'), 'utf8')).guides;

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s = '') => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
const strip = (h = '') => unesc(h.replace(/<[^>]+>/g, '')).trim();
const slugify = (t) => strip(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;
// Interface text for posts in other languages ("lang": "hi" in the post JSON)
const UI = {
  en: { faq: 'FAQs', read: 'min read', updated: 'Updated', by: 'By Sanket &amp; Nikita, living in Singapore', follow: 'Follow our life in Singapore',
        followText: 'We live here and film it: new food finds, travel films and our Life in Singapore vlog series.', sub: 'Subscribe on YouTube', ig: 'Follow on Instagram',
        toc: 'On this page', next: 'Next step', more: 'Keep planning', note: (d) => `Prices and opening details change often. Figures here are approximate as of ${d}, so please check official websites before you book.` },
  hi: { faq: 'अक्सर पूछे जाने वाले सवाल', read: 'मिनट में पढ़ें', updated: 'अपडेट', by: 'संकेत और निकिता, सिंगापुर से', follow: 'सिंगापुर में हमारी ज़िंदगी देखें',
        followText: 'हम सिंगापुर में रहते हैं और यहाँ की ज़िंदगी, खाना और घूमने की जगहें फ़िल्म करते हैं।', sub: 'YouTube पर सब्सक्राइब करें', ig: 'Instagram पर फ़ॉलो करें',
        next: 'अगला कदम', toc: 'इस पेज पर', more: 'आगे की प्लानिंग', note: (d) => `दाम और समय बदलते रहते हैं। ये आँकड़े ${d} के अनुमान हैं, बुकिंग से पहले ऑफ़िशियल वेबसाइट ज़रूर देखें।` },
};
const u0 = (p) => `/blog/${p.slug}.html`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const posts = {};
for (const f of fs.readdirSync(DATA).filter(f => f.endsWith('.json'))) {
  const p = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  posts[p.slug] = p;
}

// Card image and title for "Keep planning": posts built here use their own data,
// other pages come from the blog listing data (data/blog.json).
const BLOG = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'blog.json'), 'utf8')).posts;
// Each guide's topic, from the same list: a standard article tag, also used by src/js/datadog.js
const TOPIC = {};
for (const s of JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'blog.json'), 'utf8')).sections) for (const u of s.posts) TOPIC[u] = TOPIC[u] || s.kicker;
const LISTED = {};
for (const [href, c] of Object.entries(BLOG)) { const m = href.match(/^\/blog\/([\w-]+)\.html$/); if (m) LISTED[m[1]] = { img: c.img, title: c.title }; }
function card(slug) {
  const p = posts[slug];
  let c = p ? { img: `/images/destinations/thumbs/${p.hero}.webp`, title: p.h1 } : LISTED[slug];
  if (!c && fs.existsSync(path.join(ROOT, 'blog', `${slug}.html`))) {
    // Not in the listing grid (e.g. the featured post): read the page itself
    const html = fs.readFileSync(path.join(ROOT, 'blog', `${slug}.html`), 'utf8');
    const pre = (html.match(/<link rel="preload" as="image" href="([^"]+)"/) || [])[1];
    const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
    if (pre && h1) c = { img: pre.replace('/images/destinations/', '/images/destinations/thumbs/'), title: strip(h1) };
  }
  if (!c) throw new Error(`related post "${slug}" not found`);
  const img = fs.existsSync(path.join(ROOT, c.img)) ? c.img : c.img.replace('/thumbs/', '/');
  return `<a class="post" href="/blog/${slug}.html"><div class="post-img"><img src="${img}" alt="${esc(altFor(img))}" loading="lazy" width="640" height="400"></div><div class="post-body"><h3>${esc(c.title)}</h3></div></a>`;
}

function build(p) {
  for (const k of ['slug', 'title', 'description', 'h1', 'dek', 'hero', 'body', 'related', 'published']) if (!p[k]) throw new Error(`${p.slug || '?'}: missing ${k}`);
  if (p.title.length > 60) throw new Error(`${p.slug}: title is ${p.title.length} chars (max 60)`);
  if (p.description.length > 155) throw new Error(`${p.slug}: description is ${p.description.length} chars (max 155)`);
  const c = credits[p.hero];
  if (!c) throw new Error(`${p.slug}: no photo credit for ${p.hero}`);

  const url = `${SITE}/blog/${p.slug}.html`;
  const img = `/images/destinations/${p.hero}.webp`;
  const ogFile = `/images/og/blog-${p.slug}.jpg`;
  const og = SITE + (fs.existsSync(path.join(ROOT, ogFile)) ? ogFile : img);
  const modified = p.modified || p.published;
  const [y, mo] = modified.split('-');
  const faq = (p.faq || []).map(([q, a]) => [q, fx.fill(tariffs.fill(prices.fill(rents.fill(a))))]);
  const lang = p.lang || 'en', T = UI[lang] || UI.en;
  // hreflang links between language versions: "alternates": { "en": "/blog/x.html", "hi": "/blog/y.html" }
  const alt = p.alternates ? Object.entries(p.alternates).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${u}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}${p.alternates.en || u0(p)}">\n` : '';

  // ids on headings and the contents list
  const toc = [];
  const seen = new Set();
  let body = grocery.fill(fx.fill(tariffs.fill(prices.fill(rents.fill(timed(p.body)))))).trim().replace(/<h2(?: id="([\w-]+)")?>([\s\S]*?)<\/h2>/g, (m, given, t) => {
    let id = given || slugify(t) || 'section'; while (seen.has(id)) id += '-2'; seen.add(id);
    toc.push([id, strip(t)]);
    return `<h2 id="${id}">${t}</h2>`;
  });
  if (faq.length) toc.push(['faq', T.faq]);
  const next = NEXT[p.slug];
  if (next) {
    const h = `<h2 id="${next.before}">`;
    if (!body.includes(h)) throw new Error(`${p.slug}: no heading "${next.before}" for its next step (data/next-steps.json)`);
    body = body.replace(h, () => `<a class="next-step" href="${next.to}"><small>${T.next}</small><b>${esc(next.title)}</b><span>${esc(next.text)}</span></a>\n${h}`);
  }

  // Our own notes ("Our home", "What surprised us most"…) get the magazine pull-quote style (issue #56)
  body = body.replace(/<div class="place"><h3>(?=(?:Our |What we |What surprised us))/g, '<div class="place ours"><h3>');
  let bodyV = p.video ? body.replace('{{video}}', `{{video:${p.video}}}`) : body;
  if (p.video && bodyV === body) throw new Error(`${p.slug}: has a video but no {{video}} in the body`);
  const vids = [...new Set([...bodyV.matchAll(/\{\{video:([\w-]{11})\}\}/g)].map(m => m[1]))].map(id => VE.getVideo(id, p.slug));
  const hasVid = vids.length > 0;
  bodyV = bodyV.replace(/\{\{video:([\w-]{11})\}\}/g, (m, id) => VE.player(VE.getVideo(id, p.slug)));
  if (hasVid) bodyV = bodyV.replace('<figure class="post-video">', VE.STYLE + '\n<figure class="post-video">');

  const posting = {
    '@context': 'https://schema.org', '@type': p.news ? 'NewsArticle' : 'BlogPosting', headline: p.h1, description: p.description, image: og,
    datePublished: p.published, dateModified: modified,
    author: [{ '@type': 'Person', '@id': `${SITE}/#sanket`, name: 'Sanket Mane' }, { '@type': 'Person', '@id': `${SITE}/#nikita`, name: 'Nikita' }],
    publisher: { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Love and Layovers', logo: { '@type': 'ImageObject', url: `${SITE}/public/images/brand/logo-512.png` } },
    mainEntityOfPage: url, inLanguage: lang, ...(p.about ? { about: p.about } : {}),
  };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
    p.news ? { '@type': 'ListItem', position: 2, name: 'Singapore News', item: `${SITE}/singapore-news.html` } : { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog.html` },
    { '@type': 'ListItem', position: 3, name: p.h1, item: url }] };
  const faqLd = faq.length ? ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) }) + '\n' : '';

  const page = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
${alt}<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="article:published_time" content="${p.published}">${TOPIC[`/blog/${p.slug}.html`] ? `\n<meta property="article:section" content="${TOPIC[`/blog/${p.slug}.html`].replace(/&/g, '&amp;')}">` : ''}
<meta property="article:modified_time" content="${modified}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" as="image" href="${img}" type="image/webp">
${FONTS}
${ld(posting)}
${faqLd}${ld(crumbs)}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=12">
<style>
  .posts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
  .posts .post { display: flex; flex-direction: column; background: var(--card, #fff); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; transition: transform .25s ease, box-shadow .25s ease; }
  .posts .post:hover { transform: translateY(-4px); box-shadow: var(--shadow); }
  .posts .post-img { aspect-ratio: 16 / 10; overflow: hidden; background: var(--sand); }
  .posts .post-img img { width: 100%; height: 100%; object-fit: cover; }
  .posts .post-body { padding: 16px 18px 18px; }
  .posts .post-body h3 { font-family: var(--sans); font-size: 1.02rem; font-weight: 700; line-height: 1.35; }
  @media (max-width: 860px) { .posts { grid-template-columns: 1fr; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header(p.news ? 'news' : 'blog')}

<main id="main">
<section class="post-hero" style="background-image: url('${img}')">
  <div class="wrap">
    <nav class="post-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${p.news ? '<a href="/singapore-news.html">Singapore News</a>' : '<a href="/blog.html">Blog</a>'} › ${esc(p.crumb || p.h1)}</nav>
    <h1>${p.h1Html || esc(p.h1)}</h1>
    <p class="dek">${p.dek}</p>
    <div class="post-meta-row">${p.news ? `<span>News · ${esc(p.newsTopic || 'Singapore')}</span>` : ''}<span>${p.read || 5} ${T.read}</span><span>${T.updated} ${p.news ? `${+modified.split('-')[2]} ` : ''}${MONTHS[+mo - 1]} ${y}</span><span class="by"><img src="/assets/self/authors.webp" alt="" width="22" height="22">${T.by}</span></div>
  </div>
  <span class="post-photo-credit">Photo: <a href="${esc(c.page)}" rel="noopener" target="_blank">${esc(String(c.artist).slice(0, 40))}</a>, ${esc(c.license)}</span>
</section>

<div class="wrap post-layout">
  <article class="post-body">
${bodyV}
${faq.length ? `
<h2 id="faq">${T.faq}</h2>
<div class="post-faq">
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('\n')}
</div>
` : ''}
${hasVid ? '' : `<aside class="ll-video" data-keywords="${esc(p.videoKeywords || '')}" aria-label="Related video"></aside>`}

${p.lang === 'hi' ? '' : newsletterBox()}
<div class="post-follow">
  <h2>${T.follow}</h2>
  <p>${T.followText}</p>
  <div class="row">
    <a class="btn btn-yt" href="https://www.youtube.com/@LoveAndLayover?sub_confirmation=1" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> ${T.sub}</a>
    <a class="btn btn-ig" href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">${T.ig}</a>
${waChannelBtn() ? `    ${waChannelBtn()}\n` : ''}  </div>
</div>
<p class="updated">${T.note(`${MONTHS[+mo - 1]} ${y}`)}</p>
  </article>
  <aside class="toc" aria-label="On this page">
    <h2>${T.toc}</h2>
    <ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol>
  </aside>
</div>

<section class="related">
  <div class="wrap">
    <h2>${T.more}</h2>
    <div class="posts">${p.related.map(card).join('')}</div>
  </div>
</section>
</main>

${footer()}

${SCRIPT}
<script src="/js/related-video.js" defer></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, 'blog', `${p.slug}.html`), page);
}

const only = process.argv.slice(2);
const list = Object.values(posts).filter(p => !only.length || only.includes(p.slug));
list.forEach(build);
console.log(`Built ${list.length} blog posts from data/posts`);
