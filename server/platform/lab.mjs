// Kimyo laboratoriyasi API: katalog (reaktivlar, reaksiyalar, tajribalar) shu yerdan beriladi, natija esa serverda
// harakatlar ro'yxatini qayta o'ynab baholanadi (brauzer yuborgan yulduzlar soniga ishonilmaydi).
import catalog from '../content/kimyoLab.json' with { type: 'json' };
import { MAX_ACTIONS, replay } from '../../src/lab/engine.js';
import { isSameOrigin } from '../tutor/http.mjs';
import { accessState } from './access.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { recordStudySafely } from './awards.mjs';
import { awardXp, DailyXpLimitError, XP_PER_CORRECT } from './leaderboard.mjs';
import { labQuotas, openLab, wasOpened } from './labUsage.mjs';
import { findSessionUser } from './session.mjs';

export const LAB_XP_PER_STAR = 40;
const ID_PATTERN = /^[a-zA-Z0-9._:-]{1,100}$/;
const FREE_ID = 'erkin';
// Ro'yxatda faqat karta ma'lumoti: reaktivlar, qadamlar va savollar laboratoriya ochilganda keladi.
const summary = ({ id, title, topic, grade, eq }) => ({ id, title, topic, grade, eq });
const experiments = new Map(catalog.experiments.map((e) => [e.id, e]));

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

