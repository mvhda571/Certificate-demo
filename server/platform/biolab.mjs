// Biologiya 3D laboratoriyasi API. Katalog (mavzular, qismlar, topshiriqlar) shu yerdan beriladi.
// Natija serverda javoblar ro'yxatidan qayta hisoblanadi: brauzer yuborgan yulduzlar soniga ishonilmaydi.
// Urinishlar kimyo bilan bitta jadvalda (app_lab_attempts), experiment_id = 'bio:<mavzu>'.
import catalog from '../content/biologiyaLab.json' with { type: 'json' };
import { isSameOrigin } from '../tutor/http.mjs';
import { accessState } from './access.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { ensureTable, LAB_XP_PER_STAR } from './lab.mjs';
import { recordStudySafely } from './awards.mjs';
import { awardXp, DailyXpLimitError, XP_PER_CORRECT } from './leaderboard.mjs';
import { labQuotas, openLab, wasOpened } from './labUsage.mjs';
import { findSessionUser } from './session.mjs';

export const MAX_ANSWERS = 200;
const ID_PATTERN = /^[a-zA-Z0-9._:-]{1,100}$/;
const ANSWER_PATTERN = /^[a-zA-Z0-9_]{1,40}$/;
const topics = new Map(catalog.topics.map((t) => [t.id, t]));
// Ro'yxatda faqat karta ma'lumoti: qismlar, topshiriqlar va izohlar laboratoriya ochilganda keladi.
const summary = ({ id, title, desc, gradeLabel, group }) => ({ id, title, desc, gradeLabel, group });
export const bioId = (topicId) => `bio:${topicId}`;

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

const isCorrect = (task, answer) => (task.t === 'find' ? answer === task.part
  : task.t === 'mcq' ? answer === task.c
  : task.t === 'check' ? answer === 'ok' : false);

// Javoblar tartib bilan o'ynaladi: to'g'ri javob keyingi topshiriqqa o'tkazadi, noto'g'risi xato sanaladi.
// null — ro'yxat mavzu tartibiga mos emas (masalan, hali ochilmagan topshiriqqa javob).
export function scoreBioAttempt(topic, answers) {
  let index = 0;
  let mistakes = 0;
  for (const { i, a } of answers) {
    if (index >= topic.tasks.length) break;
    if (i !== index) return null;
    if (isCorrect(topic.tasks[index], a)) index++;
    else mistakes++;
  }
  const completed = index === topic.tasks.length;
  const stars = !completed ? 0 : mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
  return { completed, stars, mistakes, solved: index };
}

export function parseBioAttempt(body) {
  if (!body || typeof body !== 'object') return null;
  const clientId = String(body.clientId ?? '');
  const topic = topics.get(String(body.topicId ?? ''));
  if (!ID_PATTERN.test(clientId) || !topic || !Array.isArray(body.answers) || body.answers.length > MAX_ANSWERS) return null;
  const answers = [];
  for (const item of body.answers) {
    const i = item?.i;
    const a = item?.a;
    if (!Number.isInteger(i) || i < 0 || i >= topic.tasks.length) return null;
    if (Number.isInteger(a) ? a < 0 || a > 9 : !(typeof a === 'string' && ANSWER_PATTERN.test(a))) return null;
    answers.push({ i, a });
  }
  const duration = Number(body.durationSec);
  return { clientId, topic, answers, durationSec: Number.isInteger(duration) && duration >= 0 && duration <= 86_400 ? duration : null };
}

async function bestStars(sql, userId, experimentId) {
  const [row] = await sql`SELECT COALESCE(max(stars), 0)::int AS best FROM app_lab_attempts WHERE user_id = ${userId} AND experiment_id = ${experimentId}`;
  return row?.best || 0;
}

