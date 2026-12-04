// The Home Course: which lessons a parent can open, and their progress.
import { PARTS, PREVIEW_UNITS } from '../../src/home/data.js';
import LESSON_IDS from './lessons.json';
import { requireUser } from './auth.js';
import { fail, json, readJson } from './http.js';
import { assertCsrf } from './security.js';

const LESSONS = new Set(LESSON_IDS);
const COURSE = { id: 'beginner-chess', slug: 'beginner-chess', title: 'Beginner Chess', description: 'Chess Course 1: meet the pieces, one a day.', price_minor: 0, currency: 'INR', has_subscription: false };

/** Parts (1–3) this parent has paid for. */
export async function ownedParts(env, userId) {
  const { results } = await env.DB.prepare("SELECT parts FROM orders WHERE user_id = ?1 AND status = 'paid'").bind(userId).all();
  const owned = new Set();
  for (const row of results) for (const p of JSON.parse(row.parts)) owned.add(Number(p));
  return owned;
}

/** Units 1–2 are open to every signed-in parent; others need the part that contains them. */
export function lessonOpen(lessonId, owned) {
  const unit = /^u(\d{1,2})-/.exec(lessonId);
  if (unit) {
    const n = Number(unit[1]);
    if (PREVIEW_UNITS.includes(n)) return true;
    return PARTS.some((part) => owned.has(part.id) && n >= part.units[0] && n <= part.units[1]);
  }
  return owned.size > 0; // the Chess Basics extras come with any part
}

export const courseRoutes = {
  'GET /api/courses/beginner-chess': async () => json({ course: COURSE }, 200, { 'Cache-Control': 'public, max-age=300' }),

  'GET /api/courses/beginner-chess/access': async (request, env) => {
    const user = await requireUser(request, env);
    return json({ enrolled: (await ownedParts(env, user.id)).size > 0 });
  },

  'GET /api/courses/beginner-chess/lessons': async (request, env) => {
    const user = await requireUser(request, env);
    const owned = await ownedParts(env, user.id);
    const { results } = await env.DB.prepare('SELECT lesson_id FROM progress WHERE user_id = ?1').bind(user.id).all();
    const done = new Set(results.map((r) => r.lesson_id));
    return json({ lessons: LESSON_IDS.map((id) => ({ id, media_available: false, completed: done.has(id), locked: !lessonOpen(id, owned) })) });
  },
};

/** POST /api/lessons/:id/complete */
export async function completeLesson(request, env, lessonId) {
  assertCsrf(request, env);
  const user = await requireUser(request, env);
  if (!LESSONS.has(lessonId)) fail(404, 'lesson_not_found', 'Lesson not found.');
  if (!lessonOpen(lessonId, await ownedParts(env, user.id))) fail(403, 'course_access_required', 'Choose a course part to unlock this lesson.');
  const { completed } = await readJson(request);
  if (completed === false) {
    await env.DB.prepare('DELETE FROM progress WHERE user_id = ?1 AND lesson_id = ?2').bind(user.id, lessonId).run();
  } else {
    await env.DB.prepare('INSERT INTO progress (user_id, lesson_id, completed_at) VALUES (?1, ?2, ?3) ON CONFLICT DO NOTHING')
      .bind(user.id, lessonId, Math.floor(Date.now() / 1000)).run();
  }
  return json({ progress: { lessonId, completed: completed !== false } });
}
