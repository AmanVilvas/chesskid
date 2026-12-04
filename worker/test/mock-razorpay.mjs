// A stand-in for Razorpay's REST API, for local tests only (RAZORPAY_API=http://127.0.0.1:8790).
// It answers the two calls the Worker makes: create an order, and fetch a payment.
import http from 'node:http';

const KEY_ID = 'rzp_test_LocalMock123';
const KEY_SECRET = 'local-test-key-secret';
const orders = new Map();
const payments = new Map();
let n = 0;
const RUN = Math.random().toString(36).slice(2, 8); // keeps ids unique across runs (the local database persists)

export function startMock(port = 8790) {
  const server = http.createServer(async (req, res) => {
    const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    const auth = req.headers.authorization || '';
    if (auth !== `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')}`) return send(401, { error: { code: 'BAD_REQUEST_ERROR', description: 'auth' } });
    let body = '';
    for await (const chunk of req) body += chunk;
    if (req.method === 'POST' && req.url === '/v1/orders') {
      const input = JSON.parse(body);
      const id = `order_Mock${RUN}${String(++n).padStart(6, '0')}`;
      const order = { id, entity: 'order', amount: input.amount, currency: input.currency, receipt: input.receipt, status: 'created', notes: input.notes };
      orders.set(id, order);
      return send(200, order);
    }
    const pay = /^\/v1\/payments\/(pay_[A-Za-z0-9]+)$/.exec(req.url);
    if (req.method === 'GET' && pay) {
      const payment = payments.get(pay[1]);
      return payment ? send(200, payment) : send(400, { error: { code: 'BAD_REQUEST_ERROR' } });
    }
    return send(404, { error: { code: 'NOT_FOUND' } });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

/** Simulates a customer paying for an order in Razorpay Checkout. */
export function pay(orderId, { amount, status = 'captured' } = {}) {
  const order = orders.get(orderId);
  const id = `pay_Mock${RUN}${String(++n).padStart(6, '0')}`;
  payments.set(id, { id, entity: 'payment', order_id: orderId, amount: amount ?? order.amount, currency: 'INR', status });
  return id;
}

export { KEY_SECRET };
