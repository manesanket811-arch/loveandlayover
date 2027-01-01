// Journey hubs (issue #29): move.html, live.html and travel.html, built from the site's data on
// the v2 design system (css/hub.css). Each hub leads with its tools and best guides, plus a live
// "Singapore now" strip (exchange rate, next public holiday, weather, latest news).
// Usage: node scripts/build-hubs.cjs
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { board, boardJs } = require('./departure-board.cjs');
const { icon } = require('./icons.cjs');

const SITE = 'https://www.loveandlayover.in';
const blog = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'blog.json'), 'utf8'));
const videos = JSON.parse(fs.readFileSync(path.join(ROOT, 'videos-data.json'), 'utf8'));
const fx = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'fx.json'), 'utf8'));
const newsDir = path.join(REPO, 'data', 'news-daily');
const news = JSON.parse(fs.readFileSync(path.join(newsDir, fs.readdirSync(newsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().pop()), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const post = (url) => blog.posts[url];

// Public holidays for the countdown: read from the 2027 holidays guide's table, plus Christmas 2026
function holidays() {
  const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
  const out = [{ n: 'Christmas Day', d: '2026-12-25' }];
  try {
    const body = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'posts', 'singapore-public-holidays-2027.json'), 'utf8')).body;
    for (const m of body.matchAll(/<tr><td>(.*?)<\/td><td>\w{3} (\d{1,2}) (\w{3})\*?<\/td><\/tr>/g)) {
      out.push({ n: m[1].replace(/<[^>]+>/g, ''), d: `2027-${MON[m[3]]}-${m[2].padStart(2, '0')}` });
    }
  } catch (e) { /* the strip falls back to the holidays link */ }
  return out;
}

