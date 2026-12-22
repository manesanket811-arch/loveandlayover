// Dark mode (issue #57): every page sets the theme before it paints and has the toggle; the device
// setting is followed until the visitor picks a theme; their pick is remembered; and in dark mode
// no text is left unreadable (light text on a light panel, or any text below 3:1 contrast).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { serve, browser } = require('./helpers.cjs');

const SITE = path.join(__dirname, '..', 'site');
const htmlFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? htmlFiles(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.join(dir, e.name)] : []);

test('every page with the site header sets the theme early and has the toggle', () => {
  let checked = 0;
  for (const f of htmlFiles(SITE)) {
    const s = fs.readFileSync(f, 'utf8');
    if (!s.includes('/css/chrome.css')) continue;
    const rel = path.relative(SITE, f);
    assert.equal((s.match(/<script data-theme-init>/g) || []).length, 1, `${rel}: theme script`);
    assert.ok(s.indexOf('data-theme-init') < s.indexOf('<body'), `${rel}: theme script must be in <head>`);
    if (s.includes('<header class="hdr"')) assert.equal((s.match(/id="themeBtn"/g) || []).length, 1, `${rel}: toggle`);
    checked++;
  }
  assert.ok(checked > 200, `checked ${checked} pages`);
});

const KEY_PAGES = ['/', '/move.html', '/travel.html', '/tools.html', '/blog.html', '/singapore-news.html', '/destinations/', '/destinations/japan.html',
  '/blog/renting-a-flat-in-singapore.html', '/blog/singapore-trip-cost-from-india.html', '/singapore-move-planner.html', '/singapore-salary-calculator.html',
  '/singapore-trip-cost-calculator.html', '/trip-finder.html', '/visa-checker.html', '/about.html', '/work-with-us.html', '/ask-us.html'];

// Runs in the page: returns problems with readable descriptions
function findProblems() {
  const rgb = (c) => { const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const page = rgb(getComputedStyle(document.body).backgroundColor);
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null; const c = rgb(cs.backgroundColor); if (c && c[3] > .6) return c; } return page; };
  const out = [];
  for (const el of document.querySelectorAll('main *, header *, footer *')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
    // Deliberately light objects (tickets, polaroids, white buttons) and coloured status chips carry their own colours
    if (el.closest('.bp, .polaroid, svg, noscript, .vtag, .badge')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const fg = rgb(cs.color), bg = bgOf(el); if (!fg || !bg) continue;
    const a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ratio < 3) out.push(`${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/)[0]} "${el.textContent.trim().slice(0, 30)}" ${ratio.toFixed(2)}:1`);
  }
  return out;
}

test('dark mode', async (t) => {
  const srv = await serve();
  const b = await browser();
  try {
    const open = async (scheme) => {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
      await page.route((u) => !u.href.startsWith(srv.base), (r) => r.abort());
      return { ctx, page };
    };
    await t.test('follows the device setting (the homepage always opens dark, see home.test.cjs)', async () => {
      for (const scheme of ['dark', 'light']) {
        const { ctx, page } = await open(scheme);
        await page.goto(srv.base + '/move.html');
        assert.equal(await page.getAttribute('html', 'data-theme'), scheme);
        await ctx.close();
      }
    });
    await t.test('the toggle is remembered across pages and beats the device setting', async () => {
      const { ctx, page } = await open('light');
      await page.goto(srv.base + '/move.html');
      await page.click('#themeBtn');
      assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
      assert.equal(await page.getAttribute('#themeBtn', 'aria-pressed'), 'true');
      await page.goto(srv.base + '/tools.html');
      assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
      await page.click('#themeBtn');
      await page.goto(srv.base + '/');
      assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
      assert.deepEqual(page.errors, []);
      await ctx.close();
    });
    await t.test('no unreadable text in dark mode', async () => {
      const { ctx, page } = await open('dark');
      const problems = [];
      for (const u of KEY_PAGES) {
        await page.goto(srv.base + u);
        await page.addStyleTag({ content: '*{content-visibility:visible!important}.m-rv,.reveal,.m-fade{opacity:1!important}' });
        for (const p of await page.evaluate(findProblems)) problems.push(`${u}: ${p}`);
      }
      assert.deepEqual(problems, []);
      await ctx.close();
    });
  } finally { await b.close(); srv.server.close(); }
});
