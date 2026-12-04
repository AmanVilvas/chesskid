// End-to-end tests against `wrangler dev --local` (http://127.0.0.1:8787) with the mock Razorpay.
// Run: npm run dev (in one terminal), then npm test.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { KEY_SECRET, pay, startMock } from './mock-razorpay.mjs';

const BASE = process.env.API || 'http://127.0.0.1:8787';
const ORIGIN = 'http://localhost:5173';
const WEBHOOK_SECRET = 'local-webhook-secret';
let mock;

before(async () => { mock = await startMock(8790); });
after(() => mock.close());

/** A browser-like client: keeps cookies and sends the CSRF token. */
function client(origin = ORIGIN) {
  const jar = new Map();
  // Each client looks like a different visitor, so the per-network limits do not trip.
  const ip = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  let csrf = null;
  const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  const store = (res) => {
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const i = pair.indexOf('=');
      const name = pair.slice(0, i); const value = pair.slice(i + 1);
      if (/Max-Age=0/.test(line)) jar.delete(name); else jar.set(name, value);
    }
  };
  const call = async (method, path, body, { headers = {}, raw } = {}) => {
    const h = { Origin: origin, Cookie: cookieHeader(), 'CF-Connecting-IP': ip, ...headers };
    if (body !== undefined && !raw) h['Content-Type'] = 'application/json';
    if (method !== 'GET' && csrf && !('X-CSRF-Token' in headers)) h['X-CSRF-Token'] = csrf;
    const res = await fetch(BASE + path, { method, headers: h, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
    store(res);
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data, res };
  };
  return {
    jar, call,
    async ready() { const r = await call('GET', '/api/auth/csrf'); csrf = r.data.csrfToken; return r; },
    get: (p) => call('GET', p),
    post: (p, b, o) => call('POST', p, b ?? {}, o),
  };
}

