# Love and Layovers

Source of **[www.loveandlayover.in](https://www.loveandlayover.in)**, the travel and Singapore-life site by Sanket & Nikita: destination guides, blog posts, Singapore news, tools (trip finder, visa checker, salary calculator) and our YouTube videos.

It's a static site hosted on GitHub Pages. Most pages are generated from data files by small Node.js scripts, and GitHub Actions keep it up to date automatically.

**Looking for something?** The [map of our site](docs/SITE-MAP.md) lists every page, guide, tool and automatic job. It updates itself.

## Repository layout

```
site/        Everything that is published (only this folder goes live)
  blog/          blog posts and news stories
  destinations/  destination guides
  videos/        a page per YouTube video
  singapore-events/  monthly events archive
  images/ assets/ public/ fonts/ css/ js/
  *.html, sitemap.xml, feed.xml, search-index.json, videos-data.json, CNAME …
data/        Content the pages are built from
  posts/         blog posts and news stories (one JSON file each)
  guides/        destination guides (one JSON file each)
  singapore-months/  events for each month
  blog.json, destinations.json, partners.json, klook.json, trip-finder.json
scripts/     Build, check and fetch scripts (Node.js; the main build needs no packages)
src/         Readable CSS and JavaScript (minified into site/css and site/js)
.github/workflows/  Automations (see below)
```

## Common tasks

| Task | Command |
|---|---|
| Rebuild every generated page | `node scripts/build-all.cjs` |
| Check links, images and anchors | `node scripts/check-site.cjs` |
| Preview locally | `cd site && python3 -m http.server 8765`, then open http://localhost:8765 (local visits aren't counted in Google Analytics or Datadog) |
| Minify CSS and JS after editing `src/` | `node scripts/minify.cjs` (needs `npm i esbuild`) |

To add or edit a blog post, change its file in `data/posts/` (not the HTML in `site/blog/`), then run `build-all`.

## Automations

| Workflow | When | What it does |
|---|---|---|
| Deploy site | every change to `main` except documentation (`docs/`, `server/`, README files), and after the workflows that commit to it | one run per commit: refreshes `site/css` and `site/js`, regenerates all pages and commits what changed, runs the quick tests and publishes `site/` to GitHub Pages; a follow-up run stops early if the latest commit is already live |
| Update YouTube Videos | Fridays 7:30 PM SGT | fetches new videos and builds their pages |
| Deploy payment API | manual, or on changes to `api/` or `data/shop.json` | deploys the Razorpay Worker (needs Actions secrets, see `api/README.md`) |
| Monthly Singapore events page | daily | switches the "this month" page on the 1st |
| Site health check | Mondays and Thursdays | runs every test and opens an issue if links, images, pages or tests break |
| Fetch Destination Images | manual | downloads freely licensed photos from Wikimedia Commons |

## License

© 2026 Love and Layovers. All rights reserved. See [LICENSE](LICENSE) for details and third-party exceptions.
