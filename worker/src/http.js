// Small helpers for JSON responses, errors and CORS.

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const fail = (status, code, message) => { throw new ApiError(status, code, message); };

const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'Cross-Origin-Resource-Policy': 'same-site',
};

export function json(data, status = 200, extraHeaders = {}) {
  const headers = new Headers(SECURITY_HEADERS);
  for (const [key, value] of Object.entries(extraHeaders)) {
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else headers.set(key, value);
  }
  return new Response(status === 204 ? null : JSON.stringify(data), { status, headers });
}

export function errorResponse(error) {
  if (error instanceof ApiError) return json({ error: { code: error.code, message: error.message } }, error.status);
  console.error('Unhandled error:', error?.name || 'Error', error?.message || '');
  return json({ error: { code: 'internal_error', message: 'Something went wrong. Please try again.' } }, 500);
}

/** The site origins allowed to call the API with cookies, from the ALLOWED_ORIGINS variable. */
export function allowedOrigins(env) {
  return new Set(String(env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean));
}

export function withCors(response, request, env) {
  const origin = request.headers.get('Origin');
  if (!origin || !allowedOrigins(env).has(origin)) return response;
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.append('Vary', 'Origin');
  return new Response(response.body, { status: response.status, headers });
}

export function preflight(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin || !allowedOrigins(env).has(origin)) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    },
  });
}

/** Reads a JSON body of at most `limit` bytes; anything else is rejected. */
export async function readJson(request, limit = 8 * 1024) {
  const type = request.headers.get('Content-Type') || '';
  if (!type.toLowerCase().startsWith('application/json')) fail(415, 'json_required', 'Send the request as JSON.');
  const text = await request.text();
  if (text.length > limit) fail(413, 'too_large', 'The request is too large.');
  if (!text) return {};
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object');
    return value;
  } catch {
    return fail(400, 'invalid_json', 'The request is not valid JSON.');
  }
}

export const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';