const TOOLS = {
  planner: { j: 'move', ic: 'planner', name: 'Personal move planner', d: 'Your dated checklist from job offer to month 3, with costs.', url: '/singapore-move-planner.html', cta: 'Plan my move' },
  area: { j: 'move', ic: 'area', name: 'Area finder', d: 'Three areas that fit your rent, office and family.', url: '/singapore-area-finder.html', cta: 'Find my area' },
  jobs: { j: 'move', ic: 'salary', name: 'Salary by job', d: 'What 523 jobs pay in Singapore, in S$ and rupees.', url: '/singapore-salary-by-job.html', cta: 'Find my job' },
  salary: { j: 'move', ic: 'salary', name: 'Salary & EP calculator', d: 'Take-home pay, EP eligibility and savings, in S$ and rupees.', url: '/singapore-salary-calculator.html', cta: 'Check my offer' },
  compass: { j: 'move', ic: 'compass', name: 'COMPASS score calculator', d: 'Estimate your Employment Pass points. 40 to pass.', url: '/compass-score-calculator.html', cta: 'Estimate my score' },
  transfer: { j: 'live', ic: 'transfer', name: 'SGD to INR transfer calculator', d: "Today's rate and the hidden cost of any transfer quote.", url: '/sgd-to-inr-transfer-calculator.html', cta: 'Check my transfer' },
  leave: { j: 'live', ic: 'month', name: 'Leave planner 2027', d: 'The best days to take leave around the public holidays.', url: '/singapore-leave-planner.html', cta: 'Plan my leave' },
  month: { j: 'live', ic: 'month', name: 'Things to do this month', d: 'Events, festivals and free things to do in Singapore.', url: '/singapore-this-month.html', cta: "See what's on" },
  news: { j: 'live', ic: 'news', name: 'Daily Singapore briefing', d: 'The news that matters to Indians in Singapore, every morning.', url: '/singapore-news.html', cta: 'Read today' },
  today: { j: 'travel', ic: 'today', name: 'What to do today', d: 'A timed Singapore plan for your weather, budget and company.', url: '/singapore-today.html', cta: 'Plan my day' },
  trip: { j: 'travel', ic: 'trip', name: 'Singapore trip cost', d: 'Your trip budget from India, in rupees.', url: '/singapore-trip-cost-calculator.html', cta: 'Plan my budget' },
  layover: { j: 'travel', ic: 'layover', name: 'Changi layover planner', d: 'Airside, Jewel or the city: a plan for your layover.', url: '/changi-layover-planner.html', cta: 'Plan my layover' },
  visa: { j: 'travel', ic: 'visa', name: 'Visa checker for Indians', d: 'Visa-free, on arrival or e-visa, for any country.', url: '/visa-checker.html', cta: 'Check a visa' },
  malaysia: { j: 'travel', ic: 'visa', name: 'Malaysia trip checker', d: 'Your dates in, your answer out: visa, last day to apply and cost.', url: '/malaysia-trip-checker.html', cta: 'Check my trip' },
  finder: { j: 'travel', ic: 'finder', name: 'Trip finder quiz', d: 'Six questions, destination ideas that fit.', url: '/trip-finder.html', cta: 'Find my trip' },
};
const J = { move: 'Move', live: 'Live', travel: 'Travel' };
// Sections other scripts fill on travel.html (journey map: build-home-map; Klook picks: apply-affiliates).
// Keep their last content so a hubs-only rebuild doesn't blank them.
const TRAVEL_OLD = fs.existsSync(path.join(ROOT, 'travel.html')) ? fs.readFileSync(path.join(ROOT, 'travel.html'), 'utf8') : '';
const keepTravel = (name) => { const m = TRAVEL_OLD.match(new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`)); return m ? m[0] : `<!-- ${name}:start --><!-- ${name}:end -->`; };

// Passport stamps (issue #53): every country we have filmed. India and Singapore are home; any other
// destination gets a stamp as soon as a video title names it (or one of its places), so the strip
// grows by itself when update-videos.yml adds a new trip.
const DEST = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'destinations.json'), 'utf8')).destinations;
const PLACES = { malaysia: 'Kuala Lumpur|Genting|Batu Caves|Johor|Melaka|Malacca|Penang|Langkawi', indonesia: 'Bintan|Batam|Bali' };
function stamps() {
  const vids = (Array.isArray(videos) ? videos : videos.videos) || [];
  const count = (re) => vids.filter((v) => re.test(v.title)).length;
  const out = [
    { name: 'India', tag: 'Home', note: 'Where it all began', href: '/destinations/india.html' },
    { name: 'Singapore', tag: 'Home now', n: count(/singapore/i), href: '/destinations/singapore.html' },
  ];
  for (const [slug, d] of Object.entries(DEST)) {
    if (slug === 'india' || slug === 'singapore') continue;
    const re = new RegExp(`\\b(${d.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${PLACES[slug] ? '|' + PLACES[slug] : ''})\\b`, 'i');
    const n = count(re);
    if (n) out.push({ name: d.name, n, href: `/destinations/${slug}.html` });
  }
  return out;
}
const stampsSection = () => {
  const list = stamps();
  return `<section class="sec sec-sand"><div class="wrap">
    <div class="sec-h"><div><span class="kicker">Our passport so far</span><h2>${list.length} countries and counting</h2><p>Each stamp is a country we've called home or filmed. A new one appears here after every new trip video. Tap one for the guide.</p></div><a class="more" href="/videos.html">All our videos →</a></div>
    <div class="stamps">${list.map((s) => `<a class="stamp" href="${s.href}"><span><small>${s.tag || 'Filmed'}</small><b>${esc(s.name)}</b><span>${s.n ? `${s.n} video${s.n > 1 ? 's' : ''}` : esc(s.note)}</span></span></a>`).join('')}</div>
  </div></section>`;
};
const toolCard = (t) => `<a class="tool" href="${t.url}"><span class="ic ic-${t.j}">${icon(t.ic)}</span><span class="t t-${t.j}">${J[t.j]}</span><h3>${esc(t.name)}</h3><p>${esc(t.d)}</p><span class="cta">${esc(t.cta)} →</span></a>`;
const card = (url, topic) => { const p = post(url); if (!p) return ''; return `<a class="card" href="${url}"${topic ? ` data-topic="${topic}"` : ''}><div class="img" style="background-image:url('${p.img}')" role="img" aria-label="${esc(p.alt || '')}"></div><div class="body">${p.chips && p.chips[0] ? `<span class="chip">${esc(p.chips[0])}</span>` : ''}<h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></div></a>`; };
const row = (url) => { const p = post(url); if (!p) return ''; return `<a class="row" href="${url}"><img src="${p.img}" alt="" loading="lazy" width="76" height="54"><span><b>${esc(p.title)}</b><small>${esc(p.meta || p.date || '')}</small></span></a>`; };
const B = (slug) => `/blog/${slug}.html`;

function sgNow() {
  const lead = news.items[0];
  const hol = holidays();
  return `<div class="sg-now" data-sg-now data-fx="${fx.sgdInr}" data-holidays='${JSON.stringify(hol).replace(/'/g, '&#39;')}'>
      <a href="/singapore-today.html" data-now="weather"><small><i class="pulse" aria-hidden="true"></i>Singapore now</small><b>${new Date().getUTCFullYear()}</b><span>See what you can do today →</span></a>
      <a href="/sgd-to-inr-transfer-calculator.html" data-now="fx"><small>S$1 in rupees</small><b>₹${Number(fx.sgdInr).toFixed(2)}</b><span>Check a transfer quote →</span></a>
      <a href="/blog/singapore-public-holidays-2027.html" data-now="holiday"><small>Next public holiday</small><b>See the dates</b><span>Singapore public holidays</span></a>
      <a href="/singapore-news.html#briefing" data-now="news"><small>Today's briefing</small><b style="font-size:1rem;font-family:var(--sans);font-weight:800">${esc(lead.headline)}</b><span>${esc(lead.source)}</span></a>
    </div>`;
}

function topicCards(groups, color) {
  const tabs = `<div class="htabs" data-htabs style="--c:${color}" role="toolbar" aria-label="Filter guides"><button type="button" aria-pressed="true" data-t="all">All</button>${groups.map((g) => `<button type="button" aria-pressed="false" data-t="${g.id}">${g.label}</button>`).join('')}</div>`;
  const seen = new Set();
  const cards = groups.flatMap((g) => g.urls.filter((u) => { if (seen.has(u)) return false; seen.add(u); return true; }).map((u) => card(u, g.id))).join('');
  return `${tabs}<div class="cards" data-hcards>${cards}</div>`;
}

// Decorative boarding pass in each hub header (issue #53): [from, from city, to, to city, class, gate, stub]
const boardingPass = (bp) => bp ? `<div class="bp" aria-hidden="true"><div class="bp-top"><span>Boarding pass</span><span>Love &amp; Layovers</span></div><div class="bp-route"><b>${bp[0]}</b><i><span>✈</span></i><b>${bp[2]}</b></div><div class="bp-cities"><span>${bp[1]}</span><span>${bp[3]}</span></div><div class="bp-meta"><span><small>Passenger</small>You</span><span><small>Class</small>${bp[4]}</span><span><small>Gate</small>${bp[5]}</span></div><div class="bp-stub">${bp[6]}</div></div>` : '';

// Words around the content, per language (hindi.html is in Hindi)
const TX = {
  en: { faqH: 'Questions we get asked', still: 'Still have questions?', call: 'Book a free 30-minute video call with us, in English, Hindi or Marathi.', book: 'Book a free call' },
  hi: { faqH: 'लोग हमसे ये पूछते हैं', still: 'और कोई सवाल है?', call: 'हमारे साथ 30 मिनट की मुफ़्त वीडियो कॉल बुक करें, हिंदी, मराठी या अंग्रेज़ी में।', book: 'मुफ़्त कॉल बुक करें' },
};
function page({ slug, journey, title, desc, h1, crumb, kicker, lead, img, color, chips, body, faqs, pass, lang = 'en' }) {
  const tx = TX[lang];
  const url = `${SITE}/${slug}.html`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url, description: desc, about: { '@id': `${SITE}/#organization` }, inLanguage: lang },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: crumb, item: url }] },
  ];
  if (faqs) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${SITE}/images/og/${slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/${slug}.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" as="image" href="/images/destinations/${img}.webp" media="(min-width: 761px)" fetchpriority="high">
<link rel="preload" as="image" href="/images/destinations/m/${img}.webp" media="(max-width: 760px)" fetchpriority="high">
${FONTS}
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/hub.css?v=20">
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main" style="position:absolute;left:-999px">Skip to content</a>
${header(journey)}
<main id="main">
<section class="hub-hero" style="--img:url('/images/destinations/${img}.webp');--img-m:url('/images/destinations/m/${img}.webp');--c:${color}">
  <div class="wrap hh-grid"><div>
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${esc(crumb)}</nav>
    <span class="kicker" style="color:var(--gold)">${esc(kicker)}</span>
    <h1>${h1}</h1>
    <p class="lead">${esc(lead)}</p>
    <div class="chips">${chips.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</div>
  </div>${boardingPass(pass)}</div>
</section>
${lang === 'en' ? `<section class="sec" style="padding-top:28px;padding-bottom:0">
  <div class="wrap">${sgNow()}</div>
</section>
` : ''}${body}
${faqs ? `<section class="sec">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">FAQs</span><h2>${tx.faqH}</h2></div></div>
    <div class="faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    <div class="callout" style="margin-top:28px;background:var(--teal-soft);border-color:rgba(18,117,107,.25)"><div><b>${tx.still}</b><p>${tx.call}</p></div><a class="btn btn-primary" href="/ask-us.html">${tx.book} →</a></div>
  </div>
</section>` : ''}
</main>
${footer()}
${SCRIPT}
</body>
</html>
`;
}

const sec = (cls, kicker, h2, inner, more, sub) => `<section class="sec${cls ? ' ' + cls : ''}">
  <div class="wrap">
    <div class="sec-h"><div><span class="kicker">${kicker}</span><h2>${h2}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${more ? `<a class="more" href="${more[1]}">${more[0]} →</a>` : ''}</div>
    ${inner}
  </div>
</section>`;
const tools = (keys, cols) => `<div class="tools"${cols ? ` style="grid-template-columns:repeat(${cols},minmax(0,1fr))"` : ''}>${keys.map((k) => toolCard(TOOLS[k])).join('')}</div>`;
const latestVideo = (filter) => videos.filter((v) => v.duration !== '< 1 min' && (!filter || filter.test(v.title))).sort((a, b) => b.published.localeCompare(a.published))[0];
const { series: VIDEO_SERIES } = require('./video-series.cjs');
const videoBand = (v, kicker, text, slug) => v ? `<section class="sec sec-ink">
  <div class="wrap vid">
    <a class="player" href="/videos/${v.id}.html" aria-label="Watch ${esc(v.title)}"><img src="https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg" alt="" loading="lazy" width="1280" height="720" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${v.id}/hqdefault.jpg'"></a>
    <div><span class="kicker">${kicker}</span><h3>${esc(v.title.replace(/\s*[|#].*$/, ''))}</h3><p>${text}</p>${VIDEO_SERIES.filter((s) => s.slug === slug).map((s) => `<p class="vsr-links"><a href="${s.url}">${esc(s.name)}: all ${s.items.length} videos in order →</a></p>`).join('')}
      </div>
  </div>
</section>` : '';

// ---------- Move ----------
const STEPS = [
  ['Get a job offer', 'How Indians find jobs in Singapore, interviews and work culture.', [['Getting a job', B('how-to-get-a-job-in-singapore')], ['IT jobs', B('it-jobs-in-singapore-for-indians')], ['Nurse jobs', B('nurse-jobs-in-singapore-for-indians')], ['Finance jobs', B('accountant-finance-jobs-in-singapore-for-indians')], ['Engineer jobs', B('engineer-jobs-in-singapore-for-indians')], ['Work Permit and S Pass', B('work-permit-and-s-pass-singapore')], ['Interview tips', B('singapore-work-culture-and-interview-tips')]]],
  ['Check your pass', 'Salary minimums and COMPASS points for the Employment Pass in 2027.', [['COMPASS calculator', '/compass-score-calculator.html'], ['2027 changes', B('singapore-changes-2027-for-indians')]]],
  ['Is the salary enough?', 'Take-home pay, rent and savings in rupees.', [['Salary calculator', '/singapore-salary-calculator.html'], ['What is a good salary', B('good-salary-in-singapore')], ['Cost of living', B('cost-of-living-in-singapore')]]],
  ['Find a home', 'Renting a flat or room as an Indian professional.', [['Area finder', '/singapore-area-finder.html'], ['Where to live', B('where-to-live-in-singapore-for-indians')], ['Renting guide', B('renting-a-flat-in-singapore')]]],
  ['Your first 30 days', 'SIM, bank, MRT card, money home and family passes.', [['First 30 days', B('first-30-days-in-singapore')], ['Bank account', B('bank-account-singapore-for-indians')], ['Send money home', '/sgd-to-inr-transfer-calculator.html']]],
];
const move = page({
  slug: 'move', journey: 'move', color: 'var(--move)', img: 'singapore-hdb-hero', pass: ['IND', 'India', 'SIN', 'Singapore', 'Move', 'M1', 'One way'],
  title: 'Moving to Singapore from India: Step-by-Step Hub', desc: 'Moving to Singapore from India: jobs, Employment Pass and COMPASS, salary, renting and your first month, with free calculators. From an Indian couple.',
  h1: 'Your move to Singapore, <em>step by step</em>', crumb: 'Move', kicker: 'Moving to Singapore from India',
  lead: 'Jobs, work passes, salary, renting and your first month, from an Indian couple who made the move. Free tools to check every number.',
  chips: [['Move planner', '/singapore-move-planner.html'], ['COMPASS calculator', '/compass-score-calculator.html'], ['Salary by job', '/singapore-salary-by-job.html'], ['Salary &amp; EP', '/singapore-salary-calculator.html'], ['2027 changes', B('singapore-changes-2027-for-indians')], ['हिंदी गाइड', B('moving-to-singapore-hindi')]],
  body: [
    sec('', 'The journey', 'Five steps to your move', `<div class="steps" style="--c:var(--move)">${STEPS.map(([h, p, links]) => `<div class="step"><h3>${h}</h3><p>${p}</p><div class="links">${links.map(([n, u]) => `<a href="${u}">${n} →</a>`).join('')}</div></div>`).join('')}</div>`),
    sec('sec-sand', 'Free tools', 'Check your numbers', tools(['planner', 'jobs', 'salary', 'compass', 'area', 'transfer'], 3), ['All tools', '/tools.html']),
    `<section class="sec"><div class="wrap"><div class="callout"><div><b>Moving in 2027?</b><p>Higher EP salaries, the Malaysia visa rule and new driving rules start in 2027.</p></div><a class="btn btn-primary" href="${B('singapore-changes-2027-for-indians')}">What changes in 2027 →</a></div></div></section>`,
    sec('', 'Guides', 'Everything about moving', `<div class="cards">${(blog.sections.find((s) => s.id === 'moving') || { posts: [] }).posts.filter((u) => u.startsWith('/blog/')).map((u) => card(u)).join('')}</div>`),
    videoBand(latestVideo(/singapore|job|salary|move|expense|cost/i), 'Watch', 'Real numbers and real life from our move to Singapore.', 'moving-to-singapore'),
    sec('sec-sand', 'हिंदी में', 'Read in Hindi', `<div class="rows">${[B('moving-to-singapore-hindi'), B('singapore-job-hindi'), B('work-permit-s-pass-hindi'), B('singapore-salary-hindi'), B('singapore-cost-of-living-hindi'), B('renting-in-singapore-hindi'), B('bank-account-singapore-hindi'), B('singapore-pr-hindi')].map(row).join('')}</div>`, ['हिंदी की सभी गाइड', '/hindi.html']),
  ].join('\n'),
  faqs: [
    ['What salary do I need for an Employment Pass in 2027?', 'From 1 January 2027 the minimum is S$6,000 a month for new applications (S$6,600 in financial services), rising with age. You also need 40 COMPASS points.'],
    ['Can my family join me in Singapore?', "Employment Pass holders earning at least S$6,000 a month can apply for Dependant's Passes for a spouse and children. Our Dependant's Pass guide has the details."],
    ['How much does it cost to live in Singapore?', 'Rent is the biggest cost. Our salary calculator shows take-home pay, typical rent and what you could save, in S$ and rupees.'],
  ],
});

// ---------- Live ----------
const live = page({
  slug: 'live', journey: 'live', color: 'var(--live)', img: 'singapore-hero', pass: ['SIN', 'Singapore', 'IND', 'Home, always', 'Live', 'L1', 'Return any time'],
  title: 'Living in Singapore as an Indian: Money, Family, Life', desc: 'Living in Singapore as an Indian: sending money home, groceries, schools, healthcare, festivals, rules and daily news. Guides and free tools.',
  h1: 'Life in Singapore, <em>made easier</em>', crumb: 'Live', kicker: 'Living in Singapore as an Indian',
  lead: 'Money, family, festivals and the rules that matter, plus the news every morning. Everything we wish we had known when we arrived.',
  chips: [['Send money home', '/sgd-to-inr-transfer-calculator.html'], ['Indian groceries', B('indian-groceries-in-singapore')], ['MRT map', B('singapore-mrt-map-and-guide')], ['Leave planner 2027', '/singapore-leave-planner.html'], ['Today\'s news', '/singapore-news.html']],
  body: [
    sec('', 'Free tools', 'Handy every week', tools(['area', 'leave', 'transfer', 'malaysia', 'month', 'news'], 3)),
    sec('sec-sand', 'Guides', 'Find what you need', topicCards([
      { id: 'money', label: 'Money', urls: [B('cost-of-living-in-singapore'), B('send-money-from-singapore-to-india'), B('singapore-income-tax-for-indians'), B('sgd-to-inr-singapore-dollar-to-rupee'), B('nri-guide-for-indians-in-singapore'), B('good-salary-in-singapore')] },
      { id: 'family', label: 'Family & home', urls: [B('living-in-singapore-as-an-indian'), B('schools-for-indian-kids-in-singapore'), B('healthcare-in-singapore-for-expats'), B('health-insurance-singapore-for-foreigners'), B('bringing-parents-to-singapore'), B('dependants-pass-singapore'), B('having-a-baby-in-singapore-for-indians'), B('preschool-fees-in-singapore'), B('hiring-a-helper-in-singapore'), B('singapore-school-holidays-2027')] },
      { id: 'food', label: 'Food & groceries', urls: [B('indian-groceries-in-singapore'), B('indian-restaurants-singapore'), B('singapore-food-guide')] },
      { id: 'festivals', label: 'Festivals & holidays', urls: [B('singapore-public-holidays-2027'), B('pongal-singapore-2027'), B('thaipusam-singapore-2027'), B('chinese-new-year-singapore-2027'), B('hari-raya-puasa-singapore-2027'), B('may-2027-long-weekend-singapore'), B('christmas-new-year-singapore-2026')] },
      { id: 'everyday', label: 'Home, travel & papers', urls: [B('singapore-grocery-prices-in-rupees'), B('electricity-water-internet-bills-singapore'), B('singapore-mrt-map-and-guide'), B('where-to-live-in-singapore-for-indians'), B('bank-account-singapore-for-indians'), B('gold-limit-singapore-to-india'), B('indian-passport-renewal-singapore'), B('losing-or-changing-your-job-in-singapore'), B('singapore-pr-for-indians')] },
      { id: 'rules', label: 'Rules & changes', urls: [B('singapore-changes-2027-for-indians'), B('singapore-rules-and-fines'), B('singapore-emergency-numbers'), B('what-you-cannot-bring-to-singapore'), B('driving-in-singapore'), B('rts-link-johor-bahru-singapore')] },
    ], 'var(--live)')),
    sec('', 'Updated every morning', 'Today in Singapore', `<div class="brief">${news.items.slice(0, 3).map((i) => `<a href="/singapore-news.html#briefing"><small>${esc(i.topic)}</small><b>${esc(i.headline)}</b><span>${esc(i.source)}</span></a>`).join('')}</div>`, ['All news', '/singapore-news.html']),
    sec('sec-sand', 'हिंदी में', 'Read in Hindi', `<div class="rows">${[B('singapore-cost-of-living-hindi'), B('send-money-to-india-hindi'), B('bank-account-singapore-hindi'), B('singapore-tax-hindi'), B('renting-in-singapore-hindi'), B('driving-in-singapore-hindi'), B('singapore-pr-hindi'), B('gold-limit-hindi')].map(row).join('')}</div>`, ['हिंदी की सभी गाइड', '/hindi.html']),
    videoBand(latestVideo(), 'Latest video', 'Our everyday life in Singapore, the good and the expensive.'),
  ].join('\n'),
  faqs: [
    ['What is the cheapest way to send money from Singapore to India?', 'For most transfers, a licensed remittance app gives more rupees than a bank. Compare any quote against today\'s mid-market rate with our SGD to INR transfer calculator.'],
    ['Where can I buy Indian groceries in Singapore?', 'Little India and Mustafa Centre have the widest range, and many Indian grocers deliver. Our Indian groceries guide lists where we shop.'],
    ['What are the public holidays in Singapore in 2027?', 'Singapore has 11 public holidays in 2027, including Deepavali on Thursday 28 October. Our 2027 holidays guide lists every date and the long weekends.'],
  ],
});

// ---------- Travel ----------
const asia = (blog.sections.find((s) => s.id === 'asia') || { posts: [] }).posts;
const destCount = fs.readdirSync(path.join(ROOT, 'destinations')).filter((f) => f.endsWith('.html') && f !== 'index.html').length;
const travel = page({
  slug: 'travel', journey: 'travel', color: 'var(--travel)', img: 'gardens-by-the-bay-hero', pass: ['SIN', 'Singapore', 'ASIA', '& beyond', 'Travel', 'T1', 'Open return'],
  title: 'Singapore and Asia Travel Guides for Indians', desc: 'Singapore trips from India and getaways across Asia: trip costs in rupees, visas, itineraries, layovers and free planning tools from an Indian couple.',
  h1: 'Singapore and beyond, <em>planned for you</em>', crumb: 'Travel', kicker: 'Travel guides for Indians',
  lead: 'Visiting Singapore, a layover at Changi or a getaway across Asia: costs in rupees, visas and day-by-day plans.',
  chips: [['What to do today', '/singapore-today.html'], ['Trip cost in rupees', '/singapore-trip-cost-calculator.html'], ['Singapore visa', B('singapore-visa-for-indians')], ['5-day itinerary', B('singapore-5-day-itinerary')], [`${destCount} destinations`, '/destinations/']],
  body: [
    sec('', 'Free tools', 'Plan your trip', tools(['today', 'trip', 'malaysia', 'layover', 'visa', 'finder'], 3)),
    `<section class="sec" style="padding-top:0"><div class="wrap">${board}</div></section>${boardJs}`,
    keepTravel('month'),
    sec('sec-sand', 'Guides', 'Where are you going?', topicCards([
      { id: 'sg', label: 'Visiting Singapore', urls: [B('singapore-first-timer-guide'), B('singapore-trip-cost-from-india'), B('singapore-visa-for-indians'), B('what-you-cannot-bring-to-singapore'), B('singapore-5-day-itinerary'), B('places-to-visit-in-singapore'), B('best-time-to-visit-singapore-from-india'), B('singapore-honeymoon-itinerary'), B('singapore-with-parents-and-kids'), B('singapore-budget-travel'), B('singapore-layover-guide')] },
      { id: 'book', label: 'Hotels, tickets & shopping', urls: [B('where-to-stay-in-singapore-for-indians'), B('singapore-attraction-tickets-worth-it'), B('night-safari-or-singapore-zoo'), B('universal-studios-sentosa-guide'), B('singapore-sim-card-and-money-for-indians'), B('what-to-buy-in-singapore'), B('gst-refund-singapore-tourists')] },
      { id: 'near', label: 'Trips from Singapore', urls: [B('batam-trip-from-singapore'), B('johor-bahru-day-trip-from-singapore'), B('cruise-from-singapore-for-indians'), B('bintan-trip-from-singapore'), B('singapore-malaysia-7-day-itinerary'), B('singapore-to-malaysia-by-bus-or-train'), B('malaysia-visa-for-indians-2027'), B('rts-link-johor-bahru-singapore')] },
      { id: 'asia', label: 'Asia & beyond', urls: [...asia, B('visa-free-countries-for-indians')] },
      { id: 'hindi', label: 'हिंदी', urls: ['singapore-visa-hindi', 'singapore-trip-cost-hindi', 'singapore-5-day-itinerary-hindi', 'places-to-visit-in-singapore-hindi', 'singapore-flights-hindi', 'singapore-to-malaysia-hindi', 'malaysia-visa-hindi', 'batam-trip-hindi', 'singapore-shopping-hindi', 'what-not-to-bring-singapore-hindi'].map(B) },
    ], 'var(--travel)')),
    stampsSection(),
    keepTravel('journey'),
    keepTravel('klook'),
    `<section class="sec"><div class="wrap"><div class="callout" style="background:#e6ecfb;border-color:rgba(53,87,196,.25)"><div><b>${destCount} destination guides</b><p>Visas, budgets and itineraries for Indian travellers, from Bali to Japan.</p></div><a class="btn btn-primary" style="background:var(--travel);box-shadow:none" href="/destinations/">Browse destinations →</a></div></div></section>`,
    videoBand(latestVideo(/trip|travel|bali|japan|malaysia|thailand|vietnam|dubai|bintan|day \d/i), 'Watch our trips', 'Real trips, real costs: what we spent and what we would do again.', 'trips-from-singapore'),
  ].join('\n'),
  faqs: [
    ['How much does a Singapore trip cost from India?', 'It depends on flights, hotel and how many days you stay. Our free trip cost calculator builds a budget in rupees, and our guide breaks down 4, 5 and 7-day trips.'],
    ['Do Indians need a visa for Singapore?', 'Yes. Indian passport holders apply through an authorised agent, usually with a quick turnaround. Our Singapore visa guide has the documents and fees.'],
    ['Can I leave Changi Airport during a layover?', 'If your passport and visa allow it and you have enough time, yes. Our Changi layover planner tells you whether to stay airside, visit Jewel or see the city.'],
  ],
});

// ---------- हिंदी (issue #32): the Hindi homepage. Guides come from the 'hindi' section of
// data/blog.json; one that isn't in a group below still shows, in the last group. ----------
const HI_GROUPS = [
  { id: 'job', label: 'नौकरी और पास', urls: ['singapore-job-hindi', 'work-permit-s-pass-hindi', 'singapore-salary-hindi', 'moving-to-singapore-hindi', 'singapore-pr-hindi'].map(B) },
  { id: 'life', label: 'घर और पैसा', urls: ['singapore-cost-of-living-hindi', 'renting-in-singapore-hindi', 'bank-account-singapore-hindi', 'send-money-to-india-hindi', 'singapore-tax-hindi', 'driving-in-singapore-hindi'].map(B) },
  { id: 'trip', label: 'घूमना और वीज़ा', urls: ['singapore-visa-hindi', 'singapore-trip-cost-hindi', 'singapore-5-day-itinerary-hindi', 'places-to-visit-in-singapore-hindi', 'singapore-flights-hindi', 'singapore-jankari-hindi'].map(B) },
  { id: 'bag', label: 'सामान और पास के देश', urls: ['what-not-to-bring-singapore-hindi', 'singapore-shopping-hindi', 'gold-limit-hindi', 'singapore-to-malaysia-hindi', 'malaysia-visa-hindi', 'batam-trip-hindi'].map(B) },
];
const hiAll = (blog.sections.find((s) => s.id === 'hindi') || { posts: [] }).posts;
HI_GROUPS[2].urls.push(...hiAll.filter((u) => !HI_GROUPS.some((g) => g.urls.includes(u))));
const hiTool = (key, name, d, cta) => { const t = TOOLS[key]; return `<a class="tool" href="${t.url}"><span class="ic ic-${t.j}">${icon(t.ic)}</span><h3>${name}</h3><p>${d}</p><span class="cta">${cta} →</span></a>`; };
const hindi = page({
  lang: 'hi', slug: 'hindi', journey: 'hindi', color: 'var(--move)', img: 'gardens-by-the-bay-hero', pass: ['IND', 'भारत', 'SIN', 'सिंगापुर', 'हिंदी', 'H1', 'नमस्ते'],
  title: 'सिंगापुर हिंदी में: नौकरी, वीज़ा, सैलरी और घूमना', desc: 'सिंगापुर की पूरी जानकारी हिंदी में: नौकरी, वर्क पास, सैलरी, किराया, टैक्स, PR, टूरिस्ट वीज़ा और घूमने का खर्च। सिंगापुर में रहने वाले भारतीय कपल से।',
  h1: 'सिंगापुर, <em>आसान हिंदी में</em>', crumb: 'हिंदी', kicker: 'हिंदी गाइड',
  lead: 'नौकरी, वीज़ा, सैलरी, घर और घूमना। ज़रूरी नियम सरकारी वेबसाइटों से, और खर्च का हिसाब रुपये में। हम संकेत और निकिता हैं, सिंगापुर में रहने वाला एक भारतीय कपल।',
  chips: [['नौकरी कैसे पाएँ', B('singapore-job-hindi')], ['टूरिस्ट वीज़ा', B('singapore-visa-hindi')], ['ट्रिप का खर्च', B('singapore-trip-cost-hindi')], ['रहने का खर्च', B('singapore-cost-of-living-hindi')], ['PR', B('singapore-pr-hindi')]],
  body: [
    sec('', 'सभी गाइड', 'आप क्या जानना चाहते हैं?', topicCards(HI_GROUPS, 'var(--move)').replace('>All</button>', '>सभी</button>').replace('aria-label="Filter guides"', 'aria-label="गाइड चुनें"')),
    sec('sec-sand', 'मुफ़्त टूल', 'अपना हिसाब ख़ुद देखें', `<div class="tools" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[
      hiTool('salary', 'सैलरी कैलकुलेटर', 'टैक्स और किराए के बाद हाथ में कितना बचेगा, रुपये में भी।', 'ऑफ़र जाँचें'),
      hiTool('jobs', 'किस काम की कितनी सैलरी', 'सिंगापुर में 523 नौकरियों की सैलरी, S$ और रुपये में।', 'अपनी नौकरी देखें'),
      hiTool('transfer', 'SGD से INR कैलकुलेटर', 'आज का रेट, और पैसे भेजने पर असल में कितना कटता है।', 'रेट देखें'),
      hiTool('trip', 'सिंगापुर ट्रिप का खर्च', 'भारत से आपकी ट्रिप का पूरा बजट रुपये में।', 'बजट बनाएँ'),
      hiTool('malaysia', 'मलेशिया ट्रिप चेकर', 'तारीख़ डालें और जानें कि वीज़ा चाहिए या नहीं।', 'ट्रिप जाँचें'),
      hiTool('visa', 'वीज़ा चेकर', 'किसी भी देश के लिए भारतीयों को वीज़ा चाहिए या नहीं।', 'देश चुनें'),
    ].join('')}</div>`, ['सभी टूल', '/tools.html'], 'ये टूल अंग्रेज़ी में हैं, पर इनमें बस नंबर भरने होते हैं।'),
    videoBand(latestVideo(/job|salary|move|expense|cost|condo/i), 'वीडियो देखें', 'सिंगापुर की असली ज़िंदगी और असली खर्च। हमारे वीडियो मराठी में हैं।'),
  ].join('\n'),
  faqs: [
    ['भारत से सिंगापुर में नौकरी कैसे मिलती है?', 'पहले कंपनी से जॉब ऑफ़र चाहिए। वर्क पास का आवेदन कंपनी करती है, आप ख़ुद नहीं कर सकते। ज़्यादातर प्रोफ़ेशनल्स को Employment Pass चाहिए, जिसकी न्यूनतम सैलरी 1 जनवरी 2027 से S$6,000 महीना है।'],
    ['क्या भारतीयों को सिंगापुर का वीज़ा चाहिए?', 'हाँ। भारतीय पासपोर्ट पर घूमने के लिए पहले से वीज़ा लेना होता है, और उसका आवेदन मान्यता प्राप्त एजेंट के ज़रिए होता है।'],
    ['सिंगापुर का एक डॉलर कितने रुपये का है?', 'हमारी गाइडों में S$1 = ₹70 माना गया है ताकि हिसाब आसान रहे। असली रेट रोज़ बदलता है। आज का रेट हमारे SGD से INR कैलकुलेटर में देखें।'],
    ['सिंगापुर में हिंदी चलती है?', 'सरकारी भाषाएँ अंग्रेज़ी, मंदारिन, मलय और तमिल हैं। अंग्रेज़ी हर जगह चलती है। Little India में बहुत से दुकानदार हिंदी समझते हैं।'],
  ],
});

if (require.main === module) {
  for (const [slug, html] of [['move', move], ['live', live], ['travel', travel], ['hindi', hindi]]) fs.writeFileSync(path.join(ROOT, `${slug}.html`), html);
  console.log('hubs: move.html, live.html, travel.html, hindi.html');
}
module.exports = { esc, post, B, TOOLS, toolCard, card, row, sgNow, sec, tools, latestVideo, videoBand, news, videos, blog };
