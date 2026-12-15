# Working rules for this repository

## Every site change gets a GitHub issue
Any change to the site (pages, content, design, scripts, workflows, partner links) must be tracked in a GitHub issue, for records:
- Create the issue when the work starts (or right after, for a quick fix), with a checklist of what changes.
- Tick each item as it lands and note the commit.
- Close it when everything is done and live; leave it open only while something is still pending.
- A day with several small changes can share one "Record: ..." issue.
Use `gh api` (REST) for issues; GraphQL and `gh issue` don't work here.
