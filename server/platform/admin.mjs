import { randomUUID } from 'node:crypto';
import { findSessionUser } from './session.mjs';

const FEEDBACK_CATEGORIES = new Set(['technical', 'content', 'suggestion', 'other']);
const FEEDBACK_STATUSES = new Set(['new', 'in_progress', 'resolved']);

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function requireSameOrigin(request) {
  const origin = request.headers.get('origin');
  return Boolean(origin && origin === new URL(request.url).origin);
}

async function readJson(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return { error: json(415, { error: 'json_required' }) };
  }
  if (contentLength > 16_384) return { error: json(413, { error: 'request_too_large' }) };
  const text = await request.text();
  if (text.length > 16_384) return { error: json(413, { error: 'request_too_large' }) };
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid object');
    return { body };
  } catch {
    return { error: json(400, { error: 'invalid_json' }) };
  }
}

function pageNumber(value, fallback, maximum) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? Math.min(parsed, maximum) : fallback;
}

async function submitFeedback(request, sql, user) {
  if (!requireSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  const { body, error } = await readJson(request);
  if (error) return error;
  const category = String(body.category || '');
  const message = String(body.message || '').trim();
  if (!FEEDBACK_CATEGORIES.has(category) || message.length < 5 || message.length > 2000) {
    return json(400, { error: 'invalid_feedback' });
  }

  const [recent] = await sql`
    SELECT count(*)::int AS count
    FROM app_feedback
    WHERE user_id = ${user.id}
      AND created_at >= now() - interval '15 minutes'
  `;
  if (recent.count >= 5) return json(429, { error: 'feedback_rate_limited' });

  const id = randomUUID();
  await sql`
    INSERT INTO app_feedback (id, user_id, category, message)
    VALUES (${id}, ${user.id}, ${category}, ${message})
  `;
  return json(201, { ok: true, id });
}

async function getOverview(sql) {
  const [overview] = await sql`
    SELECT
      (SELECT count(*)::int FROM app_users) AS total_users,
      (SELECT count(*)::int FROM app_users WHERE status = 'active') AS active_users,
      (SELECT count(*)::int FROM app_users WHERE created_at >= now() - interval '7 days') AS new_users_7d,
      (SELECT count(*)::int FROM app_feedback WHERE status = 'new') AS new_feedback,
      (SELECT count(*)::int FROM app_xp_events WHERE event_type = 'lesson') AS completed_lessons
  `;
  return json(200, { overview });
}

async function getUsers(request, sql) {
  const url = new URL(request.url);
  const search = (url.searchParams.get('search') || '').trim();
  if (search.length > 100) return json(400, { error: 'invalid_search' });
  const pattern = `%${search}%`;
  const limit = Math.max(1, pageNumber(url.searchParams.get('limit'), 25, 50));
  const offset = pageNumber(url.searchParams.get('offset'), 0, 5000);
  const [count] = await sql`
    SELECT count(*)::int AS total
    FROM app_users
    WHERE ${search} = ''
       OR email ILIKE ${pattern}
       OR display_name ILIKE ${pattern}
       OR city ILIKE ${pattern}
  `;
  const users = await sql`
    SELECT
      u.id, u.email, u.first_name, u.last_name, u.display_name,
      u.role, u.status, u.city, u.created_at, u.last_login_at, u.xp, u.streak,
      (SELECT max(s.last_seen_at)
       FROM app_sessions s
       WHERE s.user_id = u.id) AS last_seen_at,
      (SELECT count(*)::int
       FROM app_xp_events e
       WHERE e.user_id = u.id AND e.event_type = 'lesson') AS completed_lessons,
      (SELECT max(e.created_at)
       FROM app_xp_events e
       WHERE e.user_id = u.id AND e.event_type = 'lesson') AS last_lesson_at,
      COALESCE((
        SELECT json_agg(json_build_object(
          'subjectId', recent.subject_id,
          'lessonId', recent.lesson_id,
          'title', recent.lesson_title,
          'completedAt', recent.created_at
        ) ORDER BY recent.created_at DESC)
        FROM (
          SELECT
            COALESCE(e.subject_id, CASE WHEN e.event_id LIKE 'lesson:%' THEN split_part(e.event_id, ':', 2) END) AS subject_id,
            COALESCE(e.lesson_id, CASE WHEN e.event_id LIKE 'lesson:%' THEN split_part(e.event_id, ':', 3) END) AS lesson_id,
            e.lesson_title,
            e.created_at
          FROM app_xp_events e
          WHERE e.user_id = u.id AND e.event_type = 'lesson'
          ORDER BY e.created_at DESC
          LIMIT 5
        ) AS recent
      ), '[]'::json) AS recent_lessons
    FROM app_users u
    WHERE ${search} = ''
       OR u.email ILIKE ${pattern}
       OR u.display_name ILIKE ${pattern}
       OR u.city ILIKE ${pattern}
    ORDER BY u.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return json(200, { users, total: count.total, limit, offset });
}

async function getFeedback(request, sql) {
  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'new';
  if (status !== 'all' && !FEEDBACK_STATUSES.has(status)) return json(400, { error: 'invalid_feedback_status' });
  const limit = Math.max(1, pageNumber(url.searchParams.get('limit'), 50, 100));
  const feedback = await sql`
    SELECT
      f.id, f.category, f.message, f.status, f.created_at, f.updated_at,
      u.id AS user_id, u.email, u.display_name
    FROM app_feedback f
    JOIN app_users u ON u.id = f.user_id
    WHERE ${status} = 'all' OR f.status = ${status}
    ORDER BY f.created_at DESC
    LIMIT ${limit}
  `;
  return json(200, { feedback, limit });
}

async function updateFeedback(request, sql, admin) {
  if (!requireSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  const { body, error } = await readJson(request);
  if (error) return error;
  const id = String(body.id || '');
  const status = String(body.status || '');
  if (!/^[\da-f-]{36}$/i.test(id) || !FEEDBACK_STATUSES.has(status)) {
    return json(400, { error: 'invalid_feedback_update' });
  }
  const [feedback] = await sql`
    UPDATE app_feedback
    SET status = ${status},
        handled_by = ${admin.id},
        updated_at = now()
    WHERE id = ${id}
    RETURNING id, status, updated_at
  `;
  return feedback ? json(200, { feedback }) : json(404, { error: 'feedback_not_found' });
}

export async function handleAdminRequest(request, sql) {
  const path = new URL(request.url).pathname;
  const method = request.method.toUpperCase();

  if (path === '/api/feedback') {
    if (method !== 'POST') return json(405, { error: 'method_not_allowed' });
    const user = await findSessionUser(sql, request);
    return user ? submitFeedback(request, sql, user) : json(401, { error: 'unauthenticated' });
  }

  const allowed = {
    '/api/admin/overview': ['GET'],
    '/api/admin/users': ['GET'],
    '/api/admin/feedback': ['GET'],
    '/api/admin/feedback/update': ['PATCH'],
  }[path];
  if (!allowed) return json(404, { error: 'not_found' });
  if (!allowed.includes(method)) return json(405, { error: 'method_not_allowed' });

  const user = await findSessionUser(sql, request);
  if (!user) return json(401, { error: 'unauthenticated' });
  if (user.role !== 'admin') return json(403, { error: 'forbidden' });

  if (path === '/api/admin/overview') return getOverview(sql);
  if (path === '/api/admin/users') return getUsers(request, sql);
  if (path === '/api/admin/feedback' && method === 'GET') return getFeedback(request, sql);
  if (path === '/api/admin/feedback/update' && method === 'PATCH') return updateFeedback(request, sql, user);
  return json(404, { error: 'not_found' });
}