let tableReady = null;
export function ensureTable(sql) {
  tableReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS app_lab_attempts (
        id bigserial PRIMARY KEY,
        user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        client_id text NOT NULL,
        experiment_id text NOT NULL,
        stars integer NOT NULL CHECK (stars BETWEEN 0 AND 3),
        completed boolean NOT NULL,
        mistakes jsonb NOT NULL DEFAULT '[]'::jsonb,
        actions jsonb NOT NULL DEFAULT '[]'::jsonb,
        duration_sec integer,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (user_id, client_id)
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS app_lab_attempts_user_idx ON app_lab_attempts (user_id, experiment_id, created_at DESC)`;
  })().catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

// null — noto'g'ri so'rov. Faqat shu tajriba reaktivlari va qizdirish qabul qilinadi.
export function parseLabAttempt(body) {
  if (!body || typeof body !== 'object') return null;
  const clientId = String(body.clientId ?? '');
  const experiment = experiments.get(String(body.experimentId ?? ''));
  if (!ID_PATTERN.test(clientId) || !experiment || !Array.isArray(body.actions) || body.actions.length > MAX_ACTIONS) return null;
  const allowed = new Set(experiment.reagents);
  const actions = [];
  for (const action of body.actions) {
    if (action?.type === 'pour' && allowed.has(action.r)) actions.push({ type: 'pour', r: action.r });
    else if (action?.type === 'heat' || action?.type === 'spark') actions.push({ type: action.type });
    else if (action?.type === 'flame' && (action.r == null || allowed.has(action.r))) actions.push(action.r == null ? { type: 'flame' } : { type: 'flame', r: action.r });
    else return null;
  }
  const duration = Number(body.durationSec);
  return { clientId, experiment, actions, durationSec: Number.isInteger(duration) && duration >= 0 && duration <= 86_400 ? duration : null };
}

async function bestStars(sql, userId, experimentId) {
  const [row] = await sql`SELECT COALESCE(max(stars), 0)::int AS best FROM app_lab_attempts WHERE user_id = ${userId} AND experiment_id = ${experimentId}`;
  return row?.best || 0;
}

// XP har yulduz darajasi uchun bir marta beriladi (lab:<tajriba>:s1..s3), shuning uchun takror o'ynab XP yig'ib bo'lmaydi.
export async function saveLabAttempt(sql, userId, parsed, { award = awardXp, study = recordStudySafely } = {}) {
  await ensureTable(sql);
  const result = replay(catalog, parsed.experiment, parsed.actions);
  const { id: experimentId, title } = parsed.experiment;
  const previous = await bestStars(sql, userId, experimentId);
  await sql`
    INSERT INTO app_lab_attempts (user_id, client_id, experiment_id, stars, completed, mistakes, actions, duration_sec)
    VALUES (${userId}, ${parsed.clientId}, ${experimentId}, ${result.stars}, ${result.completed},
      ${JSON.stringify(result.mistakes)}::jsonb, ${JSON.stringify(parsed.actions)}::jsonb, ${parsed.durationSec})
    ON CONFLICT (user_id, client_id) DO NOTHING
  `;
  let xpAwarded = 0;
  for (let star = 1; star <= result.stars; star++) {
    try {
      const reward = await award(sql, userId, {
        eventId: `lab:${experimentId}:s${star}`, type: 'test', xp: LAB_XP_PER_STAR,
        subjectId: 'kimyo-lab', lessonId: experimentId, lessonTitle: `Kimyo lab: ${title} · ${star}★`,
      });
      xpAwarded += reward?.awarded || 0;
    } catch (error) {
      if (!(error instanceof DailyXpLimitError)) throw error;
    }
  }
  if (xpAwarded) await study(sql, userId, xpAwarded / XP_PER_CORRECT);
  return { completed: result.completed, stars: result.stars, mistakes: result.mistakes, xpAwarded, bestStars: Math.max(previous, result.stars) };
}

export async function listLabResults(sql, userId) {
  await ensureTable(sql);
  const rows = await sql`
    SELECT experiment_id, max(stars)::int AS best_stars, count(*)::int AS attempts, bool_or(completed) AS completed, max(created_at) AS last_at
    FROM app_lab_attempts WHERE user_id = ${userId}
    GROUP BY experiment_id
  `;
  return {
    results: rows.map((r) => ({ experimentId: r.experiment_id, bestStars: r.best_stars, attempts: r.attempts, completed: Boolean(r.completed), lastAt: r.last_at })),
  };
}

async function readJson(request) {
  if (!isSameOrigin(request)) throw new HttpError(403, 'origin_not_allowed');
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) throw new HttpError(415, 'json_required');
  const text = await request.text();
  if (text.length > 32_768) throw new HttpError(413, 'request_too_large');
  try { return JSON.parse(text); } catch { throw new HttpError(400, 'invalid_json'); }
}

async function requireAccess(sql, request) {
  const user = await findSessionUser(sql, request);
  if (!user) throw new HttpError(401, 'unauthenticated');
  const access = accessState(user);
  if (!access.active) throw new HttpError(402, 'subscription_required');
  return { user, access };
}

async function handle(request, injectedSql, deps) {
  const path = new URL(request.url).pathname;
  const method = request.method.toUpperCase();
  const sql = injectedSql || getDatabase();
  if (path === '/api/lab/list' && method === 'GET') {
    const { user, access } = await requireAccess(sql, request);
    const quota = await labQuotas(sql, user, access);
    return json(200, {
      experiments: catalog.experiments.map((e) => ({ ...summary(e), quota: quota(e.id) })),
      free: { reagents: Object.keys(catalog.reagents).length, quota: quota(FREE_ID, true) },
    });
  }
  if (path === '/api/lab/open' && method === 'POST') {
    const { user, access } = await requireAccess(sql, request);
    const { id } = (await readJson(request)) || {};
    if (id !== FREE_ID && !experiments.has(id)) throw new HttpError(404, 'not_found');
    if (!(await openLab(sql, user, access, id, id === FREE_ID))) throw new HttpError(402, 'lab_limit');
    return json(200, {
      catalog: { ...catalog, experiments: catalog.experiments.map((e) => (e.id === id ? e : summary(e))) },
      quota: (await labQuotas(sql, user, access))(id, id === FREE_ID),
    });
  }
  if (path === '/api/lab/attempts') {
    const { user, access } = await requireAccess(sql, request);
    if (method === 'GET') return json(200, await listLabResults(sql, user.id));
    if (method === 'POST') {
      const parsed = parseLabAttempt(await readJson(request));
      if (!parsed) throw new HttpError(400, 'invalid_attempt');
      if (!(await wasOpened(sql, user, access, parsed.experiment.id))) throw new HttpError(402, 'lab_limit');
      return json(200, await saveLabAttempt(sql, user.id, parsed, deps));
    }
  }
  return json(404, { error: 'not_found' });
}

export async function handleLabRequest(request, sql, deps) {
  try {
    return await handle(request, sql, deps);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[lab] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
    return json(500, { error: 'internal_error' });
  }
}
