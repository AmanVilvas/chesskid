// Parent accounts: sign-up, login, logout and sessions.
import { clientIp, fail, json, readJson } from './http.js';
import { audit, rateLimit } from './ratelimit.js';
import {
  CSRF_COOKIE, PBKDF2_ITERATIONS, SESSION_COOKIE, assertCsrf, cookie, hashPassword, randomId,
  randomToken, readCookies, sha256, verifyPassword,
} from './security.js';

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;
const TOKEN = /^[A-Za-z0-9_-]{40,60}$/;
const now = () => Math.floor(Date.now() / 1000);
const sessionDays = (env) => Math.min(60, Math.max(1, Number(env.SESSION_DAYS) || 14));

export const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

/** The signed-in user for this request, or null. */
export async function currentUser(request, env) {
  const token = readCookies(request).get(SESSION_COOKIE);
  if (!token || !TOKEN.test(token)) return null;
  return env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?1 AND s.expires_at > ?2`,
  ).bind(await sha256(token), now()).first();
}

export async function requireUser(request, env) {
  const user = await currentUser(request, env);
  if (!user) fail(401, 'authentication_required', 'Please sign in to continue.');
  return user;
}

async function startSession(env, userId) {
  const token = randomToken(32);
  const maxAge = sessionDays(env) * 86400;
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(await sha256(token), userId, now() + maxAge, now()).run();
  return cookie(SESSION_COOKIE, token, maxAge);
}

function cleanAccountInput(body, { signUp }) {
  const email = String(body.email || '').trim().toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  if (!EMAIL.test(email) || email.length > 254) fail(400, 'invalid_input', signUp ? 'Enter a name, a valid email, and a password of at least 12 characters.' : 'Enter a valid email and password.');
  if (password.length > 128 || (signUp && password.length < 12) || !password) fail(400, 'invalid_input', signUp ? 'Enter a name, a valid email, and a password of at least 12 characters.' : 'Enter a valid email and password.');
  if (signUp && (!name || name.length > 70 || /[<>]/.test(name))) fail(400, 'invalid_input', 'Enter a name, a valid email, and a password of at least 12 characters.');
  return { email, password, name };
}

// Used when an email is unknown, so a failed login takes as long as a real one.
const DUMMY = { password_salt: '00112233445566778899aabbccddeeff', password_iterations: PBKDF2_ITERATIONS, password_hash: '0'.repeat(64) };

export const authRoutes = {
  'GET /api/auth/csrf': async () => {
    const token = randomToken(32);
    return json({ csrfToken: token }, 200, { 'Set-Cookie': cookie(CSRF_COOKIE, token, 4 * 3600) });
  },

  'GET /api/auth/me': async (request, env) => json({ user: publicUser(await requireUser(request, env)) }),

  'POST /api/auth/register': async (request, env) => {
    assertCsrf(request, env);
    const ip = clientIp(request);
    await rateLimit(env, `register:${ip}`, 8, 3600, 'Too many accounts were created from this network. Please try again later.');
    const { email, password, name } = cleanAccountInput(await readJson(request), { signUp: true });
    const pw = await hashPassword(password);
    const id = randomId();
    try {
      await env.DB.prepare('INSERT INTO users (id, email, name, password_hash, password_salt, password_iterations) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
        .bind(id, email, name, pw.hash, pw.salt, pw.iterations).run();
    } catch (error) {
      if (/UNIQUE/i.test(String(error?.message))) fail(409, 'account_exists', 'An account with this email already exists. Try signing in.');
      throw error;
    }
    await audit(env, 'signup', { userId: id, ip });
    return json({ user: { id, name, email, role: 'parent' } }, 201, { 'Set-Cookie': await startSession(env, id) });
  },

  'POST /api/auth/login': async (request, env) => {
    assertCsrf(request, env);
    const ip = clientIp(request);
    await rateLimit(env, `login-ip:${ip}`, 20, 900, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
    const { email, password } = cleanAccountInput(await readJson(request), { signUp: false });
    // A per-account limit stops slow guessing spread across many networks.
    await rateLimit(env, `login-email:${await sha256(email)}`, 10, 900, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
    const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?1').bind(email).first();
    const ok = await verifyPassword(password, user || DUMMY);
    if (!user || !ok) {
      await audit(env, 'login_failed', { userId: user?.id || null, ip });
      fail(401, 'invalid_credentials', 'We couldn’t match that email and password. Check them and try again.');
    }
    await audit(env, 'login', { userId: user.id, ip });
    return json({ user: publicUser(user) }, 200, { 'Set-Cookie': await startSession(env, user.id) });
  },

  'POST /api/auth/logout': async (request, env) => {
    assertCsrf(request, env);
    const token = readCookies(request).get(SESSION_COOKIE);
    if (token && TOKEN.test(token)) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(await sha256(token)).run();
    return json(null, 204, { 'Set-Cookie': cookie(SESSION_COOKIE, '', 0) });
  },
};
