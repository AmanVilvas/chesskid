// Passwords, tokens, cookies, origin and CSRF checks, using only the Web Crypto API.
import { allowedOrigins, fail } from './http.js';

const enc = new TextEncoder();
export const SESSION_COOKIE = '__Host-tta_session';
export const CSRF_COOKIE = '__Host-tta_csrf';
// Cloudflare Workers allow at most 100,000 PBKDF2 iterations.
export const PBKDF2_ITERATIONS = 100_000;

export const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => Uint8Array.from(hex.match(/../g) || [], (h) => parseInt(h, 16));
const toB64Url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const randomToken = (bytes = 32) => toB64Url(crypto.getRandomValues(new Uint8Array(bytes)));
export const randomId = () => crypto.randomUUID();
export const sha256 = async (text) => toHex(await crypto.subtle.digest('SHA-256', enc.encode(text)));

export async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

/** Constant-time string comparison. */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

export async function hashPassword(password, saltHex = toHex(crypto.getRandomValues(new Uint8Array(16))), iterations = PBKDF2_ITERATIONS) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
  return { hash: toHex(bits), salt: saltHex, iterations };
}

export async function verifyPassword(password, user) {
  const { hash } = await hashPassword(password, user.password_salt, user.password_iterations);
  return safeEqual(hash, user.password_hash);
}

export function readCookies(request) {
  const out = new Map();
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 1) continue;
    const name = part.slice(0, i).trim();
    if (!out.has(name)) out.set(name, part.slice(i + 1).trim());
  }
  return out;
}

/** __Host- cookies: Secure, Path=/, no Domain, so only this API host ever receives them. */
export function cookie(name, value, maxAgeSeconds, { httpOnly = true } = {}) {
  const parts = [`${name}=${value}`, 'Path=/', 'Secure', 'SameSite=Strict'];
  if (httpOnly) parts.push('HttpOnly');
  parts.push(maxAgeSeconds > 0 ? `Max-Age=${Math.floor(maxAgeSeconds)}` : 'Max-Age=0');
  return parts.join('; ');
}

/** Every state-changing request must come from one of the site's own origins. */
export function assertOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin || !allowedOrigins(env).has(origin)) fail(403, 'origin_forbidden', 'This request is not allowed from here.');
}

/**
 * Double-submit CSRF check: the token from GET /api/auth/csrf is kept in an HttpOnly cookie and
 * must also arrive in the X-CSRF-Token header. Another site can neither read nor set it.
 */
export function assertCsrf(request, env) {
  assertOrigin(request, env);
  const header = request.headers.get('X-CSRF-Token');
  const stored = readCookies(request).get(CSRF_COOKIE);
  if (!header || !stored || !safeEqual(header, stored)) fail(403, 'csrf_failed', 'Your session expired. Please try again.');
}
