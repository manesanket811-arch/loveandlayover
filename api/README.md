# Payments API (Razorpay Standard Checkout)

The site is static (GitHub Pages), so the two steps that need the Razorpay **key secret**
run here, as a tiny serverless API:

| Endpoint | What it does |
|---|---|
| `POST /api/create-order` | Body `{ "product": "call" }`. Creates a Razorpay order for the price in `data/shop.json` (the browser never sends the amount). Returns `{ order_id, amount, currency, key_id, label }`. |
| `POST /api/verify-payment` | Body: the `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature` from the checkout. Checks `HMAC-SHA256(order_id + "|" + payment_id, key_secret)`. `200 { verified: true }` only on a match; `400` on a mismatch or missing fields. |

Errors: `400` bad input, `401` Razorpay rejected our keys, `405` wrong method, `500` Razorpay/config problems.

Files: `razorpay.mjs` (shared logic, fetch + Web Crypto, no SDK), `worker.mjs` (Cloudflare Worker),
`dev-server.mjs` (local testing), `wrangler.toml` (Worker config, no secrets).

## Keys

Never commit keys: the repo is public. They live only in:
- **Local testing:** `.env` in the repo root (gitignored):
  ```
  RAZORPAY_KEY_ID=rzp_test_...
  RAZORPAY_KEY_SECRET=...
  ```
- **Production:** Cloudflare Worker secrets (see below).

The page never contains a key: `create-order` returns the public `key_id` with each order.

## Test locally

```
node api/dev-server.mjs
```
Open http://localhost:8787/ask-us.html, click **Pay**, and pay with a Razorpay test method
(test UPI ID `success@razorpay`, or a test card from Razorpay's docs). After a verified payment
you land on `/ask-us-thanks.html?payment_id=pay_...`. Test payments show in the Razorpay
dashboard (Test Mode → Transactions → Payments).

## Deploy (Cloudflare Workers, free tier)

1. Create a Cloudflare account, then from the repo root:
   ```
   npx wrangler login
   npx wrangler secret put RAZORPAY_KEY_ID --config api/wrangler.toml
   npx wrangler secret put RAZORPAY_KEY_SECRET --config api/wrangler.toml
   npx wrangler deploy --config api/wrangler.toml
   ```
2. Put the Worker URL (e.g. `https://loveandlayover-pay.<account>.workers.dev`) in
   `data/shop.json` as `apiBase`, and rebuild (`node scripts/build-all.cjs`).
3. `ALLOWED_ORIGINS` in `wrangler.toml` lists the sites allowed to call the API.

## Going live

Switch to **live** keys (after Razorpay KYC) as Worker secrets, set `testMode: false` in
`data/shop.json`, and regenerate any key that has ever been shared in chat or email.
