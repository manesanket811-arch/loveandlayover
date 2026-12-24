# Tests

- **Before every deploy** (`.github/workflows/deploy-pages.yml`): the quick tests, with `QUICK=1`. A failing test stops the deploy.
- **Mondays and Thursdays** (`.github/workflows/site-health.yml`): every test, including the slow browser ones marked `slowTest` (key pages, the day planner, welcome back, the departure board and dark mode). A failure opens a `site-health` issue.

| File | What it checks |
|---|---|
| `content.test.cjs` | Daily briefings, blog posts and guides in `data/`: required fields, title and description length, allowed topics, no em dashes, links and images that exist |
| `calculators.test.cjs` | Trip cost, salary & EP, income tax, COMPASS, SGD to INR and the guide trip budget calculators, with answers worked out by hand from the published rules |
| `malaysia-trip.test.cjs` | The Malaysia trip checker's visa rule, apply-by dates and costs worked out by hand, and the page itself |
| `mrt.test.cjs` | The MRT map and guide: station counts, every station on its line, no overlapping names, guide and map in step |
| `work-pass-2027.test.cjs` | EP and S Pass minimums for every age against MOM's tables, the salary calculator's switch on 1 January 2027, and dated text in posts |
| `salary-by-job.test.cjs` | Salary by job: the official figures, job names and groups, search, the 2027 pass check worked out by hand, and the page itself |
| `area-finder.test.cjs` | The area finder: train times against published ones, rents against the area guide, the matching rules, and the page itself |
| `today.test.cjs` | What can I do today: the places, opening hours, budget, rain and meals in every plan, the Christmas closure, and the page with dry, wet and missing weather |
| `rents.test.cjs` | The monthly HDB rents job: medians, months, and every case that must stop it |
| `leave-planner.test.cjs` | The leave planner: public holiday dates, the best breaks worked out by hand, school holiday and blocked month choices, and the page itself |
| `smoke.test.cjs` | 25 key pages at phone and desktop width: no JavaScript errors, no sideways scrolling, plus the menu, headline, video and tools filters and search |
| `seo.test.cjs` | Every page has a title, description and language; canonical links on indexable pages; noindex only where intended; valid structured data; no duplicate titles; Hindi posts marked Hindi; sitemap lists only real, indexable pages |
| `partners.test.cjs` | evisas.com always uses `?ref=LOVEANDLAYOVER`, is marked sponsored and shows the code; Wise and WhatsApp Channel links match `data/partners.json`; every Klook link carries our affiliate id |
| `briefing.test.cjs` | The daily briefing's off-topic filter and item checks, on sample stories (no API call) |
| `safety.test.cjs` | No API keys, tokens or private keys in the public repo; no Search Console data; no scheduled job set on the hour |

Run them locally after `node scripts/build-all.cjs`:

```
npm install --no-save --no-package-lock playwright@1.63.0
npx playwright install chromium
node --test tests/*.test.cjs
```

When a rule changes on purpose (for example a new MOM salary minimum), update the expected value in the test in the same change.
