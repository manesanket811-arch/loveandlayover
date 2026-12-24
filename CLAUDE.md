# Working rules for this repository

## Every site change gets a GitHub issue
Any change to the site (pages, content, design, scripts, workflows, partner links) must be tracked in a GitHub issue, for records:
- Create the issue when the work starts (or right after, for a quick fix), with a checklist of what changes.
- Tick each item as it lands and note the commit.
- Close it when everything is done and live; leave it open only while something is still pending.
- A day with several small changes can share one "Record: ..." issue.
Use `gh api` (REST) for issues; GraphQL and `gh issue` don't work here.

## New or rewritten pages go on the indexing list
Issue #122 ("Pending Google indexing links") is the owner's one list of pages to submit in Google Search Console. It always stays open.
- After a new page, or a big rewrite of an old one, is live, add its full link under "Pending" as an unticked box, most important first, in groups of 10. Skip small corrections.
- Read the issue's current body before every edit, because the owner ticks boxes there. Never untick or drop a link they haven't ticked. Move ticked links to "Done" with the date.
- If a page in "Done" is rewritten again, add it back to "Pending".
- Links only: the repository is public, so never put Search Console numbers or index status there.
