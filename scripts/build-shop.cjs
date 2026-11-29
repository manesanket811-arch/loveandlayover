// Builds the paid 1:1 call pages from data/shop.json (feature/shop branch, not live):
//   site/ask-us.html         what the call covers + Razorpay Payment Button
//   site/ask-us-thanks.html  shown after payment (Razorpay redirects here), with the booking link
// Both pages are noindex and linked from nowhere, so they stay out of Google, the sitemap
// and site search. Payment uses a Razorpay Payment Button made in the Razorpay dashboard,
// so no server and no secret key are needed on the site.
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, FONTS } = require('./site-chrome.cjs');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const S = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'shop.json'), 'utf8'));
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
if (S.razorpayButtonId && !/^pl_[A-Za-z0-9]+$/.test(S.razorpayButtonId)) throw new Error('shop.json: razorpayButtonId should look like pl_XXXXXXXX');
if (S.bookingUrl && !/^https:\/\//.test(S.bookingUrl)) throw new Error('shop.json: bookingUrl must start with https://');

const IMG = '/assets/self/slides/couple-5.webp';
const banner = S.testMode ? '<div class="shop-test" role="note"><b>Test mode</b> This page is private and payments are in Razorpay test mode: no real money is charged.</div>' : '';

const CSS = `<style>
  .shop-test { background: #fff4d6; border: 1px solid #f0c75e; color: #6b4e00; border-radius: 12px; padding: 12px 16px; margin: 0 0 22px; font-size: .92rem; }
  .shop-test b { margin-right: 6px; }
  .shop-card { background: #fff; border: 1px solid var(--line, #e8e2d9); border-radius: 20px; padding: 24px; box-shadow: 0 12px 30px rgba(10,22,40,.08); margin: 26px 0; }
  .shop-price { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
  .shop-price b { font-family: var(--serif, serif); font-size: 2.2rem; line-height: 1; }
  .shop-price span { color: #5b6472; }
  .post-body ul.shop-facts { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 18px; padding: 0; list-style: none; }
  .post-body ul.shop-facts li { display: block; background: #f6f1ea; border-radius: 999px; padding: 6px 12px; font-size: .88rem; margin: 0; }
  .post-body ul.shop-facts li::before { content: none; }
  .shop-pay { min-height: 48px; }
  .shop-pay .shop-missing { color: #8a5a00; background: #fff8e6; border: 1px dashed #e0b44c; border-radius: 12px; padding: 12px 14px; font-size: .9rem; }
  .shop-small { font-size: .85rem; color: #5b6472; margin-top: 12px; }
  .post-body ol.shop-steps { counter-reset: s; list-style: none; padding: 0; }
  .post-body ol.shop-steps li { margin-top: 0; counter-increment: s; position: relative; padding-left: 44px; margin: 0 0 14px; }
  .post-body ol.shop-steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 30px; height: 30px; border-radius: 50%; background: #0a1628; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: .9rem; }
</style>`;

function page({ file, title, description, crumb, h1, h1Html, dek, body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
<link rel="stylesheet" href="/css/site.css?v=1">
<link rel="stylesheet" href="/css/article.css?v=2">
${CSS}
${HEAD_LINKS}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

${header('')}

<main id="main">
<section class="post-hero" style="background-image: url('${IMG}')">
  <div class="wrap">
    <nav class="post-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${esc(crumb)}</nav>
    <h1>${h1Html || esc(h1)}</h1>
    <p class="dek">${dek}</p>
  </div>
</section>

<div class="wrap" style="max-width:820px">
  <article class="post-body">
${banner}
${body}
  </article>
</div>
</main>

${footer()}
${SCRIPT}
</body>
</html>
`;
}

const pay = S.razorpayButtonId
  ? `<form><script src="https://checkout.razorpay.com/v1/payment-button.js" data-payment_button_id="${esc(S.razorpayButtonId)}" async></script></form>`
  : '<p class="shop-missing">Payment button not connected yet: add your Razorpay test Payment Button id (pl_…) to <code>data/shop.json</code>.</p>';

const askBody = `<p class="lead">Thinking of moving to Singapore from India, or planning a trip and stuck on the details? Book a ${S.minutes}-minute video call with us and ask anything. We'll share what we've learnt from living here: honest answers, no sales pitch.</p>

<div class="shop-card" id="book">
  <div class="shop-price"><b>${inr(S.priceInr)}</b><span>per call · ${S.minutes} minutes</span></div>
  ${S.priceNote ? `<p class="shop-small" style="margin-top:0">${esc(S.priceNote)}</p>` : ''}
  <ul class="shop-facts"><li>${S.minutes}-minute video call</li><li>${esc(S.platform)}</li><li>${esc(S.languages)}</li><li>Pay by UPI, card or net banking</li></ul>
  <div class="shop-pay">${pay}</div>
  <p class="shop-small">Secure payment by Razorpay. After paying, you'll pick a time that suits you.</p>
</div>

<h2>What you can ask us</h2>
<div class="place"><h3>Moving to Singapore from India</h3><p>Job hunting from India, how the Employment Pass and Dependant's Pass work, what the first month looks like, and what we'd do differently. Sanket found his job on LinkedIn, so we can talk through how that went.</p></div>
<div class="place"><h3>Renting and cost of living</h3><p>HDB or condo, which areas to look at, upfront costs, and what a month really costs us as a couple.</p></div>
<div class="place"><h3>Travel planning</h3><p>Singapore itineraries, weekend trips like Bintan and Malaysia, visas for Indian passport holders, and stretching a budget.</p></div>

<h2>How it works</h2>
<ol class="shop-steps">
<li><strong>Pay securely</strong> with UPI, card or net banking through Razorpay.</li>
<li><strong>Pick a time</strong> on the next page. You'll get a calendar invite with the ${esc(S.platform)} link.</li>
<li><strong>Send your questions</strong> in advance if you like, so we can come prepared.</li>
<li><strong>Talk to us</strong> for ${S.minutes} minutes and leave with clear next steps.</li>
</ol>

<h2>Good to know</h2>
<ul>
${S.policy.map(p => `<li>${esc(p)}</li>`).join('\n')}
<li>We share our own experience. It isn't legal, immigration, tax or financial advice, so confirm important decisions with official sources.</li>
<li>Questions before booking? Email <a href="mailto:${esc(S.email)}">${esc(S.email)}</a>.</li>
</ul>`;

const booking = S.bookingUrl
  ? `<p><a class="btn btn-primary" href="${esc(S.bookingUrl)}" target="_blank" rel="noopener">Pick your time slot →</a></p>`
  : '<p class="shop-missing">Booking link not added yet: add your scheduling link to <code>data/shop.json</code> (bookingUrl).</p>';

const thanksBody = `<p class="lead">Thank you, your payment went through. One last step: choose a time for your call.</p>
<div class="shop-card">
  ${booking}
  <p class="shop-small">When booking, please enter the <strong>Razorpay payment ID</strong> from your receipt email (it starts with <code>pay_</code>) so we can match your payment to your slot.</p>
</div>
<h2>What happens next</h2>
<ol class="shop-steps">
<li>You'll get a receipt from Razorpay by email.</li>
<li>After you pick a slot, a calendar invite arrives with the ${esc(S.platform)} link.</li>
<li>Reply to the invite with any questions you'd like us to prepare.</li>
</ol>
<p>Something not right? Email <a href="mailto:${esc(S.email)}">${esc(S.email)}</a> with your payment ID and we'll sort it out.</p>`;

fs.writeFileSync(path.join(ROOT, 'ask-us.html'), page({
  title: 'Ask Us Anything: 1:1 Video Call | Love and Layovers',
  description: 'Book a 1:1 video call with Sanket and Nikita about moving to Singapore from India or planning your trip.',
  crumb: 'Ask us', h1: 'Ask Us Anything: 1:1 Video Call',
  h1Html: 'Ask Us <em style="font-style:italic;color:#f0a559">Anything</em>: 1:1 Video Call',
  dek: 'Moving to Singapore or planning a trip? Get honest answers from an Indian couple living here.',
  body: askBody,
}));
fs.writeFileSync(path.join(ROOT, 'ask-us-thanks.html'), page({
  title: 'Payment Received: Book Your Call | Love and Layovers',
  description: 'Thank you for booking a call with Love and Layovers.',
  crumb: 'Book your call', h1: 'Payment received: book your call', dek: 'Choose a time that works for you.',
  body: thanksBody,
}));
console.log(`ask-us.html + ask-us-thanks.html (${S.testMode ? 'test mode' : 'live'}, button ${S.razorpayButtonId ? 'connected' : 'not connected'}, booking ${S.bookingUrl ? 'set' : 'not set'})`);
