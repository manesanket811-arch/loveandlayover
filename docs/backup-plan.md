# Backup plan for the website

Checked on 22 December 2026. This repo is public, so never write the server's address, passwords or keys here.

## How the site is set up

| Part | Where it lives |
|---|---|
| Pages and all content | This GitHub repo, published by GitHub Pages |
| Domain `loveandlayover.in` | Hostinger. Paid until **30 May 2027** |
| DNS (which server the domain points to) | Hostinger. `www` is a CNAME to `manesanket811-arch.github.io` |
| Small API and the scheduler | Cloudflare Worker (`api/`) |
| Spare copy | The owner's Amazon Linux server, set up with `server/test-site.sh` |

## What the spare copy can and can't do today

It's a private copy: only the owner's IP can open it, over plain `http`, and it's hidden from Google. It updates only when someone runs `update`.

It **can't take over the public site yet**. The live site tells browsers to use HTTPS only, so pointing the domain at a plain `http` server would show returning visitors an error. It first needs an HTTPS certificate, ports 80 and 443 open, and the search-engine block removed.

## What to do when something breaks

### GitHub is down for a few hours
Wait. Check https://www.githubstatus.com. A DNS change can take an hour or more to reach everyone, so switching usually takes longer than the outage.

### GitHub Pages is down for more than a day, or the account is locked
1. Get a copy of the site running somewhere with HTTPS: the server once it's ready for the public, or a free static host such as Cloudflare Pages.
2. Open it and check the homepage, a guide and a tool.
3. In Hostinger > DNS, write down the current `www` record, then point `www` to the new place.
4. When GitHub is back, put the old `www` record back: CNAME, `manesanket811-arch.github.io`.

### The domain stops working
The server can't fix this, because visitors reach it through the same domain.
1. Log in to Hostinger and check that the domain is paid and the DNS records are still there.
2. If the `www` record is missing, add it again: CNAME, `manesanket811-arch.github.io`.
3. Tell followers on Instagram, YouTube and WhatsApp while it's being fixed.

### A bad change breaks the site
Undo the change in GitHub. Every earlier version is kept. No backup server is needed.

### The GitHub repo is lost
The server holds only the finished pages, not the articles' source files, scripts or history. A full copy is needed for that (see below).

## Keeping the backup useful

- **Turn on auto-renew** for the domain in Hostinger, and check the payment card before May 2027.
- **Turn on two-step login** for GitHub, Hostinger, Cloudflare, AWS and the email account they use.
- **Once a month, on the server:** `sudo bash test-site.sh update`
- **Once a month, on your own computer,** save a full copy with all history:
  `git clone --mirror https://github.com/manesanket811-arch/loveandlayover.git`
  (later, inside that folder: `git remote update`)
- GitHub never shows saved secrets again. Keep the API keys in a password manager, or be ready to create new ones.
- If the server runs Amazon Linux 2, move to Amazon Linux 2023 before using it for the public. Support for Amazon Linux 2 ended on 30 June 2026.