export async function saveBioAttempt(sql, userId, parsed, { award = awardXp, study = recordStudySafely } = {}) {
  const result = scoreBioAttempt(parsed.topic, parsed.answers);
  if (!result) throw new HttpError(400, 'invalid_attempt');
  await ensureTable(sql);
  const experimentId = bioId(parsed.topic.id);
  const previous = await bestStars(sql, userId, experimentId);
  await sql`
    INSERT INTO app_lab_attempts (user_id, client_id, experiment_id, stars, completed, mistakes, actions, duration_sec)
    VALUES (${userId}, ${parsed.clientId}, ${experimentId}, ${result.stars}, ${result.completed},
      ${JSON.stringify([result.mistakes])}::jsonb, ${JSON.stringify(parsed.answers)}::jsonb, ${parsed.durationSec})
    ON CONFLICT (user_id, client_id) DO NOTHING
  `;
  let xpAwarded = 0;
  for (let star = 1; star <= result.stars; star++) {
    try {
      const reward = await award(sql, userId, {
        eventId: `biolab:${parsed.topic.id}:s${star}`, type: 'test', xp: LAB_XP_PER_STAR,
        subjectId: 'biologiya-lab', lessonId: parsed.topic.id, lessonTitle: `Biologiya lab: ${parsed.topic.title} · ${star}★`,
      });
      xpAwarded += reward?.awarded || 0;
    } catch (error) {
      if (!(error instanceof DailyXpLimitError)) throw error;
    }
  }
  if (xpAwarded) await study(sql, userId, xpAwarded / XP_PER_CORRECT);
  return { completed: result.completed, stars: result.stars, mistakes: result.mistakes, xpAwarded, bestStars: Math.max(previous, result.stars) };
}

export async function listBioResults(sql, userId) {
  await ensureTable(sql);
  const rows = await sql`
    SELECT experiment_id, max(stars)::int AS best_stars, count(*)::int AS attempts, bool_or(completed) AS completed, max(created_at) AS last_at
    FROM app_lab_attempts WHERE user_id = ${userId} AND experiment_id LIKE 'bio:%'
    GROUP BY experiment_id
  `;
  return {
    results: rows.map((r) => ({ topicId: r.experiment_id.slice(4), bestStars: r.best_stars, attempts: r.attempts, completed: Boolean(r.completed), lastAt: r.last_at })),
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
  if (path === '/api/biolab/list' && method === 'GET') {
    const { user, access } = await requireAccess(sql, request);
    const quota = await labQuotas(sql, user, access);
    return json(200, { topics: catalog.topics.map((t) => ({ ...summary(t), quota: quota(bioId(t.id), t.free) })) });
  }
  if (path === '/api/biolab/open' && method === 'POST') {
    const { user, access } = await requireAccess(sql, request);
    const topic = topics.get((await readJson(request))?.id);
    if (!topic) throw new HttpError(404, 'not_found');
    if (!(await openLab(sql, user, access, bioId(topic.id), topic.free))) throw new HttpError(402, 'lab_limit');
    return json(200, {
      topic,
      nextId: catalog.topics[catalog.topics.indexOf(topic) + 1]?.id || null,
      quota: (await labQuotas(sql, user, access))(bioId(topic.id), topic.free),
    });
  }
  if (path === '/api/biolab/attempts') {
    const { user, access } = await requireAccess(sql, request);
    if (method === 'GET') return json(200, await listBioResults(sql, user.id));
    if (method === 'POST') {
      const parsed = parseBioAttempt(await readJson(request));
      if (!parsed) throw new HttpError(400, 'invalid_attempt');
      if (!(await wasOpened(sql, user, access, bioId(parsed.topic.id)))) throw new HttpError(402, 'lab_limit');
      return json(200, await saveBioAttempt(sql, user.id, parsed, deps));
    }
  }
  return json(404, { error: 'not_found' });
}

export async function handleBioLabRequest(request, sql, deps) {
  try {
    return await handle(request, sql, deps);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[biolab] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
    return json(500, { error: 'internal_error' });
  }
}
