// The three Instagram pictures for the area finder, from the rents in data/areas.json.
// Run again after a monthly rent update: NODE_PATH=/path/to/node_modules node docs/social/area-finder/make-slides.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..', '..', '..') + '/';
const { DATA, suggest } = require(R + 'scripts/area-finder.cjs'), { period } = require(R + 'scripts/rents.cjs');
const all = suggest({ size: '4', budget: 99999, offices: ['Raffles Place'], max: 60, care: [] }, DATA).sort((a, b) => a.rent - b.rent);
const lo = all[0], hi = all.at(-1), sgd = (n) => 'S$' + n.toLocaleString('en-US'), lakh = (n) => '₹' + (n * 70 / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' lakh';
const pick = [lo.id, 'woodlands', 'sengkang', 'punggol', 'bedok', 'tampines', 'toa-payoh', 'queenstown', hi.id].filter((x, i, a) => a.indexOf(x) === i).map((id) => all.find((a) => a.id === id)).sort((a, b) => a.rent - b.rent);
const f = (n) => fs.readFileSync(R + 'site/fonts/' + n).toString('base64');
const css = `@font-face{font-family:F;src:url(data:font/woff2;base64,${f('fraunces-latin-opsz-normal.woff2')});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;font-family:Inter,sans-serif;background:#0b1526;color:#fff;overflow:hidden;position:relative}
h1{font-family:F;font-weight:900;line-height:1.04;letter-spacing:-.02em}.k{font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#f0a559;font-size:30px}
.foot{position:absolute;left:72px;right:72px;bottom:56px;display:flex;justify-content:space-between;font-size:30px;font-weight:700;color:#ffffffd0}.sm{font-size:27px;color:#ffffffa8;line-height:1.4}`;
const foot = (n) => `<div class="foot"><span>loveandlayover.in</span><span>${n}/3</span></div>`;
const card = (a, c) => `<div style="background:#16233a;border-radius:32px;padding:40px 44px;border-left:14px solid ${c};display:flex;justify-content:space-between;align-items:center;gap:20px"><div style="font-size:42px;font-weight:700;line-height:1.2">${a.name}</div><div style="text-align:right;white-space:nowrap"><div style="font-family:F;font-weight:900;font-size:92px;line-height:1;color:${c}">${sgd(a.rent)}</div><div style="font-size:34px;font-weight:600;color:#ffffffc0;margin-top:10px">about ${lakh(a.rent)}</div></div></div>`;
const row = (a) => `<div style="display:grid;grid-template-columns:1.75fr .85fr .9fr;padding:19px 34px;border-top:2px solid #ffffff22;font-size:34px;font-weight:600;align-items:center"><span>${a.name}</span><b style="color:#f0a559">${sgd(a.rent)}</b><span style="color:#ffffffd0">${Math.max(5, Math.round(a.worst / 5) * 5)} min</span></div>`;
const slides = (shot) => [
  `<div style="padding:78px 72px 0"><div class="k">Renting in Singapore</div><h1 style="font-size:106px;margin-top:20px">Same size flat. ${sgd(hi.rent - lo.rent)} a month apart.</h1></div><div style="margin:58px 72px 0;display:grid;gap:26px">${card(lo, '#5eead4')}${card(hi, '#f0a559')}</div><p class="sm" style="margin:40px 72px 0">Middle monthly rent for a 4-room HDB flat (3 bedrooms), ${period()}. Official HDB data.</p>` + foot(1),
  `<div style="padding:78px 72px 0"><div class="k">3-bedroom HDB flat</div><h1 style="font-size:84px;margin-top:18px">What each area costs</h1></div><div style="margin:42px 72px 0;border-radius:32px;background:#16233a;overflow:hidden"><div style="display:grid;grid-template-columns:1.75fr .85fr .9fr;padding:22px 34px;font-size:27px;font-weight:800;color:#ffffffb0;align-items:end"><span>Area</span><span>Rent a month</span><span>Train to Raffles Place</span></div>${pick.map(row).join('')}</div><p class="sm" style="margin:30px 72px 0">Train times are estimates, without the walk and the wait.</p>` + foot(2),
  `<div style="padding:78px 72px 0"><div class="k">Free tool</div><h1 style="font-size:100px;margin-top:18px">Which area suits you?</h1><p style="font-size:38px;line-height:1.45;margin-top:28px;color:#ffffffd8">Enter your rent, your office and what matters to you. Get three areas that fit. <b style="color:#f0a559">Link in bio.</b></p></div><div style="position:absolute;left:150px;right:150px;top:470px;height:750px;border-radius:36px 36px 0 0;overflow:hidden;background:#fffcf7;border:10px solid #22314d;border-bottom:0"><img src="data:image/png;base64,${shot}" style="width:100%;display:block"></div><div style="position:absolute;left:0;right:0;bottom:0;height:130px;background:#0b1526"></div>` + foot(3)];
(async () => {
  const b = await chromium.launch(), m = await b.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2.5, reducedMotion: 'reduce' });
  await m.goto((process.env.BASE || 'https://www.loveandlayover.in') + '/singapore-area-finder.html?h=4&r=3500&o=Raffles+Place&p=Expo&m=45'); await m.waitForTimeout(1200);
  const box = await m.locator('.r-main').boundingBox(); const shot = (await m.screenshot({ fullPage: true, clip: { x: 8, y: box.y - 12, width: 374, height: 500 } })).toString('base64');
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } }); let i = 0;
  for (const s of slides(shot)) { await p.setContent(`<style>${css}</style>${s}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({ path: path.join(__dirname, `slide-${++i}.png`) }); }
  if (process.env.SHEET) { await p.setViewportSize({ width: 1560, height: 650 }); await p.setContent('<body style="margin:0;display:flex;gap:10px">' + [1, 2, 3].map((n) => `<img height=640 src="data:image/png;base64,${fs.readFileSync(path.join(__dirname, `slide-${n}.png`)).toString('base64')}">`).join('')); await p.waitForTimeout(200); await p.screenshot({ path: process.env.SHEET }); }
  await b.close();
})();
