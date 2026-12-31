// The owner's map of the whole site: docs/SITE-MAP.md (not published, docs/ never goes live).
// Pages, dates and counts are read from the site and data/; the descriptions of tools, jobs and
// services come from data/owner-map.json. Runs at the end of build-all, so it is never out of date.
const fs = require('fs');
const path = require('path');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');
const json = (f) => JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'));
const M = json('data/owner-map.json'), blog = json('data/blog.json');
const LIVE = 'https://www.loveandlayover.in/', EDIT = 'https://github.com/manesanket811-arch/loveandlayover/blob/main/';
const dec = (s) => s.replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
const table = (h, rows) => `| ${h.join(' | ')} |\n|${h.map(() => '---').join('|')}|\n${rows.map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n')}\n`;
const html = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const title = (h) => dec((h.match(/<title>([^<]*)/) || [, ''])[1]).replace(/ \| Love and Layovers$/, '');
const live = (t, u) => `[${t}](${LIVE}${u === 'index.html' ? '' : u})`;
const src = (f) => `[${f.split('/').pop() || f}](${EDIT}${f})`;
const isForward = (h) => /http-equiv="refresh"/.test(h);

const top = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(f)).map((f) => ({ f, slug: f.slice(0, -5), h: html(f) }));
const forwards = top.filter((p) => isForward(p.h));
const pages = top.filter((p) => !isForward(p.h));
const missing = pages.filter((p) => !M.pages[p.slug]).map((p) => p.f);
const of = (kind) => Object.entries(M.pages).filter(([s, v]) => v[0] === kind && pages.some((p) => p.slug === s));
const rows = (kind) => of(kind).map(([s, v]) => [live(v[1], `${s}.html`), v[2]]);

const posts = {};
for (const f of fs.readdirSync(path.join(REPO, 'data/posts')).filter((x) => x.endsWith('.json'))) { const p = json(`data/posts/${f}`); posts[p.slug] = p; }
const seen = new Set(), day = (p) => p.modified || p.published || '';
const line = (p) => [live(dec(p.title), `blog/${p.slug}.html`), day(p), p.alternates && p.lang !== 'hi' && p.alternates.hi ? live('Yes', p.alternates.hi.slice(1)) : '', src(`data/posts/${p.slug}.json`)];
const sections = blog.sections.map((s) => {
  const list = s.posts.map((u) => (u.match(/^\/blog\/([\w-]+)\.html$/) || [])[1]).filter((x) => posts[x] && !seen.has(x));
  list.forEach((x) => seen.add(x));
  return { title: s.title, list };
});
const rest = Object.keys(posts).filter((x) => !seen.has(x)).sort();
if (rest.length) sections.push({ title: 'On the News page, not in the Blog list', list: rest });

