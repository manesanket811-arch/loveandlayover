// Razorpay Standard Checkout: the server-side half (create order, verify signature).
// Platform-neutral: uses fetch + Web Crypto, so the same code runs in the Cloudflare
// Worker (api/worker.mjs) and the local dev server (api/dev-server.mjs).
// The key secret only ever lives in the environment (Worker secret / local .env).
//
// Prices come from data/shop.json on the server, never from the browser, so a buyer
// can't change what they pay.

const API = 'https://api.razorpay.com/v1';
const MIN_PAISE = 100;

const json = (status, body) => ({ status, body });

function products(shop) {
  // id -> { amount (paise), currency, label }
  return { call: { amount: Math.round(Number(shop.priceInr) * 100), currency: 'INR', label: `${shop.minutes}-minute video call` } };
}

export async function createOrder(input, env, shop) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return json(500, { error: 'Payment is not configured on the server.' });
  const product = products(shop)[input && input.product];
  if (!product) return json(400, { error: 'Unknown product.' });
  if (!Number.isInteger(product.amount) || product.amount < MIN_PAISE) return json(400, { error: `Amount must be at least ${MIN_PAISE} paise.` });

  let res;
  try {
    res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`) },
      body: JSON.stringify({ amount: product.amount, currency: product.currency, receipt: `call_${Date.now()}`, notes: { product: input.product } }),
    });
  } catch {
    return json(500, { error: 'Could not reach Razorpay. Please try again.' });
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) return json(401, { error: 'Payment provider authentication failed.' });
  if (!res.ok || !data.id) return json(500, { error: (data.error && data.error.description) || 'Could not create the order.' });

  // key_id is public by design; sending it here keeps it out of the page source.
  return json(200, { order_id: data.id, amount: data.amount, currency: data.currency, key_id: env.RAZORPAY_KEY_ID, label: product.label });
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPayment(input, env) {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = input || {};
  if (!orderId || !paymentId || !signature) return json(400, { verified: false, error: 'Missing payment details.' });
  if (!env.RAZORPAY_KEY_SECRET) return json(500, { verified: false, error: 'Payment is not configured on the server.' });
  const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);
  if (!safeEqual(expected, String(signature))) return json(400, { verified: false, error: 'Payment could not be verified.' });
  return json(200, { verified: true, payment_id: paymentId, order_id: orderId });
}

// Shared request router: returns { status, body } for a POST to one of the two routes.
export async function route(pathname, method, readBody, env, shop) {
  if (method !== 'POST') return json(405, { error: 'Method not allowed.' });
  let body;
  try { body = await readBody(); } catch { return json(400, { error: 'Invalid JSON body.' }); }
  if (pathname === '/api/create-order') return createOrder(body, env, shop);
  if (pathname === '/api/verify-payment') return verifyPayment(body, env);
  return json(404, { error: 'Not found.' });
}
