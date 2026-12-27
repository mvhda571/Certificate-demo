import { randomUUID } from 'node:crypto';
import { getEventsReport } from './eventsReport.mjs';
import { findSessionUser } from './session.mjs';
import { getAccountQuotas } from '../tutor/quota.mjs';
import { accessState, trialDays } from './access.mjs';
import { ensureUserColumns } from './userColumns.mjs';
import { notifyAdminsFeedback, notifyFeedbackReply } from '../telegram/notify.mjs';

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

export class FeedbackError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export const FEEDBACK_CATEGORY_IDS = [...FEEDBACK_CATEGORIES];

// Sayt (/api/feedback) va Telegram bot uchun umumiy: tekshiruv, 15 daqiqada 5 ta limit, saqlash, adminlarga xabar.
export async function createFeedback(sql, user, input) {
  const category = String(input?.category || '');
  const message = String(input?.message || '').trim();
  if (!FEEDBACK_CATEGORIES.has(category) || message.length < 5 || message.length > 2000) {
    throw new FeedbackError(400, 'invalid_feedback');
  }

  const [recent] = await sql`
    SELECT count(*)::int AS count
    FROM app_feedback
    WHERE user_id = ${user.id}
      AND created_at >= now() - interval '15 minutes'
  `;
  if (recent.count >= 5) throw new FeedbackError(429, 'feedback_rate_limited');

  const id = randomUUID();
  await sql`
    INSERT INTO app_feedback (id, user_id, category, message)
    VALUES (${id}, ${user.id}, ${category}, ${message})
  `;
  await notifyAdminsFeedback(sql, { id, category, message, user }).catch(() => {});
  return id;
}

