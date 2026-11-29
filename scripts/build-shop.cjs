// Builds the paid 1:1 call pages from data/shop.json (feature/shop branch, not live):
//   site/ask-us.html         what the call covers + the pay button
//   site/ask-us-thanks.html  shown after a verified payment, with the booking link
// Both pages are noindex and linked from nowhere, so they stay out of Google, the sitemap
// and site search. Payment: Razorpay Standard Checkout through our API (api/, see
// api/README.md) when "checkout": "standard", otherwise a dashboard Payment Button.
// No secret key ever goes in the page or the repo.
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, FONTS } = require('./site-chrome.cjs');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const S = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'shop.json'), 'utf8'));
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
if (S.razorpayButtonId && !/^pl_[A-Za-z0-9]+$/.test(S.razorpayButtonId)) throw new Error('shop.json: razorpayButtonId should look like pl_XXXXXXXX');
if (S.bookingUrl && !/^https:\/\//.test(S.bookingUrl)) throw new Error('shop.json: bookingUrl must start with https://');

const IMG = '/assets/self/slides/couple-8.webp';   // the two of us at Jewel Changi's Rain Vortex (portrait, 760×1350)
const banner = S.testMode ? '<div class="shop-test" role="note"><b>Test mode</b> This page is private and payments are in Razorpay test mode: no real money is charged.</div>' : '';

const CSS = `<style>
  .post-hero.shop-hero { min-height: 280px; background: linear-gradient(135deg, #0a1628 0%, #13233d 60%, #1d3557 100%); }
  .shop-hero::before, .shop-hero::after { display: none; }
  .shop-intro { display: grid; grid-template-columns: 230px 1fr; gap: 28px; align-items: center; margin: 4px 0 8px; }
  .shop-intro figure { margin: 0; }
  .shop-intro img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; object-position: center 72%; border-radius: 20px; box-shadow: 0 14px 34px rgba(10,22,40,.22); }
  .shop-intro figcaption { margin-top: 8px; font-size: .85rem; color: #5b6472; text-align: center; }
  .shop-intro .lead { margin: 0; }
  @media (max-width: 640px) { .shop-intro { grid-template-columns: 1fr; gap: 16px; } .shop-intro img { aspect-ratio: 4 / 3.4; } }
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
  .shop-btn { width: 100%; justify-content: center; font-size: 1.02rem; padding: 14px 20px; }
  .shop-btn:disabled { opacity: .7; cursor: wait; }
  .shop-msg { margin: 10px 0 0; font-size: .92rem; color: #2f5d3a; min-height: 1em; }
  .shop-msg.bad { color: #b42318; }
  .shop-payid { font-family: ui-monospace, monospace; background: #f6f1ea; padding: 2px 8px; border-radius: 6px; }
  .post-body ol.shop-steps { counter-reset: s; list-style: none; padding: 0; }
  .post-body ol.shop-steps li { margin-top: 0; counter-increment: s; position: relative; padding-left: 44px; margin: 0 0 14px; }
  .post-body ol.shop-steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 30px; height: 30px; border-radius: 50%; background: #0a1628; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: .9rem; }
</style>`;

function page({ file, title, description, crumb, h1, h1Html, dek, body, scripts = '' }) {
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
<section class="post-hero shop-hero">
  <div class="wrap">
    <nav class="post-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › ${esc(crumb)}</nav>
    <h1>${h1Html || esc(h1)}</h1>
    <p class="dek">${dek}</p>
  </div>
</section>

<div class="wrap" style="max-width:820px;padding-top:28px;padding-bottom:56px">
  <article class="post-body">
${banner}
${body}
  </article>
</div>
</main>

${footer()}
${SCRIPT}
${scripts}
</body>
</html>
`;
}

// Standard Checkout (checkout: "standard"): the page asks our API (api/razorpay.mjs, deployed as a
// Cloudflare Worker; apiBase = its URL, or "" for the local dev server) to create an order, opens
// the Razorpay modal, then sends the result back to be verified before showing the thank-you page.
// No keys in the page: the API returns the public key_id with each order.
const standardJs = `<script src="https://checkout.razorpay.com/v1/checkout.js" defer></script>
<script>
(function () {
  var API = ${JSON.stringify(String(S.apiBase || '').replace(/\/$/, ''))};
  var btn = document.getElementById('payBtn'), msg = document.getElementById('payMsg');
  function say(text, bad) { msg.textContent = text; msg.className = 'shop-msg' + (bad ? ' bad' : ''); }
  function busy(on) { btn.disabled = on; btn.textContent = on ? 'Please wait…' : btn.dataset.label; }
  function post(path, data) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.'); return j; }); });
  }
  btn.addEventListener('click', function () {
    if (!window.Razorpay) { say('The payment window could not load. Check your connection and try again.', true); return; }
    say(''); busy(true);
    post('/api/create-order', { product: 'call' }).then(function (o) {
      var rzp = new Razorpay({
        key: o.key_id, order_id: o.order_id, amount: o.amount, currency: o.currency,
        name: 'Love and Layovers', description: o.label, theme: { color: '#0a1628' },
        handler: function (resp) {
          say('Confirming your payment…');
          post('/api/verify-payment', resp).then(function (v) {
            location.href = '/ask-us-thanks.html?payment_id=' + encodeURIComponent(v.payment_id);
          }).catch(function (e) { busy(false); say(e.message + ' If money was deducted, email us with your payment ID: ' + resp.razorpay_payment_id, true); });
        },
        modal: { ondismiss: function () { busy(false); say('Payment cancelled. You can try again whenever you are ready.'); } }
      });
      rzp.on('payment.failed', function (r) { busy(false); say('Payment failed: ' + ((r.error && r.error.description) || 'please try again.'), true); });
      rzp.open();
    }).catch(function (e) { busy(false); say(e.message, true); });
  });
})();
</script>`;

const pay = S.checkout === 'standard'
  ? `<button type="button" class="btn btn-primary shop-btn" id="payBtn" data-label="Pay ${inr(S.priceInr)} &amp; book your call">Pay ${inr(S.priceInr)} &amp; book your call</button>
  <p id="payMsg" class="shop-msg" role="status" aria-live="polite"></p>`
  : S.razorpayButtonId
  ? `<form><script src="https://checkout.razorpay.com/v1/payment-button.js" data-payment_button_id="${esc(S.razorpayButtonId)}" async></script></form>`
  : '<p class="shop-missing">Payment not connected yet: set "checkout": "standard" (with the API) or add a Razorpay Payment Button id (pl_…) in <code>data/shop.json</code>.</p>';

const askBody = `<div class="shop-intro">
<figure><img src="${IMG}" alt="Sanket and Nikita at the Rain Vortex in Jewel Changi Airport, Singapore" width="760" height="1350" fetchpriority="high"><figcaption>Sanket &amp; Nikita, at Jewel Changi</figcaption></figure>
<p class="lead">Thinking of moving to Singapore from India, or planning a trip and stuck on the details? Book a ${S.minutes}-minute video call with us and ask anything. We'll share what we've learnt from living here: honest answers, no sales pitch.</p>
</div>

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
  <p class="shop-small" id="payIdLine" hidden>Your payment ID: <span class="shop-payid" id="payId"></span></p>
  <p class="shop-small">When booking, please enter your <strong>Razorpay payment ID</strong> (shown above and in your receipt email, it starts with <code>pay_</code>) so we can match your payment to your slot.</p>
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
  scripts: S.checkout === 'standard' ? standardJs : '',
}));
fs.writeFileSync(path.join(ROOT, 'ask-us-thanks.html'), page({
  title: 'Payment Received: Book Your Call | Love and Layovers',
  description: 'Thank you for booking a call with Love and Layovers.',
  crumb: 'Book your call', h1: 'Payment received: book your call', dek: 'Choose a time that works for you.',
  body: thanksBody,
  scripts: `<script>(function () { var id = new URLSearchParams(location.search).get('payment_id'); if (id && /^pay_[A-Za-z0-9]+$/.test(id)) { document.getElementById('payId').textContent = id; document.getElementById('payIdLine').hidden = false; } })();</script>`,
}));
console.log(`ask-us.html + ask-us-thanks.html (${S.testMode ? 'test mode' : 'live'}, ${S.checkout === 'standard' ? `standard checkout via ${S.apiBase || 'same-origin API'}` : `button ${S.razorpayButtonId ? 'connected' : 'not connected'}`}, booking ${S.bookingUrl ? 'set' : 'not set'})`);
