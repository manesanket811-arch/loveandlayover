// Serve the phone-sized header photo (images/destinations/m/<name>.webp, made by
// make-mobile-heroes.cjs) to screens up to 760px wide, on every page whose hero is a
// background image like  class="post-hero" style="background-image: url('/images/destinations/x-hero.webp')".
// Adds a small media-query <style> and splits the hero preload into a phone and a desktop
// preload, all between <!-- mobile-hero --> markers so re-running updates them. Pages whose
// photo has no phone copy are left as they are. No dependencies; part of build-all.
const fs = require('fs');
const path = require('path');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const MDIR = path.join(ROOT, 'images', 'destinations', 'm');
const BLOCK = /\n?<!-- mobile-hero -->[\s\S]*?<!-- \/mobile-hero -->/;
// Matches the hero as built (style="background-image: url(...)") or as rewritten by an earlier
// run (style="--hero-img: url(...)"). The rewrite matters: browsers fetch an image written in a
// style attribute straight away, before the phone CSS can swap it, so phones downloaded both.
const HERO = /class="([^"]*\bhero\b[^"]*|[\w-]*-hero[^"]*)" style="(?:background-image|--hero-img): url\('\/images\/destinations\/([\w-]+\.webp)'\)"/;

function files() {
  const list = fs.readdirSync(ROOT).filter(f => f.endsWith('.html'));
  for (const dir of ['blog', 'destinations']) {
    for (const f of fs.readdirSync(path.join(ROOT, dir))) if (f.endsWith('.html')) list.push(`${dir}/${f}`);
  }
  return list;
}

let pages = 0, changed = 0;
for (const file of files()) {
  const p = path.join(ROOT, file);
  let h = fs.readFileSync(p, 'utf8');
  const before = h;
  // undo a previous run: drop the block and put back the plain preload it replaced
  const old = h.match(BLOCK);
  if (old) {
    const orig = old[0].match(/<!-- orig: (.*?) -->/);
    h = h.replace(BLOCK, orig ? '\n' + orig[1] : '');
  }
  const m = h.match(HERO);
  if (m && fs.existsSync(path.join(MDIR, m[2]))) {
    const cls = m[1].split(/\s+/).find(c => /hero/.test(c));
    const full = `/images/destinations/${m[2]}`, small = `/images/destinations/m/${m[2]}`;
    const preRe = new RegExp(`\\n?<link rel="preload" as="image" href="${full.replace(/[.]/g, '\\.')}"[^>]*>`);
    const pre = h.match(preRe);
    if (pre) h = h.replace(preRe, '');
    const block = `\n<!-- mobile-hero -->${pre ? `<!-- orig: ${pre[0].trim()} -->` : ''}
<link rel="preload" as="image" href="${small}" type="image/webp" media="(max-width: 760px)">
<link rel="preload" as="image" href="${full}" type="image/webp" media="(min-width: 761px)">
<style>.${cls} { background-image: var(--hero-img) !important; } @media (max-width: 760px) { .${cls} { background-image: url('${small}') !important; } }</style>
<!-- /mobile-hero -->`;
    h = h.replace('</head>', block.slice(1) + '\n</head>');
    h = h.replace(m[0], `class="${m[1]}" style="--hero-img: url('${full}')"`);
    pages++;
  }
  // Tools and "This month": the photo is in the page's own <style>. Give phones the small copy and
  // load it early (a photo named only in CSS is found late).
  h = h.replace(/\n?<!-- tool-hero -->[\s\S]*?<!-- \/tool-hero -->/, '');
  const s = !m && h.match(/\.([\w-]+) \{ background: [^;{}]*url\('\/images\/destinations\/([\w-]+-hero\.webp)'\)/);
  if (s && h.includes(`<section class="${s[1]}"`) && fs.existsSync(path.join(MDIR, s[2]))) {
    h = h.replace('</head>', `<!-- tool-hero -->
<link rel="preload" as="image" href="/images/destinations/m/${s[2]}" type="image/webp" media="(max-width: 760px)">
<link rel="preload" as="image" href="/images/destinations/${s[2]}" type="image/webp" media="(min-width: 761px)">
<style>@media (max-width: 760px) { .${s[1]} { background-image: url('/images/destinations/m/${s[2]}'); } }</style>
<!-- /tool-hero -->
</head>`);
    pages++;
  }
  if (h !== before) { fs.writeFileSync(p, h); changed++; }
}
console.log(`mobile hero photos on ${pages} pages (${changed} files changed)`);
