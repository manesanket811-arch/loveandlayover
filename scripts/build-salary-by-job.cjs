// Salary by job (issue #83): singapore-salary-by-job.html. Names, groups and the pass check live in salary-by-job.cjs.
//   node scripts/build-salary-by-job.cjs
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, GA, FONTS } = require('./site-chrome.cjs');
const { SITE_DIR: ROOT } = require('./paths.cjs');
const { DATA, JOBS, GROUPS, POPULAR, passCheck, findJobs } = require('./salary-by-job.cjs');
const { RULES } = require('./build-salary-calc.cjs');

const SITE = 'https://www.loveandlayover.in';
const FILE = 'singapore-salary-by-job.html';
const URL_ = `${SITE}/${FILE}`;
const R = { ep: RULES.ep.y2027, sp: RULES.sp.y2027, inr: RULES.inr };
const AGE = 30;
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sgd = (n) => 'S$' + n.toLocaleString('en-US');
const inr = (n) => { const v = n * R.inr; return '₹' + (v >= 1e7 ? (v / 1e7).toFixed(1) + ' crore' : v >= 1e5 ? (v / 1e5).toFixed(1) + ' lakh' : v.toLocaleString('en-IN')); };
const by = (name) => { const j = JOBS.find((x) => x.official === name); if (!j) throw new Error('No job called ' + name); return j; };
const popular = POPULAR.map(by);
const [dev, nurse, acc] = [popular[0], popular[1], popular[2]];
const at = (j) => passCheck(j.basic, AGE, false, R);
const min = at(dev);
const count = (f) => JOBS.filter((j) => f(at(j))).length;
const epJobs = count((p) => p.epFit === 'yes');
const spJobs = count((p) => p.spFit === 'yes');
const top = [...JOBS].sort((a, b) => b.gross[1] - a.gross[1]).slice(0, 15);

const title = `Singapore Salary by Job in Rupees: ${JOBS.length} Jobs Compared`;
const desc = 'See what a job pays in Singapore in S$ and rupees, from software engineer to nurse and chef, and if it meets the 2027 work pass minimum. Official data.';
if (desc.length > 155) throw new Error('Description too long: ' + desc.length);
const faq = [
  ['What is the salary of a software engineer in Singapore?', `The typical software developer earned ${sgd(dev.gross[1])} a month before tax in June 2025, about ${inr(dev.gross[1])}. The middle half earned between ${sgd(dev.gross[0])} and ${sgd(dev.gross[2])}. These are Ministry of Manpower figures for citizens and permanent residents.`],
  ['What is the salary of a nurse in Singapore?', `The typical registered nurse earned ${sgd(nurse.gross[1])} a month, about ${inr(nurse.gross[1])}, with the middle half between ${sgd(nurse.gross[0])} and ${sgd(nurse.gross[2])}. You also need to register with the Singapore Nursing Board before you can work as a nurse.`],
  ['Will I earn the same as a foreigner?', 'Not necessarily. The official figures cover citizens and permanent residents only, of all ages and experience levels. Use them to judge whether an offer is reasonable, not as a promise of what you will be paid.'],
  ['Do these salaries include bonus and CPF?', 'No. They leave out bonuses and the employer\'s CPF contribution. Gross pay includes basic pay, overtime, commission and allowances, before tax and the employee\'s own CPF.'],
  ['If the pay meets the minimum, will I get an Employment Pass?', 'Meeting the minimum is only the first step. Most Employment Pass applications also need 40 points on COMPASS, and S Pass employers must have quota for foreign staff. The Ministry of Manpower decides each application.'],
];
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;
const badge = (j) => { const p = at(j); return `<span class="badge ${p.level}">${p.short}</span>`; };
const row = (j) => `<tr data-id="${j.id}" data-g="${j.gross}" data-b="${j.basic}"${j.alt ? ` data-a="${esc(j.alt)}"` : ''}${j.official !== j.label.toLowerCase() ? ` data-o="${esc(j.official)}"` : ''}${j.licensed ? ' data-l' : ''}><td><button type="button">${esc(j.label)}</button><small>${sgd(j.gross[0])} to ${sgd(j.gross[2])}</small></td><td><b>${sgd(j.gross[1])}</b><small>${inr(j.gross[1])}</small></td><td>${badge(j)}</td></tr>`;
const head = (cap) => `<table class="jobs"><caption class="vh">${esc(cap)}</caption><thead><tr><th scope="col">Job</th><th scope="col">Typical pay</th><th scope="col">2027 pass, age <span class="ageN">${AGE}</span></th></tr></thead><tbody>`;

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${URL_}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${URL_}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${SITE}/images/og/blog-good-salary-in-singapore.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/images/og/blog-good-salary-in-singapore.jpg">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
${ld({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Singapore salary by job', url: URL_, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' }, publisher: { '@id': `${SITE}/#organization` } })}
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
${ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  { '@type': 'ListItem', position: 2, name: 'Free tools', item: `${SITE}/tools.html` },
  { '@type': 'ListItem', position: 3, name: 'Salary by job', item: URL_ }] })}