async function submitFeedback(request, sql, user) {
  if (!requireSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  const { body, error } = await readJson(request);
  if (error) return error;
  try {
    return json(201, { ok: true, id: await createFeedback(sql, user, body) });
  } catch (failure) {
    if (failure instanceof FeedbackError) return json(failure.status, { error: failure.code });
    throw failure;
  }
}

// O'quvchi o'zi yuborgan xabarlar va admin javoblari.
async function listOwnFeedback(sql, user) {
  const feedback = await sql`
    SELECT id, category, message, status, admin_reply, replied_at, created_at
    FROM app_feedback
    WHERE user_id = ${user.id}
    ORDER BY created_at DESC
    LIMIT 30
  `;
  return json(200, { feedback });
}

async function getOverview(sql) {
  const [overview] = await sql`
    SELECT
      (SELECT count(*)::int FROM app_users) AS total_users,
      (SELECT count(*)::int FROM app_users WHERE status = 'active') AS active_users,
      (SELECT count(*)::int FROM app_users WHERE created_at >= now() - interval '7 days') AS new_users_7d,
      (SELECT count(*)::int FROM app_feedback WHERE status = 'new') AS new_feedback,
      (SELECT count(*)::int FROM app_xp_events WHERE event_type = 'lesson') AS completed_lessons,
      (SELECT count(*)::int FROM app_sessions WHERE created_at >= now() - interval '24 hours') AS logins_24h,
      (SELECT count(DISTINCT user_id)::int FROM app_session_visits WHERE first_seen_at >= now() - interval '24 hours') AS visitors_24h,
      (SELECT count(*)::int FROM app_sessions WHERE end_reason = 'logout' AND logged_out_at >= now() - interval '24 hours') AS logouts_24h,
      (SELECT count(*)::int FROM app_sessions WHERE logged_out_at IS NULL AND expires_at > now() AND last_seen_at >= now() - interval '15 minutes') AS active_sessions,
      (SELECT count(*)::int FROM app_users WHERE premium_until > now()) AS premium_users,
      (SELECT count(*)::int FROM app_users WHERE role = 'student' AND (premium_until IS NULL OR premium_until <= now()) AND trial_started_at + (${trialDays()} * interval '1 day') > now()) AS trial_users,
      (SELECT count(*)::int FROM app_users WHERE role = 'student' AND (premium_until IS NULL OR premium_until <= now()) AND trial_started_at + (${trialDays()} * interval '1 day') <= now()) AS expired_users,
      (SELECT count(*)::int FROM premium_requests WHERE status = 'pending') AS pending_requests,
      (SELECT COALESCE(sum(amount_tiyin), 0)::bigint FROM payment_transactions WHERE status = 'paid' AND provider <> 'demo') AS revenue_tiyin,
      (SELECT count(*)::int FROM payment_transactions WHERE status = 'paid' AND provider <> 'demo' AND paid_at >= now() - interval '30 days') AS payments_30d,
      pg_database_size(current_database())::bigint AS database_size_bytes
  `;
  // Admin bosh sahifasi uchun: kim nimani ishlayapti, qaysi fan ommabop, qayerdan kelishyapti va qayerda tushib qolishyapti.
  const recentActivity = await sql`
    SELECT e.event_type, e.xp, e.created_at, e.lesson_title,
      COALESCE(e.subject_id, CASE WHEN e.event_id LIKE 'lesson:%' THEN split_part(e.event_id, ':', 2) END) AS subject_id,
      COALESCE(u.display_name, u.first_name || ' ' || u.last_name) AS user_name
    FROM app_xp_events e JOIN app_users u ON u.id = e.user_id
    WHERE e.event_type IN ('lesson', 'test') AND u.role = 'student'
    ORDER BY e.created_at DESC LIMIT 12
  `;
  const subjects = await sql`
    SELECT COALESCE(e.subject_id, CASE WHEN e.event_id LIKE 'lesson:%' THEN split_part(e.event_id, ':', 2) END) AS subject_id,
      count(*)::int AS events, count(DISTINCT e.user_id)::int AS users
    FROM app_xp_events e
    WHERE e.event_type IN ('lesson', 'test') AND e.created_at >= now() - interval '30 days'
    GROUP BY 1 ORDER BY events DESC LIMIT 8
  `;
  const sources = await sql`
    SELECT COALESCE(NULLIF(referral_source, ''), 'unknown') AS source, count(*)::int AS users
    FROM app_users WHERE role = 'student' GROUP BY 1 ORDER BY users DESC
  `;
  const [funnel] = await sql`
    SELECT
      count(*)::int AS registered,
      count(*) FILTER (WHERE onboarding_completed)::int AS onboarded,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM app_xp_events e WHERE e.user_id = u.id AND e.event_type IN ('lesson', 'test')))::int AS studied,
      count(*) FILTER (WHERE premium_until IS NOT NULL)::int AS paid
    FROM app_users u WHERE role = 'student'
  `;
  return json(200, { overview, recentActivity, subjects, sources, funnel });
}

async function getAnalytics(request, sql) {
  const url = new URL(request.url);
  const period = url.searchParams.get('period') || 'day';
  const ranges = {
    day: { unit: 'day', lookback: 29, step: '1 day', format: 'YYYY-MM-DD' },
    week: { unit: 'week', lookback: 11, step: '1 week', format: 'IYYY-"W"IW' },
    month: { unit: 'month', lookback: 11, step: '1 month', format: 'YYYY-MM' },
  };
  const range = ranges[period];
  if (!range) return json(400, { error: 'invalid_analytics_period' });

  const series = await sql`
    WITH anchor AS (
      SELECT date_trunc(${range.unit}, now() AT TIME ZONE 'Asia/Tashkent') AS current_bucket
    ),
    periods AS (
      SELECT generate_series(
        current_bucket - (${range.lookback} * ${range.step}::interval),
        current_bucket,
        ${range.step}::interval
      ) AS bucket
      FROM anchor
    ),
    bounds AS (
      SELECT min(bucket) AS start_bucket, max(bucket) + ${range.step}::interval AS end_bucket
      FROM periods
    ),
    logins AS (
      SELECT
        date_trunc(${range.unit}, s.created_at AT TIME ZONE 'Asia/Tashkent') AS bucket,
        count(*)::int AS sessions
      FROM app_sessions s
      CROSS JOIN bounds
      WHERE s.created_at >= (bounds.start_bucket AT TIME ZONE 'Asia/Tashkent')
        AND s.created_at < (bounds.end_bucket AT TIME ZONE 'Asia/Tashkent')
      GROUP BY 1
    ),
    logouts AS (
      SELECT
        date_trunc(${range.unit}, s.logged_out_at AT TIME ZONE 'Asia/Tashkent') AS bucket,
        count(*)::int AS sessions
      FROM app_sessions s
      CROSS JOIN bounds
      WHERE s.end_reason = 'logout'
        AND s.logged_out_at IS NOT NULL
        AND s.logged_out_at >= (bounds.start_bucket AT TIME ZONE 'Asia/Tashkent')
        AND s.logged_out_at < (bounds.end_bucket AT TIME ZONE 'Asia/Tashkent')
      GROUP BY 1
    ),
    visits AS (
      SELECT
        date_trunc(${range.unit}, v.first_seen_at AT TIME ZONE 'Asia/Tashkent') AS bucket,
        count(*)::int AS visits,
        count(DISTINCT v.user_id)::int AS unique_users
      FROM app_session_visits v
      CROSS JOIN bounds
      WHERE v.first_seen_at >= (bounds.start_bucket AT TIME ZONE 'Asia/Tashkent')
        AND v.first_seen_at < (bounds.end_bucket AT TIME ZONE 'Asia/Tashkent')
      GROUP BY 1
    ),
    registrations AS (
      SELECT
        date_trunc(${range.unit}, u.created_at AT TIME ZONE 'Asia/Tashkent') AS bucket,
        count(*)::int AS users
      FROM app_users u
      CROSS JOIN bounds
      WHERE u.created_at >= (bounds.start_bucket AT TIME ZONE 'Asia/Tashkent')
        AND u.created_at < (bounds.end_bucket AT TIME ZONE 'Asia/Tashkent')
      GROUP BY 1
    )
    SELECT
      to_char(p.bucket, ${range.format}) AS label,
      COALESCE(v.visits, 0)::int AS visits,
      COALESCE(v.unique_users, 0)::int AS unique_users,
      COALESCE(l.sessions, 0)::int AS logins,
      COALESCE(o.sessions, 0)::int AS logouts,
      COALESCE(r.users, 0)::int AS registrations
    FROM periods p
    LEFT JOIN visits v ON v.bucket = p.bucket
    LEFT JOIN logins l ON l.bucket = p.bucket
    LEFT JOIN logouts o ON o.bucket = p.bucket
    LEFT JOIN registrations r ON r.bucket = p.bucket
    ORDER BY p.bucket
  `;
  return json(200, { period, timezone: 'Asia/Tashkent', series });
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
      u.role, u.status, u.city, u.target_grade, u.prep_reason, u.created_at, u.last_login_at, u.xp, u.streak, u.email_verified_at, u.premium_until, to_jsonb(u)->>'pro_until' AS pro_until, to_jsonb(u)->>'nickname' AS nickname, u.trial_started_at, u.prep_reason_note, u.platform_goals, u.referral_source, u.photo_url, u.learner_stage, u.focus_subjects,
      (SELECT max(s.last_seen_at)
       FROM app_sessions s
       WHERE s.user_id = u.id) AS last_seen_at,
      (SELECT s.country_code
       FROM app_sessions s
       WHERE s.user_id = u.id
       ORDER BY s.created_at DESC
       LIMIT 1) AS last_login_country,
      COALESCE((
        SELECT json_agg(json_build_object(
          'signedInAt', recent.created_at,
          'lastSeenAt', recent.last_seen_at,
          'signedOutAt', recent.logged_out_at,
          'endReason', recent.end_reason,
          'countryCode', recent.country_code
        ) ORDER BY recent.created_at DESC)
        FROM (
          SELECT created_at, last_seen_at, logged_out_at, end_reason, country_code
          FROM app_sessions
          WHERE user_id = u.id
          ORDER BY created_at DESC
          LIMIT 5
        ) AS recent
      ), '[]'::json) AS recent_sessions,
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
  const quotas = await getAccountQuotas(users);
  return json(200, {
    users: users.map((user, index) => ({ ...user, access: accessState(user), ai_quota: quotas[index] })),
    total: count.total,
    limit,
    offset,
  });
}

async function getFeedback(request, sql) {
  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'new';
  if (status !== 'all' && !FEEDBACK_STATUSES.has(status)) return json(400, { error: 'invalid_feedback_status' });
  const limit = Math.max(1, pageNumber(url.searchParams.get('limit'), 50, 500));
  const feedback = await sql`
    SELECT
      f.id, f.category, f.message, f.status, f.admin_reply, f.replied_at, f.created_at, f.updated_at,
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
  try {
    return json(200, { feedback: await replyToFeedback(sql, admin, body) });
  } catch (failure) {
    if (failure instanceof FeedbackError) return json(failure.status, { error: failure.code });
    throw failure;
  }
}

// Sayt admin paneli va Telegram bot uchun umumiy. Javob yozilsa o'quvchiga Telegramda ham yuboriladi.
export async function replyToFeedback(sql, admin, body) {
  const id = String(body?.id || '');
  const hasReply = Object.hasOwn(body || {}, 'reply');
  const reply = hasReply ? String(body.reply || '').trim() : null;
  // Javob yozilsa va holat aytilmasa, xabar avtomatik "Yopildi" bo'ladi.
  const status = String(body?.status || (hasReply ? 'resolved' : ''));
  if (!/^[\da-f-]{36}$/i.test(id) || !FEEDBACK_STATUSES.has(status) || (hasReply && (reply.length < 2 || reply.length > 2000))) {
    throw new FeedbackError(400, 'invalid_feedback_update');
  }
  const [feedback] = await sql`
    UPDATE app_feedback
    SET status = ${status},
        admin_reply = CASE WHEN ${hasReply} THEN ${reply} ELSE admin_reply END,
        replied_at = CASE WHEN ${hasReply} THEN now() ELSE replied_at END,
        handled_by = ${admin.id},
        updated_at = now()
    WHERE id = ${id}
    RETURNING id, user_id, message, status, admin_reply, replied_at, updated_at
  `;
  if (!feedback) throw new FeedbackError(404, 'feedback_not_found');
  if (hasReply) await notifyFeedbackReply(sql, feedback).catch(() => {});
  return feedback;
}

// Admin o'quvchiga qo'lda obuna kunlari qo'shadi (masalan naqd to'lov yoki sovg'a) yoki obunani bekor qiladi.
async function grantAccess(request, sql) {
  if (!requireSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  const { body, error } = await readJson(request);
  if (error) return error;
  const userId = String(body.userId || '');
  // Reytingdagi nojo'ya nikni standart taxallusga qaytarish.
  if (body.resetNickname === true && /^[\da-f-]{36}$/i.test(userId)) {
    await ensureUserColumns(sql);
    const [reset] = await sql`UPDATE app_users SET nickname = NULL WHERE id = ${userId} AND role = 'student' RETURNING id`;
    return reset ? json(200, { ok: true }) : json(404, { error: 'user_not_found' });
  }
  const days = Number(body.days);
  const plan = body.plan === 'pro' ? 'pro' : 'standard';
  if (!/^[\da-f-]{36}$/i.test(userId) || !Number.isInteger(days) || days < -1 || days > 366 || days === 0) {
    return json(400, { error: 'invalid_access_update' });
  }
  await ensureUserColumns(sql);
  const [user] = days === -1
    ? await sql`UPDATE app_users SET premium_until = NULL, pro_until = NULL, updated_at = now() WHERE id = ${userId} AND role = 'student' RETURNING id, role, premium_until, pro_until, trial_started_at, created_at`
    : await sql`
        UPDATE app_users
        SET premium_until = GREATEST(COALESCE(premium_until, now()), now()) + (${days} * interval '1 day'),
            pro_until = CASE WHEN ${plan} = 'pro' THEN GREATEST(COALESCE(pro_until, now()), now()) + (${days} * interval '1 day') ELSE pro_until END,
            updated_at = now()
        WHERE id = ${userId} AND role = 'student'
        RETURNING id, role, premium_until, pro_until, trial_started_at, created_at
      `;
  if (!user) return json(404, { error: 'user_not_found' });
  return json(200, { user: { id: user.id, premium_until: user.premium_until, access: accessState(user) } });
}

// Faqat o'quvchi akkaunti o'chiriladi; sessiyalar, XP, xabarlar va to'lov yozuvlari FK CASCADE orqali birga ketadi.
async function deleteUser(request, sql, admin) {
  if (!requireSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  const { body, error } = await readJson(request);
  if (error) return error;
  const userId = String(body.userId || '');
  if (!/^[\da-f-]{36}$/i.test(userId) || userId === admin.id) return json(400, { error: 'invalid_user' });
  const [user] = await sql`DELETE FROM app_users WHERE id = ${userId} AND role = 'student' RETURNING id`;
  if (!user) return json(404, { error: 'user_not_found' });
  return json(200, { deleted: user.id });
}

export async function handleAdminRequest(request, sql) {
  const path = new URL(request.url).pathname;
  const method = request.method.toUpperCase();

  if (path === '/api/feedback') {
    if (method !== 'POST' && method !== 'GET') return json(405, { error: 'method_not_allowed' });
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    return method === 'GET' ? listOwnFeedback(sql, user) : submitFeedback(request, sql, user);
  }

  const allowed = {
    '/api/admin/overview': ['GET'],
    '/api/admin/analytics': ['GET'],
    '/api/admin/events': ['GET'],
    '/api/admin/users': ['GET'],
    '/api/admin/users/access': ['PATCH'],
    '/api/admin/users/delete': ['DELETE'],
    '/api/admin/feedback': ['GET'],
    '/api/admin/feedback/update': ['PATCH'],
  }[path];
  if (!allowed) return json(404, { error: 'not_found' });
  if (!allowed.includes(method)) return json(405, { error: 'method_not_allowed' });

  const user = await findSessionUser(sql, request);
  if (!user) return json(401, { error: 'unauthenticated' });
  if (user.role !== 'admin') return json(403, { error: 'forbidden' });

  if (path === '/api/admin/overview') return getOverview(sql);
  if (path === '/api/admin/analytics') return getAnalytics(request, sql);
  if (path === '/api/admin/events') return json(200, await getEventsReport(sql));
  if (path === '/api/admin/users') return getUsers(request, sql);
  if (path === '/api/admin/users/access') return grantAccess(request, sql);
  if (path === '/api/admin/users/delete') return deleteUser(request, sql, user);
  if (path === '/api/admin/feedback' && method === 'GET') return getFeedback(request, sql);
  if (path === '/api/admin/feedback/update' && method === 'PATCH') return updateFeedback(request, sql, user);
  return json(404, { error: 'not_found' });
}
