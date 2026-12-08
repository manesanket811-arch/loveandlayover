// Make phone-sized copies of the big header photos: images/destinations/<name>-hero.webp →
// images/destinations/m/<name>-hero.webp (828px wide, enough for a phone screen at 2x).
// The full-size originals are 1800px and often 500–750 KB, which slows pages on mobile data.
// scripts/apply-mobile-heroes.cjs (part of build-all) then serves the small copy to phones.
//
// Needs sharp, so it isn't part of build-all: run it after adding a new hero photo:
//   node scripts/make-mobile-heroes.cjs            (only missing copies)
//   FORCE=1 node scripts/make-mobile-heroes.cjs    (redo all)
// scripts/fetch-destination-images.cjs also calls it for photos it downloads.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { SITE_DIR: ROOT } = require('./paths.cjs');

const SRC = path.join(ROOT, 'images', 'destinations');
const OUT = path.join(SRC, 'm');
const WIDTH = 828, QUALITY = 62;

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  let made = 0, before = 0, after = 0;
  for (const f of fs.readdirSync(SRC).filter(f => /-hero\.webp$/.test(f))) {
    const out = path.join(OUT, f);
    if (!process.env.FORCE && fs.existsSync(out)) continue;
    const src = path.join(SRC, f);
    const buf = await sharp(src).resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer();
    fs.writeFileSync(out, buf);
    before += fs.statSync(src).size; after += buf.length; made++;
  }
  console.log(`mobile heroes: ${made} made${made ? ` (${Math.round(before / 1024)} KB → ${Math.round(after / 1024)} KB)` : ''}`);
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = main;
