// Cloudflare Worker entry for the Razorpay API (see api/README.md to deploy).
// Secrets: `npx wrangler secret put RAZORPAY_KEY_ID` and `... RAZORPAY_KEY_SECRET`.
// ALLOWED_ORIGINS (wrangler.toml [vars]) limits which sites may call the API.
import shop from '../data/shop.json';
import { route } from './razorpay.mjs';
import { runClock } from './clock.mjs';

function cors(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = origin && allowed.includes(origin);
  return ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : { Vary: 'Origin' };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(origin, env) };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const { status, body } = await route(url.pathname, request.method, () => request.json(), env, shop);
    return new Response(JSON.stringify(body), { status, headers });
  },
  // Hourly Cron Trigger (wrangler.toml): starts the site's GitHub jobs on time (see clock.mjs)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runClock(new Date(event.scheduledTime), env));
  },
};
