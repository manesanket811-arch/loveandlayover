# Working rules for this repository

## Every site change gets a GitHub issue
Any change to the site (pages, content, design, scripts, workflows, partner links) must be tracked in a GitHub issue, for records:
- Before creating an issue, search the existing ones, open and closed (`gh api "repos/manesanket811-arch/loveandlayover/issues?state=all&per_page=100"`), for the same page, tool or topic.
  - Same work, a follow-up or a fix to it: don't create a new issue. Reopen the earlier one, add the new items to its checklist under a dated heading, and close it again when they're live. Keep what's already written there.
  - Related but a separate piece of work big enough to track alone: create a new issue with a line "Related: #N" above the footer.
  - Nothing related: create a new issue.
- Start the work by opening or updating that issue (or right after, for a quick fix), with a checklist of what changes.
- Give every issue labels when it's created, and check them when it's reopened: one for the kind of work (`content`, `tool`, `seo`, `redesign`, `automation`, `bug`, `speed`, `social`, `brands`, `video`, `documentation`) and one or two for the topic when one fits (`visa`, `jobs`, `living`, `travel`, `hindi`, `seasonal`). Add `owner-task` or `needs-input` when the owners have to do something. Use existing labels; don't make a new one unless nothing fits.
- Tick each item as it lands and note the commit.
- Close it when everything is done and live; leave it open only while something is still pending.
- Several small unrelated changes on one day share one "Record: ..." issue.
Use `gh api` (REST) for issues; GraphQL and `gh issue` don't work here.

## New or rewritten pages go on the indexing list
Issue #122 ("Pending Google indexing links") is the owner's one list of pages to submit in Google Search Console. It always stays open.
- After a new page, or a big rewrite of an old one, is live, add its full link under "Pending" as an unticked box, most important first, in groups of 10. Skip small corrections.
- Read the issue's current body before every edit, because the owner ticks boxes there. Never untick or drop a link they haven't ticked. Move ticked links to "Done" with the date.
- If a page in "Done" is rewritten again, add it back to "Pending".
- Links only: the repository is public, so never put Search Console numbers or index status there.
