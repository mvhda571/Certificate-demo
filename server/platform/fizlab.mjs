// Fizika 3D laboratoriyasi API. Katalog (zanjirlar, tajribalar, qurilmalar, topshiriqlar) shu yerdan beriladi.
// Natija serverda javoblar ro'yxatidan qayta hisoblanadi: brauzer yuborgan yulduzlar soniga ishonilmaydi.
// Urinishlar kimyo bilan bitta jadvalda (app_lab_attempts), experiment_id = 'fiz:<mavzu>'.
import { checkBuild, COMPS } from '../../src/fizlab/circuit.js';
import { checkSet } from '../../src/fizlab/formulas.js';
import catalog from '../content/fizikaLab.mjs';
import { isSameOrigin } from '../tutor/http.mjs';
import { accessState } from './access.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { ensureTable, LAB_XP_PER_STAR } from './lab.mjs';
import { recordStudySafely } from './awards.mjs';
import { awardXp, DailyXpLimitError, XP_PER_CORRECT } from './leaderboard.mjs';
import { labQuotas, openLab, wasOpened } from './labUsage.mjs';
import { findSessionUser } from './session.mjs';

export const MAX_ANSWERS = 200;
const MAX_BUILDS = 12; // zanjirni hisoblash og'ir: bitta so'rovda ko'pi bilan shuncha
const ID_PATTERN = /^[a-zA-Z0-9._:-]{1,100}$/;
const ANSWER_PATTERN = /^[a-zA-Z0-9_]{1,40}$/;
const topics = new Map(catalog.topics.map((t) => [t.id, t]));
// Ro'yxatda faqat karta ma'lumoti: qismlar, topshiriqlar va izohlar laboratoriya ochilganda keladi.
const summary = ({ id, title, desc, gradeLabel, type, free }) => ({ id, title, desc, gradeLabel, type, free });
export const fizId = (topicId) => `fiz:${topicId}`;

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

const orderKey = (task) => task.s.map((_, i) => i).join('');

// Zanjir va sozlash topshiriqlari serverda qayta hisoblanadi (brauzerdagi mexanizmning o'zi).
function isCorrect(topic, task, answer) {
  switch (task.t) {
    case 'find': return answer === task.part;
    case 'mcq': return answer === task.c;
    case 'num': return typeof answer === 'number' && Math.abs(answer - task.v) <= task.tol + 1e-9;
    case 'order': return answer === orderKey(task);
    case 'build': return typeof answer === 'object' && Array.isArray(answer.w) && checkBuild(topic, task.goal, answer);
    case 'set': return typeof answer === 'object' && !answer.w && checkSet(topic, task.goal, answer);
    default: return false;
  }
}

// Javoblar tartib bilan o'ynaladi: to'g'ri javob keyingi topshiriqqa o'tkazadi, noto'g'risi xato sanaladi.
// null — ro'yxat mavzu tartibiga mos emas (masalan, hali ochilmagan topshiriqqa javob).
export function scoreFizAttempt(topic, answers) {
  let index = 0;
  let mistakes = 0;
  for (const { i, a } of answers) {
    if (index >= topic.tasks.length) break;
    if (i !== index) return null;
    if (isCorrect(topic, topic.tasks[index], a)) index++;
    else mistakes++;
  }
  const completed = index === topic.tasks.length;
  const stars = !completed ? 0 : mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
  return { completed, stars, mistakes, solved: index };
}

// Javob: son, qisqa matn, { w: [[klemma, klemma]], st } (zanjir) yoki { param: son } (tajriba).
function parseAnswer(topic, a) {
  if (typeof a === 'number') return Number.isFinite(a) && Math.abs(a) < 1e9 ? a : null;
  if (typeof a === 'string') return ANSWER_PATTERN.test(a) ? a : null;
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  if (topic.type === 'circuit') {
    const terms = new Set(topic.kit.flatMap((c) => COMPS[c.k].t.map((t) => `${c.id}.${t}`)));
    if (!Array.isArray(a.w) || a.w.length > 60 || !a.w.every((w) => Array.isArray(w) && w.length === 2 && w[0] !== w[1] && w.every((k) => terms.has(k)))) return null;
    const st = {};
    for (const [k, v] of Object.entries(a.st || {}).slice(0, 40)) {
      const comp = topic.kit.find((c) => c.id === k || `${c.id}_trip` === k);
      if (!comp || !Number.isFinite(v)) return null;
      st[k] = comp.k === 'rheo' ? Math.max(0.1, Math.min(COMPS.rheo.d.R, v)) : v ? 1 : 0;
    }
    return { w: a.w, st };
  }
  const p = {};
  for (const q of topic.params || []) { if (!Number.isFinite(a[q.id])) return null; p[q.id] = a[q.id]; }
  return p;
}

