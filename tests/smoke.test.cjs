// Smoke tests in a real browser: key pages at phone and desktop width load with no JavaScript
// errors and no sideways scrolling, and the main interactive parts work.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { serve, browser, openPage, SITE, QUICK, slowTest } = require('./helpers.cjs');

const videoPage = '/videos/' + fs.readdirSync(path.join(SITE, 'videos')).find((f) => /^[\w-]{11}\.html$/.test(f));
const PAGES = ['/', '/move.html', '/live.html', '/travel.html', '/videos.html', videoPage, '/tools.html', '/blog.html',
  '/blog/send-money-from-singapore-to-india.html', '/blog/singapore-income-tax-for-indians.html', '/blog/singapore-mrt-map-and-guide.html', '/blog/bintan-trip-from-singapore.html', '/destinations/',
  '/destinations/japan.html', '/singapore-news.html', '/about.html', '/work-with-us.html', '/links.html',
  '/singapore-trip-cost-calculator.html', '/singapore-salary-calculator.html', '/singapore-salary-by-job.html', '/singapore-move-planner.html', '/compass-score-calculator.html',
  '/sgd-to-inr-transfer-calculator.html', '/malaysia-trip-checker.html', '/singapore-leave-planner.html', '/singapore-area-finder.html', '/singapore-today.html', '/404.html'];

let srv, b, base;
if (!QUICK) {
  test.before(async () => { srv = await serve(); base = srv.base; b = await browser(); });
  test.after(async () => { await b.close(); srv.server.close(); });
}

// Issue: the salary-by-job page threw "Cannot set properties of null" when the rolling numbers
// replaced the element that the page's own script updates.
slowTest('salary by job: searching and changing the age keep working with no errors', async () => {
  const page = await openPage(b, base, 1280);
  await page.goto(base + '/singapore-salary-by-job.html?job=data-scientist&a=30', { waitUntil: 'load' });
  await page.fill('#q', 'engineer'); await page.waitForTimeout(200);
  await page.fill('#q', 'data scientist'); await page.waitForTimeout(800);
  await page.fill('#age', '45'); await page.waitForTimeout(800);
  await page.fill('#age', '30'); await page.waitForTimeout(800);
  assert.equal(await page.locator('#mid').count(), 1, 'the typical pay figure is still on the page');
  assert.deepEqual(page.errors, [], 'no JavaScript errors');
});

for (const width of [390, 1280]) {
  slowTest(`key pages at ${width}px`, async (t) => {
    const page = await openPage(b, base, width);
    for (const p of PAGES) {
      await t.test(p, async () => {
        page.errors.length = 0;
        const res = await page.goto(base + p, { waitUntil: 'load' });
        assert.equal(res.status(), 200, 'page loads');
        await page.waitForTimeout(150);
        assert.deepEqual(page.errors, [], 'no JavaScript errors');
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        assert.ok(sw <= width, `no sideways scrolling (page is ${sw}px wide)`);
        assert.ok(await page.locator('h1').count() >= 1, 'has a main heading');
        assert.ok((await page.title()).length > 5, 'has a title');
      });
    }
  });
}

