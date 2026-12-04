// Razorpay checkout for the Home Course parts.
//
// Flow: the site asks for an order (the server works out the price itself), opens Razorpay
// Checkout, then sends the payment back to /verify. Access is granted only after the payment
// signature checks out AND Razorpay confirms the payment for that exact order and amount.
// The webhook grants access too, so a parent who closes the tab mid-payment still gets in.
import { PARTS, foundingApplies, priceFor } from '../../src/home/data.js';
import { requireUser } from './auth.js';
import { clientIp, fail, json, readJson } from './http.js';
import { audit, rateLimit } from './ratelimit.js';
import { assertCsrf, hmacHex, randomId, safeEqual } from './security.js';
import { ownedParts } from './course.js';

const now = () => Math.floor(Date.now() / 1000);
// RAZORPAY_API points at a local stand-in for tests. It is ignored with live keys, so it can never redirect real payments.
const api = (env) => (env.RAZORPAY_API && String(env.RAZORPAY_KEY_ID).startsWith('rzp_test_') ? env.RAZORPAY_API : 'https://api.razorpay.com').replace(/\/$/, '');
const configured = (env) => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
const ID = { order: /^order_[A-Za-z0-9]{6,40}$/, payment: /^pay_[A-Za-z0-9]{6,40}$/, sig: /^[a-f0-9]{64}$/ };

async function razorpay(env, path, init = {}) {
  const response = await fetch(`${api(env)}${path}`, {
    ...init,
    headers: { Authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('Razorpay error', response.status, data?.error?.code || '');
    fail(502, 'payment_provider_error', 'The payment service did not respond. Please try again.');
  }
  return data;
}

const purchaseView = (o) => ({
  id: o.id,
  parts: JSON.parse(o.parts),
  personalised: Boolean(o.personalised),
  offer: o.offer,
  amount: o.amount_paise / 100,
  at: new Date((o.paid_at || o.created_at) * 1000).toISOString(),
  child: o.child ? JSON.parse(o.child) : null,
});

/** Marks an order paid once. Returns true if this call did it. */
async function markPaid(env, orderRow, paymentId) {
  const result = await env.DB.prepare(
    "UPDATE orders SET status = 'paid', razorpay_payment_id = ?1, paid_at = ?2, updated_at = ?2 WHERE id = ?3 AND status IN ('created', 'failed')",
  ).bind(paymentId, now(), orderRow.id).run();
  return result.meta.changes > 0;
}

export const paymentRoutes = {
  'GET /api/payments/config': async (_request, env) => json({ enabled: configured(env), keyId: env.RAZORPAY_KEY_ID || null }),

  'GET /api/payments/purchases': async (request, env) => {
    const user = await requireUser(request, env);
    const { results } = await env.DB.prepare("SELECT * FROM orders WHERE user_id = ?1 AND status = 'paid' ORDER BY paid_at").bind(user.id).all();
    return json({ purchases: results.map(purchaseView) });
  },

  'POST /api/payments/order': async (request, env) => {
    assertCsrf(request, env);
    const user = await requireUser(request, env);
    if (!configured(env)) fail(503, 'payments_not_configured', 'Payments are not switched on yet. Please message us on WhatsApp.');
    await rateLimit(env, `order:${user.id}`, 12, 600, 'Too many checkout attempts. Please wait a few minutes.');
    const body = await readJson(request);

    const parts = [...new Set((Array.isArray(body.parts) ? body.parts : []).map(Number))].filter((n) => Number.isInteger(n) && n >= 1 && n <= PARTS.length).sort();
    if (!parts.length || parts.length !== (Array.isArray(body.parts) ? new Set(body.parts).size : 0)) fail(400, 'invalid_parts', 'Choose at least one course part.');
    const personalised = body.personalised === true;
    const offer = typeof body.offer === 'string' && foundingApplies(parts, personalised, body.offer) ? body.offer : null;
    const owned = await ownedParts(env, user.id);
    if (parts.some((p) => owned.has(p))) fail(409, 'already_owned', 'You already have one of those parts.');

    // The price always comes from the server's own copy of the price list, never from the browser.
    const rupees = priceFor(parts, personalised, offer);
    const amountPaise = Math.round(rupees * 100);
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) fail(400, 'invalid_price', 'That selection cannot be bought.');

    const id = randomId();
    const label = parts.length === PARTS.length ? 'All 30 lessons' : `Part ${parts.join(' + Part ')}`;
    const order = await razorpay(env, '/v1/orders', {
      method: 'POST',
      body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: id, notes: { academy_order: id, user: user.id, parts: parts.join(','), personalised: String(personalised) } }),
    });
    if (!ID.order.test(order.id || '') || order.amount !== amountPaise) fail(502, 'payment_provider_error', 'The payment service returned an unexpected order.');
    const t = now();
    await env.DB.prepare(
      `INSERT INTO orders (id, user_id, parts, personalised, offer, amount_paise, currency, status, razorpay_order_id, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'INR', 'created', ?7, ?8, ?8)`,
    ).bind(id, user.id, JSON.stringify(parts), personalised ? 1 : 0, offer, amountPaise, order.id, t).run();
    await audit(env, 'order_created', { userId: user.id, ip: clientIp(request), detail: `${id} ${order.id} ${amountPaise}` });

    return json({
      keyId: env.RAZORPAY_KEY_ID,
      orderId: order.id,
      academyOrderId: id,
      amount: amountPaise,
      currency: 'INR',
      name: 'The Thinking Academy',
      description: `Animated Chess Lessons · ${label}${personalised ? ' · Personalised' : ''}`,
      prefill: { name: user.name, email: user.email },
    }, 201);
  },

  'POST /api/payments/verify': async (request, env) => {
    assertCsrf(request, env);
    const user = await requireUser(request, env);
    if (!configured(env)) fail(503, 'payments_not_configured', 'Payments are not switched on yet.');
    const b = await readJson(request);
    const orderId = String(b.razorpay_order_id || '');
    const paymentId = String(b.razorpay_payment_id || '');
    const signature = String(b.razorpay_signature || '');
    if (!ID.order.test(orderId) || !ID.payment.test(paymentId) || !ID.sig.test(signature)) fail(400, 'invalid_payment', 'The payment details are incomplete.');

    const row = await env.DB.prepare('SELECT * FROM orders WHERE razorpay_order_id = ?1 AND user_id = ?2').bind(orderId, user.id).first();
    if (!row) fail(404, 'order_not_found', 'We could not find that order.');
    if (row.status === 'paid') return json({ purchase: purchaseView(row) });
    if (row.status === 'refunded') fail(409, 'order_refunded', 'This order was refunded.');

    const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);
    if (!safeEqual(expected, signature)) {
      await audit(env, 'payment_bad_signature', { userId: user.id, ip: clientIp(request), detail: orderId });
      fail(400, 'invalid_signature', 'We could not confirm this payment. If money left your account, message us and we will sort it out.');
    }
    // Belt and braces: ask Razorpay directly that this payment belongs to this order and amount.
    const payment = await razorpay(env, `/v1/payments/${paymentId}`);
    if (payment.order_id !== orderId || payment.amount !== row.amount_paise || payment.currency !== 'INR' || !['captured', 'authorized'].includes(payment.status)) {
      await audit(env, 'payment_mismatch', { userId: user.id, detail: `${orderId} ${payment.status}` });
      fail(400, 'payment_mismatch', 'This payment does not match your order. Please message us.');
    }
    if (await markPaid(env, row, paymentId)) await audit(env, 'payment_verified', { userId: user.id, detail: `${row.id} ${paymentId}` });
    const fresh = await env.DB.prepare('SELECT * FROM orders WHERE id = ?1').bind(row.id).first();
    return json({ purchase: purchaseView(fresh) });
  },

  'POST /api/payments/personalisation': async (request, env) => {
    assertCsrf(request, env);
    const user = await requireUser(request, env);
    const b = await readJson(request);
    const name = String(b.name || '').trim().replace(/[<>]/g, '').slice(0, 20);
    const fav = String(b.fav || '').trim().slice(0, 8);
    const colour = /^#[0-9A-Fa-f]{6}$/.test(String(b.colour || '')) ? b.colour : null;
    const result = await env.DB.prepare(
      "UPDATE orders SET child = ?1, updated_at = ?2 WHERE id = ?3 AND user_id = ?4 AND status = 'paid' AND personalised = 1",
    ).bind(JSON.stringify({ name, fav, colour }), now(), String(b.id || ''), user.id).run();
    if (!result.meta.changes) fail(404, 'order_not_found', 'We could not find that personalised order.');
    return json({ ok: true });
  },
};

