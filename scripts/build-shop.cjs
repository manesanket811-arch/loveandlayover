// Builds the paid 1:1 call pages from data/shop.json (feature/shop branch, not live):
//   site/ask-us.html         what the call covers + the pay button
//   site/ask-us-thanks.html  shown after a verified payment, with the booking link
// Both pages are noindex and linked from nowhere, so they stay out of Google, the sitemap
// and site search. Payment: Razorpay Standard Checkout through our API (api/, see
// api/README.md) when "checkout": "standard", otherwise a dashboard Payment Button.
// No secret key ever goes in the page or the repo.
const fs = require('fs');
const path = require('path');
const { header, footer, HEAD_LINKS, SCRIPT, FONTS, GA } = require('./site-chrome.cjs');
const { REPO, SITE_DIR: ROOT } = require('./paths.cjs');

const S = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'shop.json'), 'utf8'));
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
if (S.razorpayButtonId && !/^pl_[A-Za-z0-9]+$/.test(S.razorpayButtonId)) throw new Error('shop.json: razorpayButtonId should look like pl_XXXXXXXX');
if (S.bookingUrl && !/^https:\/\//.test(S.bookingUrl)) throw new Error('shop.json: bookingUrl must start with https://');
if (S.bookingEmbedUrl && !/^https:\/\/calendar\.google\.com\//.test(S.bookingEmbedUrl)) throw new Error('shop.json: bookingEmbedUrl must be a calendar.google.com appointment link');

const IMG = '/assets/self/slides/couple-8.webp';   // the two of us at Jewel Changi's Rain Vortex (portrait, 760×1350)
const banner = S.testMode ? '<div class="shop-test" role="note"><b>Test mode</b> This page is private and payments are in Razorpay test mode: no real money is charged.</div>' : '';

const CSS = `<style>
  .post-hero.shop-hero { min-height: 280px; background: linear-gradient(135deg, var(--deep, #0a1628) 0%, #13233d 60%, #1d3557 100%); }
  .shop-hero::before, .shop-hero::after { display: none; }
  .shop-intro { display: grid; grid-template-columns: 230px 1fr; gap: 28px; align-items: center; margin: 4px 0 8px; }
  .shop-intro figure { margin: 0; }
  .shop-intro img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; object-position: center 72%; border-radius: 20px; box-shadow: 0 14px 34px rgba(10,22,40,.22); }
  .shop-intro figcaption { margin-top: 8px; font-size: .85rem; color: var(--muted, #5b6472); text-align: center; }
  .shop-intro .lead { margin: 0; }
  @media (max-width: 640px) { .shop-intro { grid-template-columns: 1fr; gap: 16px; } .shop-intro img { aspect-ratio: 4 / 3.4; } }
  .shop-test { background: #fff4d6; border: 1px solid #f0c75e; color: #6b4e00; border-radius: 12px; padding: 12px 16px; margin: 0 0 22px; font-size: .92rem; }
  .shop-test b { margin-right: 6px; }
  .shop-card { background: var(--card, #fff); border: 1px solid var(--line, #e8e2d9); border-radius: 20px; padding: 24px; box-shadow: 0 12px 30px rgba(10,22,40,.08); margin: 26px 0; }
  .shop-price { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
  .shop-price b { font-family: var(--serif, serif); font-size: 2.2rem; line-height: 1; }
  .shop-price span { color: var(--muted, #5b6472); }
  .shop-price b.shop-cta-title { font-size: clamp(1.5rem, 4vw, 1.9rem); line-height: 1.15; }
  .shop-cal { border: 1px solid var(--line, #e8e2d9); border-radius: 20px; overflow: hidden; background: var(--card, #fff); box-shadow: 0 12px 30px rgba(10,22,40,.08); }
  .shop-cal iframe { display: block; width: 100%; height: 760px; border: 0; }
  @media (max-width: 640px) { .shop-cal iframe { height: 900px; } }
  #calendar { scroll-margin-top: 90px; }
  .shop-cal-wrap h2 { margin-top: 1.6em; }
  .shop-cta-sub { margin: 4px 0 0; color: var(--ink-soft, #4a5568); font-size: 1rem; line-height: 1.55; }
  .post-body ul.shop-facts { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 18px; padding: 0; list-style: none; }
  .post-body ul.shop-facts li { display: block; background: #f6f1ea; border-radius: 999px; padding: 6px 12px; font-size: .88rem; margin: 0; }
  .post-body ul.shop-facts li::before { content: none; }
  .shop-pay { min-height: 48px; }
  .shop-pay .shop-missing { color: #8a5a00; background: #fff8e6; border: 1px dashed #e0b44c; border-radius: 12px; padding: 12px 14px; font-size: .9rem; }
  .shop-small { font-size: .85rem; color: var(--muted, #5b6472); margin-top: 12px; }
  .shop-btn { width: 100%; justify-content: center; font-size: 1.02rem; padding: 14px 20px; }
  .shop-btn:disabled { opacity: .7; cursor: wait; }
  .shop-msg { margin: 10px 0 0; font-size: .92rem; color: #2f5d3a; min-height: 1em; }
  .shop-msg.bad { color: #b42318; }
  .shop-payid { font-family: ui-monospace, monospace; background: #f6f1ea; padding: 2px 8px; border-radius: 6px; }
  .post-body ol.shop-steps { counter-reset: s; list-style: none; padding: 0; }
  .post-body ol.shop-steps li { margin-top: 0; counter-increment: s; position: relative; padding-left: 44px; margin: 0 0 14px; }
  .post-body ol.shop-steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 30px; height: 30px; border-radius: 50%; background: var(--deep, #0a1628); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: .9rem; }
</style>`;

const og = (file, title, description) => {
  const t = esc(title), d = esc(description), u = 'https://www.loveandlayover.in/', img = `${u}images/og/default.jpg`;
  return `<meta property="og:type" content="website">\n<meta property="og:title" content="${t}">\n<meta property="og:description" content="${d}">\n<meta property="og:url" content="${u}${file}">\n<meta property="og:site_name" content="Love and Layovers">\n<meta property="og:image" content="${img}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${t}">\n<meta name="twitter:description" content="${d}">\n<meta name="twitter:image" content="${img}">`;
};
function page({ file, title, description, crumb, h1, h1Html, dek, body, scripts = '', showBanner = true, indexable = false, head = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${indexable ? `<meta name="robots" content="index, follow, max-image-preview:large">\n<link rel="canonical" href="https://www.loveandlayover.in/${file}">\n${og(file, title, description)}\n${GA}` : '<meta name="robots" content="noindex, nofollow">'}
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${FONTS}
<link rel="stylesheet" href="/css/core.css?v=9">
<link rel="stylesheet" href="/css/content.css?v=12">
${CSS}
${head}${HEAD_LINKS}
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
${showBanner ? banner : ''}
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

const FREE = S.checkout === 'free';
const bookBtn = S.bookingEmbedUrl
  ? `<a class="btn btn-primary shop-btn" id="bookBtn" href="${esc(S.bookingUrl || S.bookingEmbedUrl)}" target="_blank" rel="noopener" aria-controls="calendar" aria-expanded="false">Book your free call →</a>`
  : S.bookingUrl
  ? `<a class="btn btn-primary shop-btn" id="bookBtn" href="${esc(S.bookingUrl)}" target="_blank" rel="noopener">Book your free call →</a>`
  : '<p class="shop-missing">Booking link not added yet: add your scheduling link to <code>data/shop.json</code> (bookingUrl).</p>';
const trackJs = `<script>(function () {
  var b = document.getElementById('bookBtn'), cal = document.getElementById('calendar');
  if (!b) return;
  b.addEventListener('click', function (e) {
    if (window.gtag) gtag('event', 'book_call_click', { call_type: 'free', minutes: ${Number(S.minutes)} });
    if (!cal) return;                       // no embed: the link opens the booking page
    e.preventDefault();
    var f = cal.querySelector('iframe[data-src]');
    if (f && !f.src) {
      // Datadog critical operation "book_call": from the first click until the booking calendar has loaded.
      // Later clicks reuse the loaded calendar, so they aren't timed.
      var ko = 'book-' + Date.now(), done = false, wait = null;
      var op = function (k, why) {
        try {
          var D = window.DD_RUM; if (!D || !D.startFeatureOperation) return;
          var o = { operationKey: ko };
          if (k === 'start') D.startFeatureOperation('book_call', o);
          else if (k === 'succeed') D.succeedFeatureOperation('book_call', o);
          else { o.failureReason = why; D.failFeatureOperation('book_call', o); }
        } catch (err) {}
      };
      // Ends the operation once: loaded, failed, or still not loaded after 15 seconds
      var end = function (k, why) { if (done) return; done = true; clearTimeout(wait); op(k, why); };
      op('start');
      wait = setTimeout(function () { end('fail', 'timeout'); }, 15000);
      f.addEventListener('load', function () { end('succeed'); }, { once: true });
      f.addEventListener('error', function () { end('fail', 'error'); }, { once: true });
      f.src = f.getAttribute('data-src');
    }
    cal.hidden = false; b.setAttribute('aria-expanded', 'true');
    cal.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();</script>`;

const pay = FREE ? bookBtn : S.checkout === 'standard'
  ? `<button type="button" class="btn btn-primary shop-btn" id="payBtn" data-label="Pay ${inr(S.priceInr)} &amp; book your call">Pay ${inr(S.priceInr)} &amp; book your call</button>
  <p id="payMsg" class="shop-msg" role="status" aria-live="polite"></p>`
  : S.razorpayButtonId
  ? `<form><script src="https://checkout.razorpay.com/v1/payment-button.js" data-payment_button_id="${esc(S.razorpayButtonId)}" async></script></form>`
  : '<p class="shop-missing">Payment not connected yet: set "checkout": "standard" (with the API) or add a Razorpay Payment Button id (pl_…) in <code>data/shop.json</code>.</p>';

const LEGAL_LINKS = '<a href="/terms.html">Terms</a> · <a href="/privacy.html">Privacy</a> · ' + (S.checkout === 'free' ? '' : '<a href="/refund-policy.html">Cancellation &amp; refunds</a> · ') + '<a href="/contact.html">Contact</a>';

// "Questions we get asked" on the Ask Us page, from data/shop.json (faq: [[question, answer HTML]])
const FAQ = S.faq || [];
const stripTags = (h) => String(h).replace(/<[^>]+>/g, '');
const FAQ_HTML = FAQ.length ? `<h2 id="faq">Questions we get asked</h2>
<div class="post-faq">
${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('\n')}
</div>` : '';
const FAQ_LD = FAQ.length ? `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: stripTags(a) } })) }, null, 2)}\n</script>\n` : '';

const askBody = `<div class="shop-intro">
<figure><img src="${IMG}" alt="Sanket and Nikita at the Rain Vortex in Jewel Changi Airport, Singapore" width="760" height="1350" fetchpriority="high"><figcaption>Sanket &amp; Nikita, at Jewel Changi</figcaption></figure>
<p class="lead">Thinking of moving to Singapore from India, or planning a trip and stuck on the details? Book a ${FREE ? 'free ' : ''}${S.minutes}-minute video call with us and ask anything. We'll share what we've learnt from living here: honest answers, no sales pitch.</p>
</div>

<div class="shop-card" id="book">
  <div class="shop-price">${FREE ? `<b class="shop-cta-title">Schedule a call with us</b>` : `<b>${inr(S.priceInr)}</b><span>per call · ${S.minutes} minutes</span>`}</div>
  ${FREE ? `<p class="shop-cta-sub">Need information about moving to Singapore, or help planning your Singapore itinerary? Book a free ${S.minutes}-minute video call and we'll help.</p>` : ''}
  ${S.priceNote ? `<p class="shop-small" style="margin-top:0">${esc(S.priceNote)}</p>` : ''}
  <ul class="shop-facts"><li>${S.minutes}-minute video call</li><li>${esc(S.platform)}</li><li>${esc(S.languages)}</li>${FREE ? '' : '<li>Pay by UPI, card or net banking</li>'}</ul>
  <div class="shop-pay">${pay}</div>
  <p class="shop-small">${FREE ? `Tap the button to see open slots and pick a time. You'll get an invite with the ${esc(S.platform)} link.` : `Secure payment by Razorpay. After paying, you'll pick a time that suits you.`}</p>
</div>

${FREE && S.bookingEmbedUrl ? `<section id="calendar" class="shop-cal-wrap" hidden>
<h2>Pick a time</h2>
<div class="shop-cal"><iframe data-src="${esc(S.bookingEmbedUrl)}" title="Book a free call with Sanket and Nikita"></iframe></div>
<p class="shop-small">Choose a slot, add your details and confirm. You'll get a confirmation email and a calendar invite with the ${esc(S.platform)} link. Calendar not loading? <a href="${esc(S.bookingUrl || S.bookingEmbedUrl)}" target="_blank" rel="noopener">Open the booking page</a>.</p>
</section>

` : ''}<h2>What you can ask us</h2>
<div class="place"><h3>Moving to Singapore from India</h3><p>Job hunting from India, how the Employment Pass and Dependant's Pass work, what the first month looks like, and what we'd do differently. Sanket found his job on LinkedIn, so we can talk through how that went.</p></div>
<div class="place"><h3>Renting and cost of living</h3><p>HDB or condo, which areas to look at, upfront costs, and what a month really costs us as a couple.</p></div>
<div class="place"><h3>Travel planning</h3><p>Singapore itineraries, weekend trips like Bintan and Malaysia, visas for Indian passport holders, and stretching a budget.</p></div>

<h2>How it works</h2>
<ol class="shop-steps">
${FREE ? `<li><strong><a href="#book">Pick a time</a></strong> in the calendar on this page. You'll get a calendar invite with the ${esc(S.platform)} link.</li>` : `<li><strong>Pay securely</strong> with UPI, card or net banking through Razorpay.</li>
<li><strong>Pick a time</strong> on the next page. You'll get a calendar invite with the ${esc(S.platform)} link.</li>`}
<li><strong>Send your questions</strong> in advance if you like, so we can come prepared.</li>
<li><strong>Talk to us</strong> for ${S.minutes} minutes and leave with clear next steps.</li>
</ol>

<h2>Good to know</h2>
<ul>
${FREE ? `<li>Can't make it? Reschedule or cancel from your calendar invite, so someone else can take the slot.</li>` : S.policy.map(p => `<li>${esc(p)}</li>`).join('\n')}
<li>We share our own experience. It isn't legal, immigration, tax or financial advice, so confirm important decisions with official sources.</li>
<li>Questions before booking? Email <a href="mailto:${esc(S.email)}">${esc(S.email)}</a>.</li>
</ul>
${FAQ_HTML}
<p class="shop-small">${LEGAL_LINKS}</p>`;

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
<p>Something not right? Email <a href="mailto:${esc(S.email)}">${esc(S.email)}</a> with your payment ID and we'll sort it out.</p>
<p class="shop-small">${LEGAL_LINKS}</p>`;

fs.writeFileSync(path.join(ROOT, 'ask-us.html'), page({
  file: 'ask-us.html',
  title: FREE ? 'Book a Free Call: Moving to Singapore or Trip Help' : 'Ask Us Anything: 1:1 Video Call | Love and Layovers',
  description: `Book a ${FREE ? 'free ' : ''}${S.minutes}-minute video call with Sanket and Nikita about moving to Singapore from India or planning your Singapore trip.`,
  crumb: FREE ? 'Book a call' : 'Ask us', h1: FREE ? 'Book a Free Call With Us' : 'Ask Us Anything: 1:1 Video Call',
  h1Html: FREE ? 'Book a <em style="font-style:italic;color:#f0a559">Free Call</em> With Us' : 'Ask Us <em style="font-style:italic;color:#f0a559">Anything</em>: 1:1 Video Call',
  dek: FREE ? 'Moving to Singapore from India or planning a trip here? Get honest answers from an Indian couple living in Singapore.' : 'Moving to Singapore or planning a trip? Get honest answers from an Indian couple living here.',
  indexable: FREE,
  head: FREE ? FAQ_LD : '',
  body: askBody,
  scripts: FREE ? trackJs : S.checkout === 'standard' ? standardJs : '',
}));
fs.writeFileSync(path.join(ROOT, 'ask-us-thanks.html'), page({
  title: 'Payment Received: Book Your Call | Love and Layovers',
  description: 'Thank you for booking a call with Love and Layovers.',
  crumb: 'Book your call', h1: 'Payment received: book your call', dek: 'Choose a time that works for you.',
  body: thanksBody,
  scripts: `<script>(function () { var id = new URLSearchParams(location.search).get('payment_id'); if (id && /^pay_[A-Za-z0-9]+$/.test(id)) { document.getElementById('payId').textContent = id; document.getElementById('payIdLine').hidden = false; } })();</script>`,
}));

// ---- Policy pages Razorpay asks for at KYC (noindex while the shop is in test) ----
const L = S.legal || {};
const mail = `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`;
const upd = `<p class="shop-small">Last updated: ${esc(L.updated || '')}</p>`;
const LEGAL = [
  { file: 'terms.html', title: 'Terms and Conditions | Love and Layovers', crumb: 'Terms', h1: 'Terms and conditions', dek: `The terms for using this website and booking our ${FREE ? '' : 'paid '}calls.`, body: `${upd}
<p>This website, www.loveandlayover.in, is run by ${esc(L.operator)}, based in ${esc(L.based)} ("we", "us"). By using the site or booking a call, you agree to these terms.</p>
<h2>Our content</h2>
<p>Our guides, videos and calls share our own experience of living in and travelling from Singapore. They are general information, not legal, immigration, tax or financial advice. Rules and prices change, so always check official sources before making decisions. We're not responsible for losses that come from relying on our content.</p>
${FREE ? `<h2>Free 1:1 calls</h2>
<ul>
<li><strong>What it is:</strong> a free ${S.minutes}-minute video call on ${esc(S.platform)} with us, at a time you book through our calendar.</li>
<li><strong>Availability:</strong> slots depend on our schedule. We may change or stop offering free calls at any time.</li>
<li><strong>Cancelling:</strong> please reschedule or cancel from your calendar invite if you can't make it.</li>
<li><strong>Conduct:</strong> we may end a call that becomes abusive.</li>
</ul>
` : `<h2>Paid 1:1 calls</h2>
<ul>
<li><strong>What you buy:</strong> a ${S.minutes}-minute video call on ${esc(S.platform)} with us, for ${inr(S.priceInr)} (inclusive of any applicable taxes), at a time you book after paying.</li>
<li><strong>Payment:</strong> processed securely by Razorpay. We never see or store your full card or bank details.</li>
<li><strong>Delivery:</strong> the service is delivered online at the booked time. Nothing is shipped.</li>
<li><strong>Cancellations and refunds:</strong> see our <a href="/refund-policy.html">cancellation and refund policy</a>.</li>
<li><strong>Conduct:</strong> we may end a call that becomes abusive, and in that case no refund is due.</li>
</ul>
`}<h2>Links and affiliates</h2>
<p>Some links on the site are affiliate links (for example Klook or Wise). If you book through them, we may earn a small commission at no extra cost to you. Third-party sites have their own terms.</p>
<h2>Copyright</h2>
<p>Text, photos and videos on this site are ours unless credited otherwise. Please don't copy them without permission. Credited photos are used under their licences (see <a href="/credits.html">photo credits</a>).</p>
<h2>Changes and law</h2>
<p>We may update these terms; the date above shows the latest version. Governing law: ${esc(L.governingLaw)}.</p>
<h2>Contact</h2>
<p>Questions about these terms: ${mail}.</p>` },
  { file: 'privacy.html', title: 'Privacy Policy | Love and Layovers', crumb: 'Privacy', h1: 'Privacy policy', dek: 'What information we collect, why, and your choices.', body: `<p class="shop-small">Last updated: ${esc(L.privacyUpdated || L.updated || '')}</p>
<p>This policy explains how ${esc(L.operator)} ("we") handles information on www.loveandlayover.in.</p>
<h2>What we collect</h2>
<ul>
<li><strong>Analytics:</strong> we use Google Analytics to understand which pages are read. It uses cookies and collects information such as pages visited, device type and approximate location. It doesn't tell us who you are.</li>
<li><strong>Site health and use (Datadog):</strong> we use Datadog to see whether the site works, how fast it loads and which features people use. It sets a cookie to group one visit together, and collects the pages you open, what you click, how you reached us, errors, page speed, your device and browser, and your approximate location from your IP address. For about 1 in 5 visits it also records how the page looked and moved, so we can find and fix problems. Anything you type into a form is hidden in that recording. We don't use it to find out who you are.</li>
<li><strong>Saved in your browser only:</strong> your light or dark mode choice, your move planner ticks, and the last few pages you read here (so the homepage can show "Continue reading"). This stays on your device and is never sent to us. Clearing this site's data in your browser removes it.</li>
<li><strong>Chat box and search:</strong> your question is matched on your own device with the guides on this site. It is not sent to an AI service. We count the words people type through Google Analytics and Datadog, with email addresses and long numbers removed from chat questions, so we know which guides to write. Please don&rsquo;t type personal details.</li>
<li><strong>When you book a call:</strong> your name, email, phone number and the payment ID, which Razorpay collects at checkout and shares with us, plus anything you enter when booking a time slot (Google Calendar) or send us by email.</li>
<li><strong>When you email us:</strong> your email address and message.</li>
</ul>
<h2>What we don't collect</h2>
<p>We never see or store your full card number, UPI PIN or bank login. Payments are handled by Razorpay under its own privacy policy and security standards.</p>
<h2>How we use it</h2>
<ul>
<li>To schedule and hold your call, send receipts and reply to you.</li>
<li>To handle refunds or problems with a payment.</li>
<li>To improve the site using anonymous analytics.</li>
</ul>
<p>We don't sell your information or use it for unrelated marketing.</p>
<h2>Services we use</h2>
<p>Razorpay (payments), Google (Analytics, Calendar and Meet), Datadog (site health and use), YouTube (embedded videos, using the privacy-enhanced mode until you press play) and Cloudflare (runs the payment back end). Each processes data under its own policy.</p>
<h2>Keeping and deleting data</h2>
<p>We keep booking and payment records as long as needed for the call, accounting and legal reasons. To see or delete your information, email ${mail}.</p>
<h2>Changes</h2>
<p>We may update this policy; the date above shows the latest version.</p>` },
  { file: 'refund-policy.html', title: 'Cancellation and Refund Policy | Love and Layovers', crumb: 'Cancellation & refunds', h1: 'Cancellation and refund policy', dek: 'For our paid 1:1 video calls.', body: `${upd}
<p>This policy applies to paid ${S.minutes}-minute 1:1 video calls booked on www.loveandlayover.in.</p>
<h2>Rescheduling</h2>
<ul>
<li>You can reschedule free of charge up to <strong>24 hours</strong> before your call, using the link in your calendar invite or by emailing ${mail}.</li>
<li>Requests less than 24 hours before the call are at our discretion.</li>
</ul>
<h2>Refunds</h2>
<ul>
<li><strong>If we cancel:</strong> you choose a full refund or a new slot.</li>
<li><strong>Missed calls:</strong> calls missed without at least 24 hours' notice aren't refunded.</li>
<li><strong>Technical problems on our side</strong> that stop the call: we'll offer a new slot or a full refund.</li>
<li><strong>Charged but no booking possible,</strong> or a duplicate payment: full refund.</li>
</ul>
<h2>How refunds are paid</h2>
<p>Refunds go back to your original payment method through Razorpay. Once we start a refund, it usually reaches your account within 5–7 working days, depending on your bank.</p>
<h2>Delivery</h2>
<p>The call is delivered online on ${esc(S.platform)} at the time you book. There's no physical product or shipping.</p>
<h2>Contact</h2>
<p>For any cancellation or refund, email ${mail} with your Razorpay payment ID (it starts with <code>pay_</code>).</p>` },
  { file: 'contact.html', title: 'Contact Us | Love and Layovers', crumb: 'Contact', h1: 'Contact us', dek: 'Questions, bookings, refunds or collaborations.', body: `
<p>We're Sanket and Nikita, an Indian couple living in Singapore. The quickest way to reach us is email.</p>
<div class="shop-card">
<p><strong>Email:</strong> ${mail}</p>
<p><strong>Operated by:</strong> ${esc(L.operator)}, ${esc(L.based)}</p>
<p class="shop-small">We reply as soon as we can. For a booking or refund, please include your Razorpay payment ID.</p>
</div>
<h2>Other ways to find us</h2>
<ul>
<li>YouTube: <a href="https://www.youtube.com/@LoveAndLayover" target="_blank" rel="noopener">@LoveAndLayover</a></li>
<li>Instagram: <a href="https://www.instagram.com/loveandlayover" target="_blank" rel="noopener">@loveandlayover</a></li>
<li>Brand collaborations: <a href="/work-with-us.html">work with us</a></li>
</ul>` },
];
for (const p of LEGAL) {
  fs.writeFileSync(path.join(ROOT, p.file), page({ ...p, description: p.dek, body: p.body + `\n<p class="shop-small">${LEGAL_LINKS}</p>`, showBanner: false }));
}

console.log(`ask-us.html + ask-us-thanks.html + 4 policy pages (${S.testMode ? 'test mode' : 'live'}, ${FREE ? 'free call' : S.checkout === 'standard' ? `standard checkout via ${S.apiBase || 'same-origin API'}` : `button ${S.razorpayButtonId ? 'connected' : 'not connected'}`}, booking ${S.bookingUrl ? 'set' : 'not set'})`);
