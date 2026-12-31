// Build the destination guides (destinations/<slug>.html) from data/guides/<slug>.json.
// One template for every country: hero, at-a-glance facts, our videos, a day-by-day
// itinerary, food, best time, getting around, essentials, FAQs and related places.
// Usage: node scripts/build-guides.cjs [slug…]   (default: every data file)
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, FONTS, waChannelBtn, newsletterBox } = require('./site-chrome.cjs');
const { altFor } = require('./image-alts.cjs');
const { DATA: KLOOK, klookBox } = require('./affiliates.cjs');
const { rupees, rupeeRange, CITY } = require('./guide-data.cjs');

const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');  // ROOT = the published site folder
const SITE = 'https://www.loveandlayover.in';
const SUBSCRIBE = 'https://www.youtube.com/@LoveAndLayover?sub_confirmation=1';
const CHANNEL_SEARCH = (q) => `https://www.youtube.com/@LoveAndLayover/search?query=${encodeURIComponent(q)}`;
const DATA = path.join(REPO, 'data', 'guides');
const credits = JSON.parse(fs.readFileSync(path.join(ROOT, 'images', 'destinations', 'credits.json'), 'utf8'));

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fixAmp = (h = '') => h.replace(/&(?![a-zA-Z]+;|#\d+;|#x[0-9a-f]+;)/gi, '&amp;');
const plain = (h = '') => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.;:!?)])/g, '$1').trim();
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`;

// Flags and one-line descriptions come from data/destinations.json
const CARD = require('./guide-data.cjs').destinations();

function credit(key) {
  const c = credits[key];
  return c ? `<a href="${esc(c.page)}" rel="noopener" target="_blank">${esc(c.artist.slice(0, 60))}</a> (${esc(c.license)})` : '';
}

function autoFaq(g) {
  const out = [];
  const es = g.sections.find(s => s.id === 'essentials');
  const visa = es && (es.html.match(/<p><strong>(?:Visa for Indians|Indian citizens)[\s\S]*?<\/p>(?:\s*<p><strong>Foreign visitors[\s\S]*?<\/p>)?/) || [])[0];
  if (visa) out.push([g.slug === 'india' ? 'Do I need a visa for India?' : `Do Indians need a visa for ${g.country}?`,
    plain(visa).replace(/^Visa for Indians:\s*/, '').replace(/^./, c => c.toUpperCase())]);
  const b = g.badges.budget;
  if (b) {
    const inr = rupees(b);
    out.push([`How much does a ${g.country} trip cost per day?`, `Plan for roughly ${b.replace(/\/day$/, '')} per person per day${inr ? ` (${inr.replace('≈ ', 'about ')})` : ''} for a mid-range trip, covering accommodation, food, local transport and sightseeing. Prices are approximate as of ${datesOf(g.slug).budgets}.`]);
  }
  const it = g.sections.find(s => s.id === 'itineraries');
  if (it && it.plans && it.plans.length > 1) {
    // Day titles read as places in the answer: "Fly to Nice" -> "Nice", "Ephesus & departure" -> "Ephesus".
    // Pure return days ("Back to Yerevan & departure") are left out, and repeats are dropped.
    const span = (a, b) => planPlaces(it, a, b);
    const [p1, p2, p3, p4] = it.plans;
    out.push([`How many days do you need in ${g.country}?`, `${p1} days covers the highlights: ${span(0, p1)}. With ${p2} days you can add ${span(p1, p2)}${p3 ? `, and a full week adds ${span(p2, p3)}` : ''}${p4 ? `. ${p4} days leave time for ${span(p3, p4)}` : ''}. Our ${it.plans.join(', ').replace(/, (\d+)$/, ' and $1')}-day itineraries build on each other, so you can stop at any point.`]);
  }
  const bt = g.sections.find(s => s.id === 'best-time');
  if (g.badges.best) out.push([`When is the best time to visit ${g.country}?`, `${g.badges.best}.${bt ? ' ' + plain((bt.html.match(/<p>[\s\S]*?<\/p>/) || [''])[0]) : ''}`.trim()]);
  return out;
}

// Day titles as places: "Fly to Nice" -> "Nice", "Ephesus & departure" -> "Ephesus"
function planPlaces(it, a, b) {
  const seen = new Set();
  const t = it.days.slice(a, b).map(d => d.title)
    .filter(x => !/^back to /i.test(x))
    .map(x => x.replace(/^(?:(?:fast |night )?train|fly|ferry|drive|bus|boat) to /i, '').replace(/^to /i, '')
      .replace(/(?:,| &| and)? (?:then )?departure$/i, ''))
    .filter(x => { const k = x.toLowerCase().replace(/^full day in /, ''); if (seen.has(k) || [...seen].some(s => s.startsWith(k + ' '))) return false; seen.add(k); return true; });
  if (!t.length) return 'a slower pace';
  if (t.some(x => x.includes(','))) return t.join('; ');
  return t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t[t.length - 1]}` : t[0];
}
// Which places each trip length covers, in one table (issue #153)
function planTable(g, it) {
  if (!it.plans || it.plans.length < 2) return '';
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const rows = it.plans.map((n, i) => `<tr><td style="white-space:nowrap"><strong>${n} days</strong></td><td>${i ? `The ${it.plans[i - 1]}-day plan, plus ` : ''}${esc(i ? planPlaces(it, it.plans[i - 1], n) : cap(planPlaces(it, 0, n)))}</td></tr>`);
  return `<div class="table-wrap" style="margin-bottom:20px"><table style="min-width:0">\n<tr><th>${esc(g.country)} in</th><th>Where you go</th></tr>\n${rows.join('\n')}\n</table></div>\n`;
}