const countries = fs.readdirSync(path.join(ROOT, 'destinations')).filter((f) => f.endsWith('.html') && f !== 'index.html');
const vids = fs.readdirSync(path.join(ROOT, 'videos')).filter((f) => f.endsWith('.html')).map((f) => ({ f, h: html(`videos/${f}`) })).filter((v) => !isForward(v.h));
const shorts = vids.filter((v) => /<meta name="robots" content="noindex/.test(v.h));
const series = require('./video-series.cjs').series;
const months = fs.readdirSync(path.join(ROOT, 'singapore-events')).filter((f) => f.endsWith('.html')).sort();
const yearly = Object.values(posts).filter((p) => /20\d\d/.test(p.title) && p.slug !== undefined).sort((a, b) => a.slug.localeCompare(b.slug));
const flows = fs.readdirSync(path.join(REPO, '.github/workflows')).filter((f) => f.endsWith('.yml')).map((f) => f.slice(0, -4));
const noFlow = flows.filter((f) => !M.workflows[f]);
const hindi = Object.values(posts).filter((p) => p.lang === 'hi').length;
const n = Object.keys(posts).length;

const out = `# Map of our site

Your guide to what is where on [www.loveandlayover.in](${LIVE}). It's for you, not for visitors: this page is never published on the website.

**It writes itself** every time the site is rebuilt, so don't edit it here. Only the short descriptions are written by hand, in ${src('data/owner-map.json')}.

> This repository is public, so anyone on GitHub could read this page. It has no passwords, visitor numbers or other private information.

## Jump to
- [The site in numbers](#the-site-in-numbers)
- [I want to change something](#i-want-to-change-something)
- [Main pages](#main-pages)
- [Tools and calculators](#tools-and-calculators)
- [Guides](#guides)
- [Country guides](#country-guides)
- [Videos and events](#videos-and-events)
- [Pages with a year in the title](#pages-with-a-year-in-the-title)
- [What runs by itself](#what-runs-by-itself)
- [Services we use](#services-we-use)
- [Pages Google doesn't list](#pages-google-doesnt-list)
- [Documents and records](#documents-and-records)

## The site in numbers

${table(['What', 'How many'], [
  ['Guides', `${n} (${n - hindi} English, ${hindi} Hindi)`],
  ['Country guides', countries.length],
  ['Tools and calculators', `${of('tool').length}, plus ${M.insideGuides.length} inside guides`],
  ['Main pages and pages for brands', of('main').length + of('brands').length],
  ['Video pages', `${vids.length - shorts.length - series.length} videos, ${shorts.length} Shorts, ${series.length} series`],
  ['Monthly event pages', months.length],
  ['Automatic jobs', flows.length],
])}
## I want to change something

The easiest way is to ask Claude. If you want to look yourself:

${table(['To change', 'Look in'], M.change)}
## Main pages

${table(['Page', 'What it is for'], rows('main'))}
**For brands**

${table(['Page', 'What it is for'], rows('brands'))}
## Tools and calculators

${table(['Tool', 'What it does', 'When it needs an update', 'Where it is made'], of('tool').map(([s, v]) => [live(v[1], `${s}.html`), v[2], v[4], src(v[3])]))}
**Small tools inside guides**

${table(['Tool', 'Guide', 'Where it is made'], M.insideGuides.filter(([, s]) => posts[s]).map(([t, s, f]) => [t, live(dec(posts[s].title), `blog/${s}.html`), src(f)]))}
## Guides

"Last updated" is the day the text was last changed or checked.

${sections.filter((s) => s.list.length).map((s) => `### ${s.title} (${s.list.length})\n\n${table(['Guide', 'Last updated', 'Hindi version', 'File'], s.list.map((x) => line(posts[x])))}`).join('\n')}
## Country guides

All ${countries.length} are on the ${live('Destinations page', 'destinations/')}. Each one has its own file in ${src('data/guides')}.

${countries.map((f) => live((title(html(`destinations/${f}`)).split(/[:|(]/)[0].trim(), f.slice(0, -5).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())), `destinations/${f}`)).join(' · ')}

## Videos and events

${table(['What', 'Where'], [
  ...series.map((s) => [live(dec(s.title), s.url.slice(1)), 'Video series page']),
  [live('All videos', 'videos.html'), `${vids.length - shorts.length - series.length} video pages and ${shorts.length} Shorts pages. The Shorts pages are open to visitors but hidden from Google`],
  ...months.map((f) => [live(`Events ${f.slice(0, -5)}`, `singapore-events/${f}`), src(`data/singapore-months/${f.slice(0, -5)}.json`)]),
])}
## Pages with a year in the title

These get old. Update them for the new year or season, or decide to stop.

${table(['Guide', 'Last updated'], yearly.map((p) => [live(dec(p.title), `blog/${p.slug}.html`), day(p)]))}
## What runs by itself

**On GitHub** (see the [Actions page](https://github.com/manesanket811-arch/loveandlayover/actions))

${table(['When', 'Job', 'What it does'], Object.entries(M.workflows).filter(([f]) => flows.includes(f)).map(([f, v]) => [v[0], src(`.github/workflows/${f}.yml`), v[1]]))}
**With Claude.** These repeat. One-time reminders are in your list of scheduled tasks in the Claude app.

${table(['When', 'What it does'], M.claude)}
## Services we use

${table(['Service', 'What for'], M.services)}
## Pages Google doesn't list

Visitors can open these, but they stay out of Google on purpose.

${table(['Page', 'What it is for'], rows('hidden'))}
**Old addresses that forward to another page:** ${forwards.map((p) => `\`/${p.f}\` to \`${(p.h.match(/url=([^"]+)"/) || [])[1]}\``).join(', ')}

## Documents and records

${table(['Where', 'What'], Object.entries(M.docs).map(([f, t]) => [`[${f}](${EDIT}${f.replace(/\/$/, '')})`, t]))}
- [Links waiting for Google](https://github.com/manesanket811-arch/loveandlayover/issues/122)
- [Everything still open](https://github.com/manesanket811-arch/loveandlayover/issues)
- [Everything we've finished](https://github.com/manesanket811-arch/loveandlayover/issues?q=is%3Aissue+is%3Aclosed)
`;
const FILE = path.join(REPO, 'docs', 'SITE-MAP.md');
if (!fs.existsSync(FILE) || fs.readFileSync(FILE, 'utf8') !== out) fs.writeFileSync(FILE, out);
console.log(`docs/SITE-MAP.md: ${n} guides, ${countries.length} countries, ${of('tool').length} tools${missing.length + noFlow.length ? `. MISSING in data/owner-map.json: ${[...missing, ...noFlow].join(', ')}` : ''}`);
module.exports = { missing, noFlow };