const email = () => `parent-${randomUUID().slice(0, 8)}@example.com`;
const sig = (orderId, paymentId) => createHmac('sha256', KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
const webhook = (event, id = `evt_${randomUUID().slice(0, 12)}`, secret = WEBHOOK_SECRET) => {
  const raw = JSON.stringify(event);
  return fetch(`${BASE}/api/payments/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': createHmac('sha256', secret).update(raw).digest('hex'), 'X-Razorpay-Event-Id': id }, body: raw });
};

test('health and security headers', async () => {
  const r = await fetch(`${BASE}/api/health`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('CORS only for the site', async () => {
  const ok = await fetch(`${BASE}/api/auth/me`, { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST' } });
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  const evil = await fetch(`${BASE}/api/auth/me`, { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' } });
  assert.equal(evil.status, 403);
  const get = await fetch(`${BASE}/api/health`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(get.headers.get('access-control-allow-origin'), null);
});

test('sign-up: CSRF, origin, validation and secure cookie', async () => {
  const c = client();
  assert.equal((await c.post('/api/auth/register', { name: 'A', email: email(), password: 'long-enough-pass' })).status, 403, 'no CSRF token');
  const r0 = await c.ready();
  assert.match(r0.res.headers.get('set-cookie'), /__Host-tta_csrf=.*HttpOnly/);
  assert.equal((await c.post('/api/auth/register', { name: 'A', email: email(), password: 'x' }, { headers: { 'X-CSRF-Token': 'wrong' } })).status, 403, 'wrong CSRF token');
  const evil = client('https://evil.example'); await evil.ready();
  assert.equal((await evil.post('/api/auth/register', { name: 'A', email: email(), password: 'long-enough-pass' })).status, 403, 'foreign origin');
  assert.equal((await c.post('/api/auth/register', { name: 'A', email: email(), password: 'short' })).status, 400, 'short password');
  assert.equal((await c.post('/api/auth/register', { name: '<script>', email: email(), password: 'long-enough-pass' })).status, 400, 'markup in name');
  assert.equal((await c.post('/api/auth/register', { name: 'A', email: "x' OR 1=1 --", password: 'long-enough-pass' })).status, 400, 'injection in email');
  const mail = email();
  const r = await c.post('/api/auth/register', { name: 'Asha', email: mail, password: 'correct horse battery' });
  assert.equal(r.status, 201);
  const set = r.res.headers.get('set-cookie');
  assert.match(set, /__Host-tta_session=[A-Za-z0-9_-]{40,}/);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(set.includes(flag), flag);
  assert.equal((await c.get('/api/auth/me')).data.user.email, mail);
  assert.equal((await c.post('/api/auth/register', { name: 'Asha', email: mail, password: 'correct horse battery' })).status, 409);
});

test('sessions: forged and missing tokens, logout', async () => {
  const c = client(); await c.ready();
  const mail = email();
  await c.post('/api/auth/register', { name: 'B', email: mail, password: 'correct horse battery' });
  const anon = client();
  assert.equal((await anon.get('/api/auth/me')).status, 401);
  anon.jar.set('__Host-tta_session', 'A'.repeat(43));
  assert.equal((await anon.get('/api/auth/me')).status, 401, 'forged token');
  anon.jar.set('__Host-tta_session', "' OR '1'='1");
  assert.equal((await anon.get('/api/auth/me')).status, 401, 'injection token');
  const stolen = c.jar.get('__Host-tta_session');
  assert.equal((await c.post('/api/auth/logout')).status, 204);
  const replay = client(); replay.jar.set('__Host-tta_session', stolen);
  assert.equal((await replay.get('/api/auth/me')).status, 401, 'token dead after logout');
});

test('login: wrong password, then right one, then lockout', async () => {
  const c = client(); await c.ready();
  const mail = email();
  await c.post('/api/auth/register', { name: 'C', email: mail, password: 'correct horse battery' });
  const d = client(); await d.ready();
  const bad = await d.post('/api/auth/login', { email: mail, password: 'nope-nope-nope' });
  assert.equal(bad.status, 401);
  const unknown = await d.post('/api/auth/login', { email: email(), password: 'nope-nope-nope' });
  assert.equal(unknown.data.error.message, bad.data.error.message, 'same message for unknown email');
  assert.equal((await d.post('/api/auth/login', { email: mail.toUpperCase(), password: 'correct horse battery' })).status, 200);
  let last;
  for (let i = 0; i < 11; i += 1) last = await d.post('/api/auth/login', { email: mail, password: `guess-${i}-guess` });
  assert.equal(last.status, 429, 'per-account lockout');
});

test('requests must be small JSON', async () => {
  const c = client(); await c.ready();
  assert.equal((await c.post('/api/auth/login', undefined, { raw: 'email=a', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).status, 415);
  assert.equal((await c.post('/api/auth/login', { email: 'a@b.co', password: 'x'.repeat(20000) })).status, 413);
  assert.equal((await c.post('/api/auth/login', undefined, { raw: '{bad', headers: { 'Content-Type': 'application/json' } })).status, 400);
});

test('lessons: preview open, others locked until paid', async () => {
  const c = client(); await c.ready();
  await c.post('/api/auth/register', { name: 'D', email: email(), password: 'correct horse battery' });
  const { lessons } = (await c.get('/api/courses/beginner-chess/lessons')).data;
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]));
  assert.equal(byId['u1-l1'].locked, false);
  assert.equal(byId['u3-l1'].locked, true);
  assert.equal((await c.post('/api/lessons/u3-l1/complete', { completed: true })).status, 403);
  assert.equal((await c.post('/api/lessons/u1-l1/complete', { completed: true })).status, 200);
  assert.equal((await c.post('/api/lessons/u99-zz/complete', { completed: true })).status, 404);
  assert.equal((await c.get('/api/courses/beginner-chess/lessons')).data.lessons.find((l) => l.id === 'u1-l1').completed, true);
});

test('checkout: server sets the price, forged and mismatched payments are refused', async () => {
  const c = client(); await c.ready();
  await c.post('/api/auth/register', { name: 'E', email: email(), password: 'correct horse battery' });
  assert.equal((await c.post('/api/payments/order', { parts: [9] })).status, 400);
  assert.equal((await c.post('/api/payments/order', { parts: [] })).status, 400);
  const o = await c.post('/api/payments/order', { parts: [1], amount: 1, price: 1 });
  assert.equal(o.status, 201);
  assert.equal(o.data.amount, 99900, 'Part 1 is ₹999 whatever the browser sends');
  const orderId = o.data.orderId;

  const forged = pay(orderId);
  assert.equal((await c.post('/api/payments/verify', { razorpay_order_id: orderId, razorpay_payment_id: forged, razorpay_signature: 'a'.repeat(64) })).status, 400, 'bad signature');
  const cheap = pay(orderId, { amount: 100 });
  assert.equal((await c.post('/api/payments/verify', { razorpay_order_id: orderId, razorpay_payment_id: cheap, razorpay_signature: sig(orderId, cheap) })).status, 400, 'paid less than the order');
  assert.equal((await c.get('/api/courses/beginner-chess/access')).data.enrolled, false);

  const other = client(); await other.ready();
  await other.post('/api/auth/register', { name: 'F', email: email(), password: 'correct horse battery' });
  const good = pay(orderId);
  assert.equal((await other.post('/api/payments/verify', { razorpay_order_id: orderId, razorpay_payment_id: good, razorpay_signature: sig(orderId, good) })).status, 404, "someone else's order");

  const ok = await c.post('/api/payments/verify', { razorpay_order_id: orderId, razorpay_payment_id: good, razorpay_signature: sig(orderId, good) });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.data.purchase.parts, [1]);
  assert.equal(ok.data.purchase.amount, 999);
  assert.equal((await c.get('/api/courses/beginner-chess/access')).data.enrolled, true);
  assert.equal((await c.get('/api/courses/beginner-chess/lessons')).data.lessons.find((l) => l.id === 'u3-l1').locked, false);
  assert.equal((await c.post('/api/payments/order', { parts: [1, 2, 3] })).status, 409, 'already owns Part 1');
  assert.equal((await other.get('/api/courses/beginner-chess/access')).data.enrolled, false);
});

test('webhook: signature, idempotency, paid and refunded', async () => {
  const c = client(); await c.ready();
  await c.post('/api/auth/register', { name: 'G', email: email(), password: 'correct horse battery' });
  const o = await c.post('/api/payments/order', { parts: [2, 3] });
  assert.equal(o.data.amount, 349800);
  const paymentId = pay(o.data.orderId);
  const captured = { event: 'payment.captured', payload: { payment: { entity: { id: paymentId, order_id: o.data.orderId, amount: 349800, currency: 'INR', status: 'captured' } } } };
  assert.equal((await webhook(captured, 'evt_x', 'wrong-secret')).status, 400, 'bad webhook signature');
  const lowball = { event: 'payment.captured', payload: { payment: { entity: { ...captured.payload.payment.entity, amount: 100 } } } };
  await webhook(lowball);
  assert.equal((await c.get('/api/payments/purchases')).data.purchases.length, 0, 'wrong amount ignored');
  const id = `evt_${randomUUID().slice(0, 10)}`;
  assert.equal((await webhook(captured, id)).status, 200);
  assert.equal((await (await webhook(captured, id)).json()).duplicate, true);
  assert.deepEqual((await c.get('/api/payments/purchases')).data.purchases[0].parts, [2, 3]);
  await webhook({ event: 'refund.processed', payload: { refund: { entity: { payment_id: paymentId, amount: 349800 } } } });
  assert.equal((await c.get('/api/payments/purchases')).data.purchases.length, 0, 'refund removes access');
});

test('personalisation only on your own personalised order', async () => {
  const c = client(); await c.ready();
  await c.post('/api/auth/register', { name: 'H', email: email(), password: 'correct horse battery' });
  const o = await c.post('/api/payments/order', { parts: [1], personalised: true });
  assert.equal(o.data.amount, 199900);
  const p = pay(o.data.orderId);
  const { purchase } = (await c.post('/api/payments/verify', { razorpay_order_id: o.data.orderId, razorpay_payment_id: p, razorpay_signature: sig(o.data.orderId, p) })).data;
  const intruder = client(); await intruder.ready();
  await intruder.post('/api/auth/register', { name: 'I', email: email(), password: 'correct horse battery' });
  assert.equal((await intruder.post('/api/payments/personalisation', { id: purchase.id, name: 'X' })).status, 404);
  assert.equal((await c.post('/api/payments/personalisation', { id: purchase.id, name: 'Riya<b>', fav: '🦖', colour: '#E2584A' })).status, 200);
  const child = (await c.get('/api/payments/purchases')).data.purchases[0].child;
  assert.deepEqual(child, { name: 'Riyab', fav: '🦖', colour: '#E2584A' });
});

test('unknown routes and methods', async () => {
  assert.equal((await fetch(`${BASE}/api/nope`)).status, 404);
  assert.equal((await fetch(`${BASE}/api/auth/login`)).status, 405);
  assert.equal((await fetch(`${BASE}/api/lessons/..%2F..%2Fetc/complete`, { method: 'POST' })).status, 404);
});
