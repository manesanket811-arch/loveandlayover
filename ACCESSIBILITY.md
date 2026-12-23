# Accessibility

We want everyone to be able to use [www.loveandlayover.in](https://www.loveandlayover.in),
whatever device or assistive technology they use. We're a team of two and not accessibility
experts, so some things will be missing. Please tell us when they are.

## What we do

- **Images:** every image has a text description, or is marked as decorative.
- **Keyboard:** menus, filters and tools are meant to work without a mouse, and nearly every page has a "Skip to content" link.
- **Motion:** animations are reduced if your device asks for less motion.
- **Dark mode:** pages follow your device's setting, and you can switch it in the header.
- **Language:** pages tell screen readers whether they're in English or Hindi.
- **Words:** we write short sentences in plain language.

Google's Lighthouse tool checks key pages every week, and we're alerted if one scores below 90
out of 100 for accessibility. Automatic checks can't find everything. We aim for
[WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA, but nobody has formally audited the site, so
we don't claim that it meets it.

## What we know isn't good enough yet

- **Videos:** many of our videos don't have captions that we've checked, and many are in Marathi. Our written guides cover some of the same topics.
- **Things from other companies:** YouTube players, sign-up forms and partner websites are outside our control.
- **Wide tables:** some need sideways scrolling on a phone.

## Tell us about a problem

- Email theloveandlayover@gmail.com with "Accessibility" in the subject, or
- [open an issue](https://github.com/manesanket811-arch/loveandlayover/issues/new). Issues are public, so please leave out personal details.

Tell us the page, what went wrong, and the device, browser and assistive technology you use. We'll
reply as soon as we can, which can take a few days. If you need information from a page you can't
use, ask and we'll send it to you another way.

## If you change the site

- Give each image a useful `alt` text, or `alt=""` if it's only decoration.
- Use real buttons, links and headings, in the right order.
- Check it with a keyboard, on a phone, in dark mode and at 200% zoom.
- Don't use colour alone to say something.
- Respect `prefers-reduced-motion`.
