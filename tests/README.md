# Tests

Run automatically before every deploy (`.github/workflows/deploy-pages.yml`). A failing test stops the deploy.

| File | What it checks |
|---|---|
| `content.test.cjs` | Daily briefings, blog posts and guides in `data/`: required fields, title and description length, allowed topics, no em dashes, links and images that exist |
| `calculators.test.cjs` | Trip cost, salary & EP, COMPASS, SGD to INR and the guide trip budget calculators, with answers worked out by hand from the published rules |
| `smoke.test.cjs` | 21 key pages at phone and desktop width: no JavaScript errors, no sideways scrolling, plus the menu, headline, video and tools filters and search |

Run them locally after `node scripts/build-all.cjs`:

```
npm install --no-save --no-package-lock playwright@1.63.0
npx playwright install chromium
node --test tests/*.test.cjs
```

When a rule changes on purpose (for example a new MOM salary minimum), update the expected value in the test in the same change.
