// The Thinking Academy API, running on Cloudflare Workers with D1.
// The website (on Vercel) calls it at https://api.thethinkingacademy.com.
import { authRoutes } from './auth.js';
import { completeLesson, courseRoutes } from './course.js';
import { errorResponse, fail, json, preflight, withCors } from './http.js';
import { paymentRoutes, razorpayWebhook } from './payments.js';
import { cleanup } from './ratelimit.js';

const ROUTES = {
  'GET /api/health': async () => json({ ok: true }),
  ...authRoutes,
  ...courseRoutes,
  ...paymentRoutes,
};

async function route(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path === '/api/payments/webhook' && request.method === 'POST') return razorpayWebhook(request, env);
  const handler = ROUTES[`${request.method} ${path}`];
  if (handler) return handler(request, env);
  const lesson = /^\/api\/lessons\/([A-Za-z0-9-]{1,80})\/complete$/.exec(path);
  if (lesson && request.method === 'POST') return completeLesson(request, env, lesson[1]);
  if (Object.keys(ROUTES).some((key) => key.endsWith(` ${path}`))) fail(405, 'method_not_allowed', 'That method is not allowed here.');
  return fail(404, 'not_found', 'This API route was not found.');
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return preflight(request, env);
    let response;
    try {
      response = await route(request, env);
    } catch (error) {
      response = errorResponse(error);
    }
    return withCors(response, request, env);
  },

  // Daily: clear expired sessions, old rate-limit rows and abandoned orders.
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(cleanup(env));
  },
};