${GA}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=11">
<style>
  .sh { background: var(--deep, #0b1526) url('/images/destinations/clarke-quay-hero.webp') center / cover; position: relative; color: #fff; }
  @media (max-width: 760px) { .sh { background-image: url('/images/destinations/m/clarke-quay-hero.webp'); } }
  .sh::before { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,22,40,.94), rgba(10,22,40,.7) 60%, rgba(10,22,40,.45)); }
  .sh .wrap { position: relative; padding-top: 46px; padding-bottom: 38px; }
  .sh nav { font-size: .85rem; color: rgba(255,255,255,.8); } .sh nav a { color: #fff; font-weight: 600; }
  .sh h1 { font-size: clamp(2rem, 4.2vw, 3.1rem); font-weight: 900; margin: 12px 0 10px; max-width: 820px; }
  .sh h1 em { font-style: italic; color: #f0a559; font-weight: 600; }
  .sh p { color: rgba(255,255,255,.88); max-width: 660px; font-size: 1.05rem; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .calc { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 28px; align-items: start; padding-top: 34px; padding-bottom: 40px; scroll-margin-top: 80px; }
  .panel, .r { background: var(--card, #fff); border: 1px solid var(--line); border-radius: 20px; }
  .panel { padding: 24px; box-shadow: var(--shadow-sm); }
  .panel h2 { font-family: var(--sans); font-size: 1.05rem; font-weight: 800; margin-bottom: 14px; }
  .f { margin-bottom: 16px; min-width: 0; }
  .f label, .f .lbl { display: block; font-size: .85rem; font-weight: 700; color: var(--ink); margin-bottom: 6px; }
  .f input[type=search], .f input[type=number] { width: 100%; min-width: 0; height: 48px; border: 1px solid var(--line); border-radius: 12px; padding: 0 14px; font: inherit; background: var(--card, #fff); color: var(--ink); }
  .f input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px rgba(181,86,26,.2); }
  .row2 { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 14px; align-items: end; }
  .f label.tick { display: flex; gap: 10px; align-items: center; min-height: 48px; font-weight: 600; color: var(--ink-soft); margin: 0; } .tick input { width: 20px; height: 20px; flex: none; accent-color: #a8470a; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chips button { font: inherit; font-size: .86rem; font-weight: 600; padding: 9px 13px; border: 1px solid var(--line); border-radius: 999px; background: none; color: var(--ink-soft); cursor: pointer; text-align: left; }
  .chips button[aria-pressed=true] { background: #a8470a; border-color: #a8470a; color: #fff; }
  .chips button:focus-visible, .jobs button:focus-visible { outline: 3px solid rgba(181,86,26,.5); outline-offset: 2px; }
  .res { display: flex; flex-direction: column; gap: 14px; }
  .r { padding: 18px 20px; }
  .r small.k { display: block; font-size: .74rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .r b.big { display: block; font-family: var(--serif); font-size: 1.35rem; font-weight: 900; line-height: 1.15; margin-top: 6px; color: var(--ink); }
  .r p { font-size: .92rem; color: var(--ink-soft); margin-top: 6px; }
  .r-main { background: var(--deep, #0b1526); border-color: rgba(255,255,255,.14); }
  .r-main small.k { color: rgba(255,255,255,.72); } .r-main h2 { font-family: var(--serif); font-size: 1.5rem; line-height: 1.2; color: #fff; margin-top: 4px; }
  .r-main b.big { color: #fff; font-size: 2.3rem; } .r-main p { color: rgba(255,255,255,.86); }
  .r-main .tri { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.18); }
  .r-main .tri b { display: block; font-size: 1.1rem; color: #fff; } .r-main .tri span { font-size: .86rem; color: rgba(255,255,255,.78); }
  .grid2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
  .badge { display: inline-block; font-size: .76rem; font-weight: 800; padding: 5px 10px; border-radius: 999px; white-space: nowrap; }
  .ok { background: #dcfce7; color: #166534; } .no { background: #fee2e2; color: #991b1b; } .mid { background: #fef3c7; color: #92400e; }
  .warn { border-left: 4px solid #d4691d; }
  .acts { display: flex; gap: 10px; flex-wrap: wrap; } .acts > * { flex: 1 1 200px; text-align: center; }
  .note-s { font-size: .82rem; color: var(--muted); }
  .calc [hidden] { display: none !important; }
  .explain { padding-bottom: 72px; } .explain .post-body { max-width: 860px; }
  .grp { border: 1px solid var(--line); border-radius: 16px; background: var(--card, #fff); margin-bottom: 10px; overflow: hidden; }
  .grp summary { cursor: pointer; padding: 15px 18px; font-weight: 700; color: var(--ink); } .grp summary span { font-weight: 500; color: var(--muted); font-size: .88rem; }
  .post-body table.jobs { width: 100%; border-collapse: collapse; margin: 0; display: table; min-width: 0; }
  .post-body .jobs th, .post-body .jobs td { padding: 11px 14px; text-align: left; vertical-align: top; border-top: 1px solid var(--line); font-size: .93rem; white-space: normal; }
  .jobs td:nth-child(2) { white-space: nowrap; width: 24%; } .jobs td:nth-child(3) { width: 25%; }
  .jobs small { display: block; font-size: .82rem; color: var(--muted); margin-top: 2px; }
  .jobs button { font: inherit; font-weight: 600; color: var(--ink); background: none; border: 0; padding: 0; text-align: left; cursor: pointer; text-decoration: underline; text-decoration-color: var(--accent); text-underline-offset: 3px; overflow-wrap: anywhere; }
  .top { border: 1px solid var(--line); border-radius: 16px; background: var(--card, #fff); overflow: hidden; margin-bottom: 26px; }
  @media (max-width: 920px) { .calc { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 560px) { .grid2 { grid-template-columns: minmax(0, 1fr); } .panel { padding: 18px; }
    .jobs thead { display: none; } .jobs tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; border-top: 1px solid var(--line); padding: 11px 14px; gap: 6px 12px; }
    .post-body .jobs td { border: 0; padding: 0; width: auto; } .jobs td:nth-child(2) { text-align: right; } .jobs td:nth-child(3) { grid-column: 1 / -1; } }
</style>
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('move')}

<main id="main">
<section class="sh">
  <div class="wrap">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/tools.html">Free tools</a> › Salary by job</nav>
    <h1>What does your job pay <em>in Singapore?</em></h1>
    <p>Find your job to see the typical monthly pay in S$ and rupees, and whether it meets the 2027 minimum for an Employment Pass or S Pass. Official government figures for ${JOBS.length} jobs.</p>
  </div>
</section>

<div class="wrap calc" id="calc">
  <form class="panel" id="jobForm" onsubmit="return false" aria-label="Your job">
    <h2>Your job</h2>
    <div class="f"><label for="q">Search for a job</label><input type="search" id="q" placeholder="Software engineer, nurse, chef…" autocomplete="off" enterkeyhint="search"></div>
    <div class="f"><span class="lbl" id="hitsLabel" aria-live="polite">Popular jobs</span><div class="chips" id="hits">${popular.map((j) => `<button type="button" data-id="${j.id}" aria-pressed="${j === dev}">${esc(j.label)}</button>`).join('')}</div></div>
    <div class="row2">
      <div class="f"><label for="age">Your age</label><input type="number" id="age" min="18" max="70" value="${AGE}" inputmode="numeric"></div>
      <div class="f"><label class="tick"><input type="checkbox" id="fin"> Employer is in financial services</label></div>
    </div>
    <p class="note-s">The pass minimum rises with age, and is higher in financial services.</p>
  </form>

  <div class="res">
    <div class="r r-main" aria-live="polite"><small class="k" id="group">${esc(dev.group)}</small><h2 id="name">${esc(dev.label)}</h2><b class="big"><span id="mid">${sgd(dev.gross[1])}</span> a month</b><p id="midInr"></p>
      <div class="tri"><div><span>Lower pay</span><b id="lo">${sgd(dev.gross[0])}</b><span id="loInr">${inr(dev.gross[0])}</span></div><div><span>Higher pay</span><b id="hi">${sgd(dev.gross[2])}</b><span id="hiInr">${inr(dev.gross[2])}</span></div></div>
    </div>
    <div class="grid2">
      <div class="r"><small class="k">Employment Pass 2027</small><b class="big" id="epT"></b><p id="epP"></p></div>
      <div class="r"><small class="k">S Pass 2027</small><b class="big" id="spT"></b><p id="spP"></p></div>
    </div>
    <div class="r warn" id="lic" hidden><p>You need to register with this profession's Singapore board or council before you can practise here.</p></div>
    <div class="acts"><a class="btn btn-primary" id="calcLink" href="/singapore-salary-calculator.html">Check take-home and savings</a><a class="btn btn-ghost" id="wa" target="_blank" rel="noopener" href="#">Share on WhatsApp</a><button class="btn btn-ghost" type="button" id="shareImg">Save as an image</button><button class="btn btn-ghost" type="button" id="copy">Copy link</button></div>
    <p class="note-s">Pay before tax in June 2025, for citizens and permanent residents, without bonus. A quarter earn less than the lower figure and a quarter earn more than the higher one. ₹ at about ${R.inr} per S$1.<span id="offWrap" hidden> Official job title: <span id="off"></span>.</span></p>
  </div>
</div>

<section class="explain">
  <div class="wrap">
    <article class="post-body">
      <h2 id="top">Highest-paying jobs in Singapore</h2>
      <p>The ${top.length} jobs with the highest typical pay. Tap any job to see it in full.</p>
      <div class="top">${head('Highest-paying jobs')}
${top.map(row).join('\n')}
</tbody></table></div>

      <h2 id="pass">Which jobs pay enough for a work pass in 2027?</h2>
      <p>For a ${AGE}-year-old outside financial services, new applications from 1 January 2027 need at least <strong>${sgd(min.ep)}</strong> a month for an Employment Pass and <strong>${sgd(min.sp)}</strong> for an S Pass. Typical basic pay reaches the Employment Pass minimum in <strong>${epJobs} of the ${JOBS.length} jobs</strong>, and the S Pass minimum in <strong>${spJobs}</strong>.</p>
      <p>We compare <strong>basic pay</strong> with the minimum, because passes count fixed monthly pay, not overtime or commission. Fixed monthly allowances count too, so a real offer can do a little better than our check.</p>
      <p>Meeting the minimum doesn't guarantee a pass. The Employment Pass also needs <a href="/compass-score-calculator.html">COMPASS points</a>, and S Pass employers need quota. Pay below the S Pass minimum usually means the job is out of reach on these two passes.</p>

      <h2 id="all">All ${JOBS.length} jobs</h2>
${GROUPS.map((g) => { const l = JOBS.filter((j) => j.group === g).sort((a, b) => b.gross[1] - a.gross[1]); return `      <details class="grp" data-g="${esc(g)}"><summary>${esc(g)} <span>${l.length} jobs</span></summary>${head(g)}\n${l.map(row).join('\n')}\n</tbody></table></details>`; }).join('\n')}

      <h2 id="how">Where the figures come from</h2>
      <p>The Ministry of Manpower surveys private-sector firms with at least 25 employees. The figures are gross monthly pay for citizens and permanent residents: basic pay, overtime, commission and allowances, before tax. They leave out bonuses and the employer's CPF. Smaller firms, newer staff and foreigners can be paid differently.</p>
      <p class="note-s">Contains information from <a href="${DATA.url}" target="_blank" rel="noopener">${esc(DATA.dataset)}</a> accessed on 22 December 2026 from data.gov.sg (Ministry of Manpower), which is made available under the terms of the <a href="${DATA.licence}" target="_blank" rel="noopener">Singapore Open Data Licence version 1.0</a>. The job names, groups, rupee amounts and pass check are ours.</p>

      <h2 id="faq">FAQs</h2>
      <div class="post-faq">
${faq.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
      <h2 id="more">Next steps</h2>
      <p>See <a href="/blog/good-salary-in-singapore.html">what counts as a good salary in Singapore</a>, <a href="/blog/how-to-get-a-job-in-singapore.html">how to get a job here</a>, our guides for <a href="/blog/it-jobs-in-singapore-for-indians.html">IT</a>, <a href="/blog/nurse-jobs-in-singapore-for-indians.html">nurse</a>, <a href="/blog/accountant-finance-jobs-in-singapore-for-indians.html">finance</a> and <a href="/blog/engineer-jobs-in-singapore-for-indians.html">engineer</a> jobs, the <a href="/blog/singapore-salary-hindi.html" lang="hi">हिंदी सैलरी गाइड</a>, the <a href="/blog/singapore-job-hindi.html" lang="hi">हिंदी जॉब गाइड</a> and the <a href="/singapore-move-planner.html">move planner</a>.</p>
    </article>
  </div>
</section>
</main>

${footer()}

${SCRIPT}
<script src="/js/share-card.js"></script>
<script>
(function () {
  var R = ${JSON.stringify(R)};
  var passCheck = ${passCheck.toString()};
  var findJobs = ${findJobs.toString()};
  var $ = function (id) { return document.getElementById(id); };
  var sgd = function (n) { return 'S$' + n.toLocaleString('en-US'); };
  var inr = function (n) { var v = n * R.inr; return '₹' + (v >= 1e7 ? (v / 1e7).toFixed(1) + ' crore' : v >= 1e5 ? (v / 1e5).toFixed(1) + ' lakh' : v.toLocaleString('en-IN')); };
  var popular = $('hits').innerHTML, pop = [].map.call($('hits').children, function (b) { return b.dataset.id; });
  var rows = [].slice.call(document.querySelectorAll('.jobs tr[data-id]')), byId = {}, list = [];
  document.querySelectorAll('.grp tr[data-id]').forEach(function (tr) {
    var d = tr.dataset, name = tr.querySelector('button').textContent;
    var j = { id: d.id, label: name, alt: d.a || '', official: d.o || '', group: tr.closest('.grp').dataset.g, gross: d.g.split(',').map(Number), basic: d.b.split(',').map(Number), licensed: 'l' in d, pop: pop.indexOf(d.id) >= 0 };
    byId[j.id] = j; list.push(j);
  });
  var job = byId[pop[0]], used = false, res;
  var age = function () { var a = parseInt($('age').value, 10); return a >= 18 && a <= 70 ? a : ${AGE}; };
  var link = function () { var p = new URLSearchParams({ job: job.id, a: age() }); if ($('fin').checked) p.set('f', 1); return location.origin + location.pathname + '?' + p; };
  var says = function (fit, min) {
    return fit === 'yes' ? ['Typical pay meets it', 'Typical basic pay is ' + sgd(job.basic[1]) + '. The minimum at your age is ' + sgd(min) + '.']
      : fit === 'some' ? ['Only higher pay meets it', 'You need ' + sgd(min) + ' at your age. Typical basic pay is ' + sgd(job.basic[1]) + ', and higher basic pay is ' + sgd(job.basic[2]) + '.']
      : ['Pay is usually too low', 'You need ' + sgd(min) + ' at your age. Even higher basic pay is ' + sgd(job.basic[2]) + '.'];
  };

  function render() {
    res = passCheck(job.basic, age(), $('fin').checked, R);
    $('group').textContent = job.group; $('name').textContent = job.label;
    $('mid').textContent = sgd(job.gross[1]);
    $('midInr').textContent = 'Typical pay. About ' + inr(job.gross[1]) + ' a month, or ' + inr(job.gross[1] * 12) + ' a year.';
    $('lo').textContent = sgd(job.gross[0]); $('loInr').textContent = inr(job.gross[0]);
    $('hi').textContent = sgd(job.gross[2]); $('hiInr').textContent = inr(job.gross[2]);
    var e = says(res.epFit, res.ep), s = says(res.spFit, res.sp);
    $('epT').textContent = e[0]; $('epP').textContent = e[1]; $('spT').textContent = s[0]; $('spP').textContent = s[1];
    $('lic').hidden = !job.licensed;
    $('offWrap').hidden = !job.official; $('off').textContent = job.official;
    $('calcLink').href = '/singapore-salary-calculator.html?' + new URLSearchParams({ s: job.basic[1], a: age(), w: 'y2027' }) + ($('fin').checked ? '&sec=fin' : '');
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(job.label + ' in Singapore: typical pay ' + sgd(job.gross[1]) + ' a month, about ' + inr(job.gross[1]) + '. Check your job: ' + link());
    [].forEach.call($('hits').children, function (b) { b.setAttribute('aria-pressed', b.dataset.id === job.id); });
    if (used) history.replaceState(null, '', link());
  }
  function table() {
    document.querySelectorAll('.ageN').forEach(function (x) { x.textContent = age(); });
    rows.forEach(function (tr) { var p = passCheck(byId[tr.dataset.id].basic, age(), $('fin').checked, R), b = tr.querySelector('.badge'); b.textContent = p.short; b.className = 'badge ' + p.level; });
  }
  function touch() { if (!used && window.gtag) gtag('event', 'salary_by_job'); used = true; }
  function choose(id) { touch(); job = byId[id]; render(); }
  function search() {
    var q = $('q').value.trim(), m = findJobs(list, q);
    $('hitsLabel').textContent = !q ? 'Popular jobs' : !m.length ? 'No match. Try a simpler word, or see all jobs below.' : m.length > 8 ? 'Best matches of ' + m.length : m.length === 1 ? '1 match' : m.length + ' matches';
    if (!q) $('hits').innerHTML = popular;
    else {
      $('hits').textContent = '';
      m.slice(0, 8).forEach(function (j) { var b = document.createElement('button'); b.type = 'button'; b.dataset.id = j.id; b.textContent = j.label; $('hits').appendChild(b); });
    }
    if (q.length > 1 && m.length) choose(m[0].id); else render();
  }
  $('q').addEventListener('input', search);
  $('hits').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { choose(b.dataset.id); if (innerWidth < 921) $('name').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } });
  ['age', 'fin'].forEach(function (id) { $(id).addEventListener('input', function () { touch(); render(); table(); }); });
  document.querySelector('.explain').addEventListener('click', function (e) {
    var b = e.target.closest('.jobs button'); if (!b) return;
    $('q').value = ''; search(); choose(b.closest('tr').dataset.id);
    (innerWidth < 921 ? document.querySelector('.res') : $('calc')).scrollIntoView({ block: 'start' });
  });
  $('copy').addEventListener('click', function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(link()) : Promise.reject()).then(function () { b.textContent = 'Link copied ✓'; setTimeout(function () { b.textContent = 'Copy link'; }, 2000); }, function () { prompt('Copy this link:', link()); }); });
  if (window.LLShareCard) window.LLShareCard.attach($('shareImg'), function () {
    return { kicker: 'Singapore salary by job', title: job.label, big: sgd(job.gross[1]) + ' a month', lines: [['In rupees', 'About ' + inr(job.gross[1])], ['Range', sgd(job.gross[0]) + ' to ' + sgd(job.gross[2])], ['2027 pass, age ' + age(), res.short], ['Source', 'MOM, June 2025 (residents)']], url: 'loveandlayover.in/singapore-salary-by-job', file: 'singapore-salary-' + job.id, text: job.label + ' in Singapore: typical pay ' + sgd(job.gross[1]) + ' a month. Check your job: ' + link(), event: 'salary_by_job' };
  });
  else $('shareImg').hidden = true;

  var p = new URLSearchParams(location.search), a = +p.get('a');
  if (a >= 18 && a <= 70) $('age').value = a;
  if (p.get('f')) $('fin').checked = true;
  if (Object.prototype.hasOwnProperty.call(byId, p.get('job'))) job = byId[p.get('job')];
  render(); if (location.search) table();
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, FILE), page);
console.log(`${FILE} built (${JOBS.length} jobs, ${epJobs} at EP level, ${spJobs} at S Pass level)`);