slowTest('interactive parts', async (t) => {
  await t.test('homepage headline shows one line, not hidden helper text', async () => {
    const page = await openPage(b, base);
    await page.goto(base + '/');
    const h1 = (await page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
    assert.match(h1, /without the guesswork/i);
    assert.ok(h1.length < 90, `headline is short (${h1.length} characters): "${h1}"`);
  });
  await t.test('phone menu opens and stays on screen', async () => {
    const page = await openPage(b, base, 390);
    await page.goto(base + '/');
    await page.click('#menuBtn');
    await page.waitForTimeout(400);
    assert.ok(await page.locator('#siteNav').evaluate((n) => n.classList.contains('open')), 'menu is open');
    const box = await page.locator('#siteNav').boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 391, 'menu fits the screen');
  });
  await t.test('phones: the jump button clears the Subscribe bar, and speaks Hindi on Hindi guides', async () => {
    const page = await openPage(b, base, 390);
    const jump = async (url) => {
      await page.goto(base + url);
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const c = document.querySelector('.toc'); scrollTo(0, c.getBoundingClientRect().bottom + scrollY + 40); });
      await page.locator('.ll-jump.show').waitFor();
      await page.waitForTimeout(500);
      return page.locator('.ll-jump').boundingBox();
    };
    const box = await jump('/destinations/malaysia.html'), bar = await page.locator('.action-bar').boundingBox();
    assert.ok(box.y + box.height <= bar.y, `button ends at ${Math.round(box.y + box.height)}, bar starts at ${Math.round(bar.y)}`);
    const top = await page.locator('button.to-top').boundingBox();
    assert.ok(top.y + top.height <= box.y, 'the back-to-top button sits above it');
    await jump('/blog/singapore-tax-hindi.html');
    await page.locator('.ll-jump').click();
    assert.equal(await page.locator('.ll-jsheet h3').textContent(), 'विषय सूची');
  });
  await t.test('light pages on phones: no YouTube player before a tap, small photos, small rupee font', async () => {
    const page = await openPage(b, base, 390);
    const urls = []; page.on('request', (r) => urls.push(r.url()));
    await page.goto(base + '/blog/singapore-job-hindi.html');
    await page.locator('.pv-play').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    assert.ok(!urls.some((u) => /youtube(-nocookie)?\.com/.test(u)), 'YouTube waits for a tap');
    const id = await page.locator('.pv-play').first().getAttribute('data-video');
    await page.locator('.pv-play').first().click();
    assert.ok((await page.locator('.pv-frame iframe').first().getAttribute('src')).includes(id), 'the video plays on the page');
    urls.length = 0;
    await page.goto(base + '/singapore-salary-calculator.html');
    await page.waitForTimeout(800);
    const heroes = urls.filter((u) => u.includes('-hero.webp'));
    assert.ok(heroes.length && heroes.every((u) => u.includes('/m/')), `phone photos only: ${heroes}`);
    const fonts = urls.filter((u) => u.endsWith('.woff2'));
    assert.ok(fonts.some((u) => u.includes('currency')) && !fonts.some((u) => u.includes('latin-ext')), 'the rupee sign uses its own small file');
  });
  await t.test('videos filter narrows the list', async () => {
    const page = await openPage(b, base);
    await page.goto(base + '/videos.html');
    const visible = () => page.locator('[data-vlib] [data-topic]:visible').count();
    const before = await visible();
    await page.locator('[data-vfind] button').filter({ hasText: /shorts/i }).first().click();
    await page.waitForTimeout(300);
    const after = await visible();
    assert.ok(before > 0 && after > 0 && after < before, `filter changes the list (${before} → ${after})`);
  });
  await t.test('videos: show more, search and the start list work', async () => {
    const page = await openPage(b, base);
    await page.goto(base + '/videos.html');
    const visible = () => page.locator('[data-vlib] [data-topic]:visible').count();
    const before = await visible();
    await page.locator('[data-vmore]').first().click();
    assert.ok(await visible() > before, 'Show more adds videos');
    await page.fill('[data-vq]', 'bintan');
    await page.waitForTimeout(400);
    assert.ok(await visible() >= 1 && await visible() < before, 'search narrows the list');
    const item = page.locator('.vs-list a[data-play]').nth(1);
    const id = await item.getAttribute('data-play');
    await item.click();
    assert.ok(page.url().endsWith('/videos.html'), 'stays on the page');
    assert.equal(await page.locator('.vs .lite').getAttribute('data-yt'), id);
    assert.ok((await page.locator('.vs .lite iframe').getAttribute('src')).includes(id), 'the chosen video plays');
    assert.equal(await page.locator('[data-now-link]').getAttribute('href'), `/videos/${id}.html`);
  });
  await t.test('tools filter narrows the list', async () => {
    const page = await openPage(b, base);
    await page.goto(base + '/tools.html');
    const visible = () => page.locator('a.tool:visible').count();
    const before = await visible();
    await page.locator('[data-tfilter] button').nth(1).click();
    await page.waitForTimeout(300);
    const after = await visible();
    assert.ok(before > 0 && after > 0 && after < before, `filter changes the list (${before} → ${after})`);
  });
  await t.test('search opens', async () => {
    const page = await openPage(b, base);
    await page.goto(base + '/');
    await page.click('#searchBtn');
    await page.waitForTimeout(400);
    assert.ok(await page.locator('input[type="search"]:visible').count() >= 1, 'a search box is visible');
  });
});
