// Fixed-window rate limits kept in D1, plus a small audit log.
import { fail } from './http.js';

const now = () => Math.floor(Date.now() / 1000);

/**
 * Counts a hit for `bucket` and refuses once `limit` hits happen within `windowSeconds`.
 * One UPSERT per call keeps it atomic in D1.
 */
export async function rateLimit(env, bucket, limit, windowSeconds, message = 'Too many attempts. Please wait a few minutes and try again.') {
  const t = now();
  const start = t - (t % windowSeconds);
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (bucket, window_start, hits) VALUES (?1, ?2, 1)
     ON CONFLICT(bucket) DO UPDATE SET
       hits = CASE WHEN rate_limits.window_start = ?2 THEN rate_limits.hits + 1 ELSE 1 END,
       window_start = ?2
     RETURNING hits`,
  ).bind(bucket, start).first();
  if (row && row.hits > limit) fail(429, 'rate_limited', message);
}

export async function audit(env, event, { userId = null, ip = null, detail = null } = {}) {
  try {
    await env.DB.prepare('INSERT INTO audit_log (at, event, user_id, ip, detail) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(now(), event, userId, ip, detail ? String(detail).slice(0, 300) : null).run();
  } catch (error) {
    console.error('audit failed', error?.message);
  }
}

/** Old rows are cleared by the daily cron trigger. */
export async function cleanup(env) {
  const t = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(t),
    env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?1').bind(t - 86400),
    env.DB.prepare('DELETE FROM audit_log WHERE at < ?1').bind(t - 180 * 86400),
    env.DB.prepare("DELETE FROM orders WHERE status = 'created' AND created_at < ?1").bind(t - 7 * 86400),
  ]);
}