export function parseFizAttempt(body) {
  if (!body || typeof body !== 'object') return null;
  const clientId = String(body.clientId ?? '');
  const topic = topics.get(String(body.topicId ?? ''));
  if (!ID_PATTERN.test(clientId) || !topic || topic.free || !Array.isArray(body.answers) || body.answers.length > MAX_ANSWERS) return null;
  const answers = [];
  let builds = 0;
  for (const item of body.answers) {
    const i = item?.i;
    if (!Number.isInteger(i) || i < 0 || i >= topic.tasks.length) return null;
    const a = parseAnswer(topic, item?.a);
    if (a === null) return null;
    if (typeof a === 'object' && a.w && ++builds > MAX_BUILDS) return null;
    answers.push({ i, a });
  }
  const duration = Number(body.durationSec);
  return { clientId, topic, answers, durationSec: Number.isInteger(duration) && duration >= 0 && duration <= 86_400 ? duration : null };
}

async function bestStars(sql, userId, experimentId) {
  const [row] = await sql`SELECT COALESCE(max(stars), 0)::int AS best FROM app_lab_attempts WHERE user_id = ${userId} AND experiment_id = ${experimentId}`;
  return row?.best || 0;
}

export async function saveFizAttempt(sql, userId, parsed, { award = awardXp, study = recordStudySafely } = {}) {
  const result = scoreFizAttempt(parsed.topic, parsed.answers);
  if (!result) throw new HttpError(400, 'invalid_attempt');
  await ensureTable(sql);
  const experimentId = fizId(parsed.topic.id);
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
        eventId: `fizlab:${parsed.topic.id}:s${star}`, type: 'test', xp: LAB_XP_PER_STAR,
        subjectId: 'fizika-lab', lessonId: parsed.topic.id, lessonTitle: `Fizlogiya lab: ${parsed.topic.title} · ${star}★`,
      });
      xpAwarded += reward?.awarded || 0;
    } catch (error) {
      if (!(error instanceof DailyXpLimitError)) throw error;
    }
  }
  if (xpAwarded) await study(sql, userId, xpAwarded / XP_PER_CORRECT);
  return { completed: result.completed, stars: result.stars, mistakes: result.mistakes, xpAwarded, bestStars: Math.max(previous, result.stars) };
}

export async function listFizResults(sql, userId) {
  await ensureTable(sql);
  const rows = await sql`
    SELECT experiment_id, max(stars)::int AS best_stars, count(*)::int AS attempts, bool_or(completed) AS completed, max(created_at) AS last_at
    FROM app_lab_attempts WHERE user_id = ${userId} AND experiment_id LIKE 'fiz:%'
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
  if (path === '/api/fizlab/list' && method === 'GET') {
    const { user, access } = await requireAccess(sql, request);
    const quota = await labQuotas(sql, user, access);
    return json(200, { topics: catalog.topics.map((t) => ({ ...summary(t), quota: quota(fizId(t.id), t.free) })) });
  }
  if (path === '/api/fizlab/open' && method === 'POST') {
    const { user, access } = await requireAccess(sql, request);
    const topic = topics.get((await readJson(request))?.id);
    if (!topic) throw new HttpError(404, 'not_found');
    if (!(await openLab(sql, user, access, fizId(topic.id), topic.free))) throw new HttpError(402, 'lab_limit');
    return json(200, {
      topic,
      nextId: catalog.topics[catalog.topics.indexOf(topic) + 1]?.id || null,
      quota: (await labQuotas(sql, user, access))(fizId(topic.id), topic.free),
    });
  }
  if (path === '/api/fizlab/attempts') {
    const { user, access } = await requireAccess(sql, request);
    if (method === 'GET') return json(200, await listFizResults(sql, user.id));
    if (method === 'POST') {
      const parsed = parseFizAttempt(await readJson(request));
      if (!parsed) throw new HttpError(400, 'invalid_attempt');
      if (!(await wasOpened(sql, user, access, fizId(parsed.topic.id)))) throw new HttpError(402, 'lab_limit');
      return json(200, await saveFizAttempt(sql, user.id, parsed, deps));
    }
  }
  return json(404, { error: 'not_found' });
}

export async function handleFizLabRequest(request, sql, deps) {
  try {
    return await handle(request, sql, deps);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[fizlab] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
    return json(500, { error: 'internal_error' });
  }
}
