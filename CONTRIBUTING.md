# Contributing

Thanks for wanting to help. This repository holds the source of
[www.loveandlayover.in](https://www.loveandlayover.in), a website run by the two of us,
Sanket and Nikita. It's public so that GitHub can host it, but it isn't an open-source project:
see the [licence](LICENSE).

The most useful thing you can do is tell us when something is wrong or missing.

## Tell us about a mistake

Prices, visa rules and opening hours change often. If you spot something out of date,
[open an issue](https://github.com/manesanket811-arch/loveandlayover/issues/new) with:

- the link to the page
- what it says now, and what it should say
- a link to an official source, if you have one

For a broken page, tell us your device and browser too. A screenshot helps.

## Suggest a guide or a tool

Open an issue and tell us what you were looking for and couldn't find. The question you'd type
into Google is perfect.

## Code and pull requests

Please open an issue before you write any code. We usually make changes ourselves, so we may
not accept a pull request that we haven't talked about first.

If we've agreed on a change:

- Keep it small, with one topic for each pull request.
- Edit the source, not the generated pages. The [README](README.md) shows what lives where.
- Run `node scripts/build-all.cjs`, then `node scripts/check-site.cjs`, then `node --test tests/*.test.cjs`. The browser tests need Playwright.
- Only send text, photos and code that you made yourself or have permission to share. By sending
  them, you agree that we can use and change them on the site.

## Please don't use issues for

- **Security problems:** report them privately, as the [security policy](SECURITY.md) explains.
- **Personal details:** issues are public, so never post passport, visa or work pass information.
- **Questions about your own move or trip:** use our [Ask us page](https://www.loveandlayover.in/ask-us.html).
- **Brand partnerships:** see [Work with us](https://www.loveandlayover.in/work-with-us.html), or email theloveandlayover@gmail.com.

Everyone taking part is expected to follow our [code of conduct](CODE_OF_CONDUCT.md).