// ---------- Redesign helpers (issue #61) ----------
const { icon } = require('./icons.cjs');
const CLIMATE = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'climate.json'), 'utf8')).cities;
const TRAITS = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'trip-finder.json'), 'utf8')).destinations;
const { monthsOf } = require('./guide-data.cjs');
// When each guide was last checked (data/guide-dates.json)
const DATES = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'guide-dates.json'), 'utf8'));
const monthYear = (iso) => new Date(`${iso.slice(0, 7)}-15T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const datesOf = (slug) => { const d = { ...DATES.default, ...DATES.guides[slug] }; return { facts: monthYear(d.facts), budgets: monthYear(d.budgets) }; };
const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NOW = new Date();
const BUILD_MONTH = +NOW.toLocaleString('en-US', { timeZone: 'Asia/Singapore', month: 'numeric' });

// Time zone offset (minutes) for an IANA zone on the build date
const tzOffset = (tz) => {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(NOW);
  const v = Object.fromEntries(p.map((x) => [x.type, x.value]));
  return Math.round((Date.UTC(+v.year, v.month - 1, +v.day, +v.hour, +v.minute) - NOW.getTime()) / 60000);
};
const hrs = (m) => { const a = Math.abs(m), h = Math.floor(a / 60), r = a % 60; return (h ? h : '') + (r === 30 ? '½' : r === 45 ? '¾' : r ? `:${r}` : '') + (h === 1 && !r ? ' hr' : ' hrs'); };
const diffText = (tz, ref, name) => { const d = tzOffset(tz) - tzOffset(ref); return d === 0 ? `Same time as ${name}` : `${hrs(d).replace(/^½/, '0½').replace(/^0½ hrs/, '30 min')} ${d > 0 ? 'ahead of' : 'behind'} ${name}`; };

function bestAvoid(g) {
  const t = TRAITS[g.slug] || {};
  return { best: t.best || monthsOf(g.badges.best || ''), avoid: t.avoid || [] };
}

// Month-by-month strip: typical daytime high and rainfall, with best and avoid months
function monthStrip(g) {
  const c = CLIMATE[g.slug]; if (!c) return '';
  const { best, avoid } = bestAvoid(g);
  const his = c.months.map((m) => m.hi), lo = Math.min(...his), hi = Math.max(...his);
  const maxRain = Math.max(150, ...c.months.map((m) => m.rain));
  const cols = c.months.map((m, i) => {
    const n = i + 1, isBest = best.includes(n), isAvoid = avoid.includes(n);
    const th = hi === lo ? 60 : Math.round(25 + 65 * (m.hi - lo) / (hi - lo));
    const rh = Math.max(2, Math.round(100 * Math.min(m.rain, maxRain) / maxRain));
    const label = `${MONS[i]}: ${m.hi}°C high, ${m.lo}°C low, ${m.rain} mm rain over about ${m.wet} days${isBest ? '. One of the best months' : ''}${isAvoid ? '. Best avoided' : ''}`;
    return `<li class="ms-m${isBest ? ' best' : ''}${isAvoid ? ' avoid' : ''}${n === BUILD_MONTH ? ' now' : ''}" title="${esc(label)}"><span class="sr">${esc(label)}</span><b aria-hidden="true">${m.hi}°</b><i class="ms-t" style="--h:${th}%" aria-hidden="true"></i><i class="ms-r" style="--h:${rh}%" aria-hidden="true"></i><small aria-hidden="true">${MONS[i][0]}</small></li>`;
  }).join('');
  return `<figure class="mstrip" aria-label="Month by month in ${esc(c.city)}">
  <figcaption><b>Month by month in ${esc(c.city)}</b><span class="ms-key"><span class="k-best">Best</span>${avoid.length ? '<span class="k-avoid">Avoid</span>' : ''}<span class="k-t">Daytime high</span><span class="k-r">Rain</span></span></figcaption>
  <ol>${cols}</ol>
  <p class="ms-src">Averages for ${esc(c.city)}, 2015–2024, from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (ERA5). Tap or hover a month for details.</p>
</figure>`;
}

// Quick facts under the boarding pass: time difference, currency, this month's weather
function quickFacts(g) {
  const c = CLIMATE[g.slug], city = CITY[g.slug];
  const out = [];
  if (c && g.slug !== 'singapore') out.push(['clock', 'Local time', `${diffText(c.tz, 'Asia/Singapore', 'Singapore')}<br>${g.slug === 'india' ? '' : diffText(c.tz, 'Asia/Kolkata', 'India')}`]);
  if (city && city[3]) out.push(['coin', 'Currency', `${city[3]}<br><span data-qf-rate>Live rupee rate below</span>`]);
  if (c) { const m = c.months[BUILD_MONTH - 1]; out.push([m.rain > 120 ? 'rain' : m.hi < 8 ? 'snow' : 'sun', `${MONS[BUILD_MONTH - 1]} in ${c.city}`, `${m.hi}°C by day, ${m.lo}°C at night<br>${m.rain} mm rain, ~${m.wet} wet days`]); }
  return out.length ? `<div class="qfacts">${out.map(([ic, k, v]) => `<div><span class="qf-ic">${icon(ic, 20)}</span><small>${esc(k)}</small><span>${v}</span></div>`).join('')}</div>` : '';
}

// "<p><strong>Label:</strong> text</p>" runs become icon cards
const ICON_FOR = [
  [/visa|entry|passport/i, 'visa'], [/sim|internet|wi-?fi|data/i, 'phone'], [/plug/i, 'plug'], [/app/i, 'apps'], [/language/i, 'globe'],
  [/accommodation|stay|hotel|hostel/i, 'bed'], [/safety|etiquette|custom|scam|dress/i, 'shield'],
  [/money|currency|euro|dollar|pound|rupiah|baht|dirham|atm|card|cash|tip|budget|cost|price|bargain|pass\b/i, 'coin'],
  [/flight|air|plane/i, 'layover'], [/train|rail|metro|mtr|subway|shinkansen|\bjr\b|tube/i, 'train'], [/bus|tram|coach/i, 'bus'],
  [/taxi|grab|gojek|uber|careem|car|driv|road|tuk|bike|scooter/i, 'car'], [/ferr|boat|abra|ship|cruise|island/i, 'ship'], [/walk/i, 'walk'],
  [/monsoon|rain|wet|typhoon/i, 'rain'], [/winter|snow|cold|aurora/i, 'snow'], [/spring|autumn|fall|blossom|foliage/i, 'leaf'],
  [/summer|hot|dry|best|peak|shoulder|season|temperature|weather/i, 'sun'], [/avoid|note|ramadan|festival|holiday/i, 'info'],
];
const iconFor = (label) => (ICON_FOR.find(([re]) => re.test(label)) || [, 'info'])[1];
function factCards(html) {
  // Guides written as "<h3>Title</h3><p>…</p>" blocks: each block becomes a card
  if ((html.match(/<h3>/g) || []).length >= 2) {
    const i = html.indexOf('<h3>');
    const blocks = html.slice(i).split(/(?=<h3>)/).map((b) => {
      const m = b.match(/^<h3>([\s\S]*?)<\/h3>([\s\S]*)$/); if (!m) return null;
      const label = m[1].replace(/<[^>]+>/g, '').trim();
      return `<div class="fcard"><span class="fc-ic">${icon(iconFor(label), 22)}</span><div><h3>${m[1]}</h3>${m[2].trim()}</div></div>`;
    }).filter(Boolean);
    return html.slice(0, i) + `<div class="fcards">${blocks.join('')}</div>\n`;
  }
  return html.replace(/(?:<p><strong>[^<]{2,60}?<\/strong>[\s\S]*?<\/p>\s*){2,}/g, (run) => {
    const cards = [...run.matchAll(/<p><strong>([^<]{2,60}?)<\/strong>\s*([\s\S]*?)<\/p>/g)].map(([, k, v]) => {
      const label = k.replace(/[:.]\s*$/, '').trim();
      return `<div class="fcard"><span class="fc-ic">${icon(iconFor(label), 22)}</span><div><h3>${label}</h3><p>${v.replace(/^[:.\s]+/, '')}</p></div></div>`;
    });
    return `<div class="fcards">${cards.join('')}</div>\n`;
  });
}

// ---------- New sections (issue #62), from data/guide-extras.json ----------
const EXTRAS = (() => { try { return JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'guide-extras.json'), 'utf8')).guides; } catch (e) { return {}; } })();
// Safety notes and the 'flying via the Gulf' line (issue #121)
const NOTES = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'travel-notes.json'), 'utf8'));
const viaGulf = (t) => /Gulf|Dubai|Doha/.test(t || '');
function gettingThere(g, x) {
  if (!x || !x.fly) return '';
  const card = (from, t) => t ? `<div class="route"><span class="rt-from">${from}</span><span class="rt-line" aria-hidden="true">${icon('layover', 18)}</span><span class="rt-to">${esc(g.country)}</span><p>${t}</p></div>` : '';
  return `<div class="routes">${card('Singapore', x.fly.sg)}${card('India', x.fly.in)}</div>${x.fly.note ? `<p>${x.fly.note}</p>` : ''}${viaGulf(x.fly.in) && !NOTES.notes[g.slug] ? `<p>${NOTES.gulf}</p>` : ''}`;
}
function whereToStay(x) {
  if (!x || !x.stay || !x.stay.length) return '';
  return `<div class="stays">${x.stay.map(([area, why, who]) => `<div class="stay"><span class="fc-ic">${icon('bed', 20)}</span><div><h3>${area}</h3><p>${why}</p>${who ? `<small>${who}</small>` : ''}</div></div>`).join('')}</div>`;
}
const COSTS = [['/destinations/bali.html#from-india', 'Bali'], ['/blog/vietnam-travel-guide.html', 'Vietnam'], ['/blog/japan-trip-cost-from-india.html', 'Japan'], ['/destinations/egypt.html#from-india', 'Egypt'], ['/destinations/greece.html#from-india', 'Greece'], ['/destinations/portugal.html#from-india', 'Portugal']];
// "From India": what the whole trip costs, tips and mistakes (guide-extras "india", issue #120)
function fromIndia(g, x) {
  const n = x && x.india; if (!n) return '';
  const list = (l) => `<ul>\n${l.map((t) => `<li>${t}</li>`).join('\n')}\n</ul>`;
  return `<p>${n.intro}</p>
<div class="table-wrap"><table style="min-width:0">
<tr><th>For one person, sharing a room</th><th>Rupees</th></tr>
${n.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('\n')}
<tr><td><strong>Total</strong></td><td><strong>About ${n.total}</strong></td></tr>
</table></div>
<p>These are estimates from December 2026, from fare websites and travel guides. Prices change with the season, so check before you book.</p>
<h3>How to spend less and see more</h3>
${list(n.tips)}
<h3>Mistakes to avoid</h3>
${list(n.mistakes)}
<p>Compare with other trips from India: ${COSTS.filter(([u]) => !u.includes(`/${g.slug}.html`)).map(([u, t]) => `<a href="${u}">${t}</a>`).join(', ')}.</p>`;
}
function vegBox(x) {
  return x && x.veg ? `<div class="vegbox"><span class="fc-ic">${icon('leaf', 22)}</span><div><b>Vegetarian and Indian food</b><p>${x.veg}</p></div></div>` : '';
}
// Where a mid-range day's budget goes (approximate split of the daily budget in the badge)
function costSplit(g, x) {
  if (!x || !x.split) return '';
  const parts = [['stay', 'Stay', 'bed'], ['food', 'Food', 'food'], ['transport', 'Getting around', 'bus'], ['sights', 'Sights & extras', 'visa']];
  const tot = parts.reduce((s, [k]) => s + (x.split[k] || 0), 0); if (!tot) return '';
  const rr = rupeeRange(g.badges.budget || '');
  const mid = rr ? (rr.lo + rr.hi) / 2 : 0;
  return `<figure class="csplit"><figcaption><b>Where a day's budget goes</b><span>Mid-range, per person${mid ? `, about ₹${Math.round(mid / 100) * 100 >= 1000 ? (Math.round(mid / 100) * 100).toLocaleString('en-IN') : mid} a day` : ''}</span></figcaption>
  <div class="cs-bar" aria-hidden="true">${parts.map(([k], i) => x.split[k] ? `<i class="cs-${i}" style="flex:${x.split[k]}"></i>` : '').join('')}</div>
  <ul>${parts.map(([k, label, ic], i) => x.split[k] ? `<li class="cs-${i}"><span class="fc-ic">${icon(ic, 18)}</span><b>${label}</b><span>${Math.round(100 * x.split[k] / tot)}%${mid ? ` · ≈ ₹${(Math.round(mid * x.split[k] / tot / 100) * 100).toLocaleString('en-IN')}` : ''}</span></li>` : '').join('')}</ul>
</figure>`;
}

// Which plan a day first appears in, for guides with several trip lengths (e.g. [3, 5, 7])
const planOf = (plans, i) => (plans || []).find(n => i < n);

function dayCard(d, i, plans) {
  const rows = d.periods.map(([when, what]) => `<div class="day-row"><div class="when">${esc(when)}</div><div class="what">${fixAmp(what)}</div></div>`).join('\n');
  const first = planOf(plans, i);
  const tag = plans && first !== plans[0] ? `<span class="day-plan">${first}-day plan</span>` : '';
  return `<div class="day">
  <div class="day-head"><span class="n">${i + 1}</span><h3>${esc(d.title)}</h3>${tag}</div>
${rows}
  <div class="day-foot"><span class="cost">${esc(d.cost)}</span>${d.note ? fixAmp(d.note) : ''}</div>
</div>`;
}

function build(g) {
  const url = `${SITE}/destinations/${g.slug}.html`;
  const hero = `/images/destinations/${g.slug}-hero.webp`;
  const og = fs.existsSync(path.join(ROOT, 'images', 'og', `${g.slug}.jpg`)) ? `${SITE}/images/og/${g.slug}.jpg` : SITE + hero;
  const why = g.sections.find(s => s.id === 'why-visit');
  // First sentence of "Why visit", or the first ~180 characters cut at a word
  const whyText = plain(why ? why.html : '');
  const dek = (whyText.match(/^.{40,200}?[.!?](?=\s|$)/) || [whyText.slice(0, 180).replace(/\s+\S*$/, '') + '…'])[0];
  const inr = g.badges.budget ? rupees(g.badges.budget) : null;
  const faq0 = g.faq && g.faq.length ? g.faq : autoFaq(g), more = (EXTRAS[g.slug] && EXTRAS[g.slug].india && EXTRAS[g.slug].india.faq) || [];
  const faq = [...more, ...faq0.filter(([q]) => !(more.length && /trip cost per day/.test(q)))];
  const days = g.sections.find(s => s.id === 'itineraries');

  const toc = [];
  const body = [];

  body.push(`<div class="gpass"><div class="gp-main"><div class="gp-top" aria-hidden="true"><span>Boarding pass · at a glance</span><span>Love &amp; Layovers</span></div><div class="glance">
  <div><small>Daily budget</small><b>${esc(g.badges.budget || '—')}</b>${inr ? `<span>${esc(inr)} per person</span>` : ''}</div>
  <div><small>Best time</small><b>${esc(g.badges.best || 'Year-round')}</b></div>
  <div><small>Visa for Indians</small><b>${esc(g.badges.visa || 'Check before travel')}</b></div>
  <div><small>Itinerary</small><b>${days && days.plans ? days.plans.join(', ').replace(/, (\d+)$/, ' or $1') + ' days' : `${days ? days.days.length : 0}-day plan`}</b><span>Day by day, with costs</span></div>
</div></div><div class="gp-stub" aria-hidden="true"><small>From</small><b>India</b><small>To</small><b>${esc(g.country)}</b><i></i></div></div>`);
  if (NOTES.notes[g.slug]) body.push(`<div class="note"><b>Before you book</b>${NOTES.notes[g.slug]}</div>`);
  body.push(quickFacts(g));
  const city = CITY[g.slug];
  if (city) body.push(`<div class="live" id="live" data-lat="${city[1]}" data-lon="${city[2]}" data-cur="${city[3]}" hidden>
  <div class="live-w" hidden><small>Right now in ${esc(city[0])}</small><b data-w></b><span data-w2></span></div>
  <div class="live-r" hidden><small>Rupee rate today</small><b data-r></b><span data-r2></span></div>
  <p class="live-src">Live weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a><span data-fx-src hidden> · <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates by Exchange Rate API</a></span></p>
</div>`);

  // Trip budget calculator: days x travellers x daily budget (per person, in rupees), excluding flights
  const rr = g.badges.budget ? rupeeRange(g.badges.budget) : null;
  if (rr && rr.lo > 0 && rr.hi >= rr.lo) {
    const d0 = days && days.plans ? days.plans[Math.floor((days.plans.length - 1) / 2)] : 5;
    body.push(`<div class="tbc" data-tbc data-lo="${rr.lo}" data-hi="${rr.hi}" data-country="${esc(g.country)}">
  <div class="tbc-head"><small>Trip budget calculator</small><b>How much will ${esc(g.country)} cost you?</b></div>
  <div class="tbc-ctrls">
    <label>Days <output data-o="d">${d0}</output><input type="range" min="2" max="14" value="${d0}" data-i="d" aria-label="Number of days"></label>
    <label>Travellers <output data-o="p">2</output><input type="range" min="1" max="6" value="2" data-i="p" aria-label="Number of travellers"></label>
  </div>
  <div class="tbc-out"><span>Estimated spend on the ground</span><b data-total>…</b><small>Hotel, food, local transport and sightseeing at our mid-range daily budget. Flights and visa not included.</small></div>
</div>`);
  }

  const X = EXTRAS[g.slug];
  body.push(costSplit(g, X));

  for (const s of g.sections) {
    if (s.id === 'itineraries') {
      // Our videos sit just before the itinerary
      toc.push(['watch', g.filmed ? `Our ${g.country} videos` : 'Our travel films']);
      const fallback = g.video
        ? `<a class="trip-video" href="https://www.youtube.com/watch?v=${g.video.id}" target="_blank" rel="noopener"><div class="trip-video-thumb"><img src="https://i.ytimg.com/vi/${g.video.id}/hqdefault.jpg" alt="${esc(g.video.name)}" loading="lazy" width="480" height="360"><span class="tv-play" aria-hidden="true">▶</span></div><div class="trip-video-body"><b>${esc(g.video.name)}</b><span>Watch on YouTube →</span></div></a>`
        : `<div class="watch-empty">${g.filmed ? `We film ${esc(g.country)} regularly. Browse the latest on our channel.` : `New travel films every week. Search our channel for ${esc(g.country)} or subscribe so you don't miss the next trip.`}</div>`;
      body.push(`<h2 id="watch">${g.filmed ? `Watch Our ${esc(g.country)} Videos` : 'Watch Our Travel Films'}</h2>
<div class="watch-box">
  <p>${g.watchIntro ? fixAmp(g.watchIntro) : g.filmed
    ? `We filmed ${esc(g.country)} so you can see the places in this guide before you go: how busy they get, what they cost and what they really look like.`
    : `We turn our trips into films and Reels. Watching is the easiest way to get a feel for a place before you plan.`}</p>
  <div class="trip-videos-grid" data-keywords="${esc(g.videoKeywords)}">${fallback}</div>
  <div class="row">
    <a class="btn btn-yt" href="${CHANNEL_SEARCH(g.country)}" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> ${g.filmed ? `All our ${esc(g.country)} videos` : `Search our channel for ${esc(g.country)}`}</a>
    <a class="btn btn-ghost" href="${SUBSCRIBE}" target="_blank" rel="noopener">Subscribe</a>
  </div>
</div>`);
      toc.push([s.id, s.title.replace(/^Free\s+/, '')]);
      const tabs = s.plans && s.plans.length > 1
        ? `<div class="plan-tabs" role="tablist" aria-label="Trip length">${s.plans.map((n, i) => `<button type="button" role="tab" id="itinerary-${n}" data-plan="${n}" aria-selected="${i === 0}">${n} days</button>`).join('')}</div>`
        : '';
      body.push(`<h2 id="${s.id}">${esc(s.title)}</h2>\n${fixAmp(s.html)}\n${planTable(g, s)}${tabs}<div class="days"${s.plans ? ` data-plans="${s.plans.join(',')}"` : ''}>\n${s.days.map((d, i) => dayCard(d, i, s.plans)).join('\n')}\n</div>${s.after ? '\n' + fixAmp(s.after) : ''}`);
      // Klook tickets & tours, right after the plan (only for guides listed in data/klook.json)
      const book = klookBox(KLOOK.guides[g.slug], { heading: `${g.country} tickets & tours we\u2019d book` });
      if (book) { toc.push(['book', 'Tickets & tours']); body.push(book); }
      const stays = whereToStay(X);
      const ind = fromIndia(g, X);
      if (ind) { toc.push(['from-india', 'Cost from India']); body.push(`<h2 id="from-india">${esc(g.country)} Trip Cost From India: ${X.india.days} Days</h2>\n${ind}`); }
      if (stays) { toc.push(['where-to-stay', 'Where to stay']); body.push(`<h2 id="where-to-stay">Where to Stay in ${esc(g.country)}</h2>\n${stays}`); }
      continue;
    }
    if (s.id === 'getting-around') {
      const there = gettingThere(g, X);
      if (there) { toc.push(['getting-there', 'Getting there']); body.push(`<h2 id="getting-there">Getting to ${esc(g.country)}</h2>\n${there}`); }
    }
    if (s.id === 'getting-around' && !g.sections.some((x) => x.id === 'best-time') && CLIMATE[g.slug]) {
      toc.push(['best-time', 'Best time to visit']);
      body.push(`<h2 id="best-time">Best Time to Visit ${esc(g.country)}</h2>\n${monthStrip(g)}\n<p><strong>Best months:</strong> ${esc(g.badges.best || 'year-round')}.</p>`);
    }
    toc.push([s.id, s.id === 'essentials' ? 'Travel tips' : s.title.replace(/\?$/, '').replace(/^Why Visit .*/, 'Why visit')]);
    let html = fixAmp(s.html);
    if (['essentials', 'getting-around', 'best-time'].includes(s.id)) html = factCards(html);
    if (s.id === 'best-time') html = monthStrip(g) + '\n' + html;
    if (s.id === 'food') html = html.replace(/<ul>([\s\S]*?)<\/ul>/, (m, li) => `<ul class="dishes">${li.replace(/<\/strong>\s*[—–-]\s*([a-z]?)/g, (m, c) => '</strong>' + c.toUpperCase())}</ul>`);
    if (s.id === 'food') html = vegBox(X) + html;
    if (s.id === 'food' && g.foodImage) {
      html = `<figure class="guide-figure"><img src="${g.foodImage.src}" alt="${esc(g.foodImage.alt)}" width="1000" height="625" loading="lazy">${g.foodImage.caption ? `<figcaption>${esc(g.foodImage.caption)}</figcaption>` : ''}</figure>\n` + html;
    }
    // "Travel tips" is what people search for ("canada travel tips"), so say it in the heading
    const heading = s.id === 'essentials' ? `${g.country} Travel Tips: Visa, Money and Safety` : s.title;
    body.push(`<h2 id="${s.id}">${esc(heading)}</h2>\n${html}`);
  }

  if (faq.length) {
    toc.push(['faq', 'FAQs']);
    body.push(`<h2 id="faq">${esc(g.country)} FAQs</h2>\n<div class="post-faq">\n${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}\n</div>`);
  }
  body.push(`<aside class="start-here" aria-label="Start here">
  <small>Start here</small>
  <b>Planning ${esc(g.country)}? Work out your numbers first.</b>
  <nav class="sh-links">
    <a href="/singapore-trip-cost-calculator.html">Trip cost calculator</a>
    <a href="/visa-checker.html">Visa checker</a>
    <a href="/trip-finder.html">Where should I go?</a>
    <a href="/ask-us.html">Ask us a question</a>
  </nav>
</aside>`);
  body.push(newsletterBox());
  body.push(`<div class="post-follow">
  <h2>Never miss a trip</h2>
  <p>New travel films every week on YouTube, plus stories, Reels and food finds on Instagram.</p>
  <div class="row">
    <a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> Subscribe on YouTube</a>
    <a class="btn btn-ig" href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">Follow on Instagram</a>
${waChannelBtn() ? `    ${waChannelBtn()}\n` : ''}  </div>
</div>
<p class="updated">We checked visa rules, flight routes, main ticket prices and exchange rates in ${datesOf(g.slug).facts}. Daily budgets are approximate, from ${datesOf(g.slug).budgets}. Things change often, so please check official websites before you book.</p>`);

  const readNext = (g.readNext || []).map(href => {
    const file = path.join(ROOT, href);
    if (!fs.existsSync(file)) return '';
    const t = (fs.readFileSync(file, 'utf8').match(/<title>([^<]+)<\/title>/) || [, href])[1].split(/\s[-—|:]\s|:\s/)[0];
    const og2 = (fs.readFileSync(file, 'utf8').match(/<meta property="og:image" content="https:\/\/www\.loveandlayover\.in([^"]+)"/) || [])[1];
    return `<a class="post" href="${href}"><div class="post-img">${og2 ? `<img src="${og2}" alt="${esc(t)}" loading="lazy" width="640" height="400">` : ''}</div><div class="post-body"><h3>${t}</h3></div></a>`;
  }).join('');

  const related = g.related.filter(s => CARD[s]).map(s => `<a class="dest-card" href="/destinations/${s}.html"><img class="photo" src="/images/destinations/thumbs/${s}-hero.webp" alt="${esc(altFor(`/images/destinations/thumbs/${s}-hero.webp`))}" loading="lazy" width="640" height="800"><div class="txt"><img class="flag" src="${CARD[s].flag}" alt="${esc(altFor(CARD[s].flag))}" width="28" height="21" loading="lazy"><h3>${esc(CARD[s].name)}</h3><p>${CARD[s].line}</p></div></a>`).join('\n');

  const creditKeys = [`${g.slug}-hero`, g.foodImage ? g.foodImage.src.split('/').pop().replace('.webp', '') : null].filter(Boolean);
  const creditLine = creditKeys.map(credit).filter(Boolean).join(' · ');

  const schema = [
    ld({ '@context': 'https://schema.org', '@type': 'Article', '@id': url, headline: g.h1, description: g.description, image: og,
      datePublished: g.datePublished, dateModified: g.dateModified, inLanguage: 'en',
      author: { '@type': 'Organization', '@id': SITE + '/#organization', name: 'Love and Layovers' },
      publisher: { '@type': 'Organization', '@id': SITE + '/#organization', name: 'Love and Layovers', logo: { '@type': 'ImageObject', url: SITE + '/public/images/brand/logo-512.png' } },
      about: { '@type': 'Country', name: g.country }, mainEntityOfPage: url }),
    ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Destinations', item: SITE + '/destinations/' },
      { '@type': 'ListItem', position: 3, name: g.country, item: url }] }),
    faq.length ? ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }) : '',
    g.video ? ld({ '@context': 'https://schema.org', '@type': 'VideoObject', name: g.video.name, description: g.video.description,
      thumbnailUrl: `https://i.ytimg.com/vi/${g.video.id}/hqdefault.jpg`, uploadDate: g.video.uploadDate,
      contentUrl: `https://www.youtube.com/watch?v=${g.video.id}`, embedUrl: `https://www.youtube.com/embed/${g.video.id}` }) : '',
  ].filter(Boolean).join('\n');

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(g.title)}</title>
<meta name="description" content="${esc(g.description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(g.title)}">
<meta property="og:description" content="${esc(g.description)}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Love and Layovers">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(g.title)}">
<meta name="twitter:description" content="${esc(g.description)}">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" as="image" href="${hero}" type="image/webp">
${FONTS}
${schema}
<script>(function(){var d=0;function g(){if(d)return;d=1;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-5D7GNE6JQL';document.head.appendChild(s)}['pointerdown','keydown','scroll','touchstart'].forEach(function(e){addEventListener(e,g,{once:true,passive:true})});addEventListener('load',function(){setTimeout(g,3000)})})();</script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-5D7GNE6JQL');
</script>
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=12">
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('destinations')}

<main id="main">
<section class="post-hero guide-hero" style="background-image: url('${hero}')">
  <div class="wrap">
    <nav class="post-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/destinations/">Destinations</a> › ${esc(g.country)}</nav>
    <h1>${esc(g.h1)}</h1>
    <p class="dek">${esc(dek)}</p>
    <div class="post-meta-row"><span>Checked ${datesOf(g.slug).facts}</span><span>Budget: ${esc(g.badges.budget || '')}</span><span>Best: ${esc(g.badges.best || '')}</span><span>Visa: ${esc(g.badges.visa || '')}</span></div>
    <div class="guide-cta">
      ${g.filmed ? `<a class="btn btn-yt" href="#watch"><span aria-hidden="true">▶</span> Watch our ${esc(g.country)} videos</a>` : `<a class="btn btn-yt" href="${SUBSCRIBE}" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> Subscribe for new trips</a>`}
      <a class="btn btn-outline-light" href="#itineraries">${days && days.plans ? `See the ${days.plans.join(', ').replace(/, (\d+)$/, ' &amp; $1')}-day plans` : `See the ${days ? days.days.length : 3}-day plan`} ↓</a>
    </div>
  </div>
</section>

<div class="wrap post-layout">
  <article class="post-body">
${body.join('\n\n')}
  </article>
  <aside class="toc" aria-label="On this page">
    <h2>In this guide</h2>
    <ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol>
  </aside>
</div>
${readNext ? `
<section class="guide-more">
  <div class="wrap">
    <h2>Read next</h2>
    <div class="posts">${readNext}</div>
  </div>
</section>` : ''}
<section class="guide-more">
  <div class="wrap">
    <h2>Explore related destinations</h2>
    <div class="dest-cards">
${related}
    </div>
  </div>
</section>
${creditLine ? `<div class="wrap"><p class="photo-credit">Photos via Wikimedia Commons: ${creditLine} — <a href="/credits.html">all photo credits</a></p></div>` : ''}
</main>

${footer()}

<div class="action-bar">
  <a class="btn btn-yt" href="${g.filmed ? CHANNEL_SEARCH(g.country) : SUBSCRIBE}" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> ${g.filmed ? `Watch our ${esc(g.country)} videos` : 'Subscribe on YouTube'}</a>
</div>

${SCRIPT}
<script src="/js/trip-videos.js" defer></script>
<script src="/js/live-info.js" defer></script>
${days && days.plans && days.plans.length > 1 ? `<script>
  // Trip-length tabs: show the first N days (all days stay in the page for readers without JS)
  (function () {
    var box = document.querySelector('.days[data-plans]'); if (!box) return;
    var tabs = [].slice.call(document.querySelectorAll('.plan-tabs [data-plan]'));
    function pick(n, scroll) {
      box.setAttribute('data-show', n);
      [].forEach.call(box.children, function (d, i) { d.hidden = i >= n; });
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.dataset.plan === String(n)); });
      if (scroll) document.getElementById('itineraries').scrollIntoView({ behavior: 'smooth' });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () {
      pick(+t.dataset.plan);
      try { history.replaceState(null, '', '#itinerary-' + t.dataset.plan); } catch (e) {}
      if (window.gtag) window.gtag('event', 'itinerary_tab', { days: +t.dataset.plan });
    }); });
    var m = location.hash.match(/^#itinerary-(\\d+)$/);
    pick(m ? +m[1] : +tabs[0].dataset.plan, !!m);
  })();
</script>` : ''}
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, 'destinations', `${g.slug}.html`), page);
  return page.length;
}

const only = process.argv.slice(2);
const files = fs.readdirSync(DATA).filter(f => f.endsWith('.json') && (!only.length || only.includes(f.slice(0, -5))));
for (const f of files) {
  const g = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  for (const k of ['slug', 'title', 'description', 'h1', 'country', 'badges', 'sections', 'related']) if (!g[k]) throw new Error(`${f}: missing ${k}`);
  if (g.title.length > 60 || g.description.length > 160) console.warn(`! ${g.slug}: title ${g.title.length} / description ${g.description.length} chars`);
  build(g);
}
console.log(`Built ${files.length} destination guides`);