/** POST /api/payments/webhook, called by Razorpay's servers. */
export async function razorpayWebhook(request, env) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) fail(503, 'payments_not_configured', 'Webhook is not configured.');
  const raw = await request.text();
  if (raw.length > 256 * 1024) fail(413, 'too_large', 'Too large.');
  const signature = request.headers.get('X-Razorpay-Signature') || '';
  const expected = await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw);
  if (!ID.sig.test(signature) || !safeEqual(expected, signature)) {
    await audit(env, 'webhook_bad_signature', { ip: clientIp(request) });
    fail(400, 'invalid_signature', 'Invalid signature.');
  }
  let event;
  try { event = JSON.parse(raw); } catch { fail(400, 'invalid_json', 'Invalid body.'); }
  const eventId = request.headers.get('X-Razorpay-Event-Id') || '';
  if (!eventId || eventId.length > 100 || typeof event.event !== 'string') fail(400, 'invalid_event', 'Missing event id.');

  const fresh = await env.DB.prepare('INSERT OR IGNORE INTO webhook_events (event_id, event_type, received_at) VALUES (?1, ?2, ?3)')
    .bind(eventId, event.event, now()).run();
  if (!fresh.meta.changes) return json({ received: true, duplicate: true });

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const payment = event.payload?.payment?.entity;
    if (payment && ID.order.test(payment.order_id || '') && ID.payment.test(payment.id || '')) {
      const row = await env.DB.prepare('SELECT * FROM orders WHERE razorpay_order_id = ?1').bind(payment.order_id).first();
      if (row && payment.amount === row.amount_paise && payment.currency === 'INR' && row.status !== 'refunded') {
        if (await markPaid(env, row, payment.id)) await audit(env, 'payment_webhook', { userId: row.user_id, detail: `${row.id} ${payment.id}` });
      } else if (row) {
        await audit(env, 'webhook_mismatch', { userId: row.user_id, detail: `${row.id} ${payment.amount}` });
      }
    }
  } else if (event.event === 'refund.processed') {
    const refund = event.payload?.refund?.entity;
    if (refund && ID.payment.test(refund.payment_id || '')) {
      const row = await env.DB.prepare('SELECT * FROM orders WHERE razorpay_payment_id = ?1').bind(refund.payment_id).first();
      // Only a full refund removes access; partial refunds keep the course open.
      if (row && Number(refund.amount) >= row.amount_paise) {
        await env.DB.prepare("UPDATE orders SET status = 'refunded', updated_at = ?1 WHERE id = ?2").bind(now(), row.id).run();
        await audit(env, 'refund', { userId: row.user_id, detail: row.id });
      }
    }
  }
  return json({ received: true });
}
