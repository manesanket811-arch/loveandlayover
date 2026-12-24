// Shared test helpers: a tiny static server for site/ and a Playwright browser that
// never touches the internet (external requests are blocked, so tests are fast and stable).
const http = require('http');
const fs = require('fs');
const path = require('path');

const SITE = path.join(__dirname, '..', 'site');

// Slow browser tests. QUICK=1 skips them: deploy-pages.yml sets it, so publishing stays fast.
// The health check (site-health.yml, Mondays and Thursdays) runs everything.
const test = require('node:test');
const QUICK = !!process.env.QUICK;
const slowTest = QUICK ? test.skip : test;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(SITE, p);
      if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function browser() {
  const { chromium } = require('playwright');
  return chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
}

// A page that only loads files from our local server, with JS errors collected.
async function openPage(b, base, width = 1280) {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
  return page;
}

module.exports = { serve, browser, openPage, SITE, QUICK, slowTest };
