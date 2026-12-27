import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { hasTranslation, isPro, konspektCourses } from '../../src/data/konspekt/index.js';
import { curricula } from '../content/examGenerator.mjs';
import { DEMO_COUNT, DEMO_SUBJECTS, demoQuestions } from '../content/demo.mjs';
import { loadCourse } from '../content/lessons.mjs';
import { listMockVariants, mockFormat, reviewQueue, setAdminDecisions } from '../content/questionBank.mjs';
import { answerQuestion, loadBank, nextQuestion, publicPracticeQuestion, topicProgress } from '../content/practice.mjs';
import { readServerState, saveServerState } from './userState.mjs';
import { gradeSession, publicQuestion, finishPart, startSession, submitSession, TestError } from './testSessions.mjs';
import { getClientIp, isSameOrigin } from '../tutor/http.mjs';
import { canOpenProTopic } from '../../src/config/planLimits.js';
import { accessState, lockedCode, proCourseFor } from './access.mjs';
import { recordStudySafely } from './awards.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { findSessionUser } from './session.mjs';

// Pullik kontent (konspektlar, darslar, mashq testlari) faqat shu yerdan, obuna serverda tekshirilgandan keyin beriladi.
// To'g'ri javob va izoh brauzerga faqat test topshirilgandan keyin, natija bilan birga yuboriladi.

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });
}

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

async function readBody(request, schema) {
  if (!isSameOrigin(request)) throw new HttpError(403, 'origin_not_allowed');
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) throw new HttpError(415, 'json_required');
  const text = await request.text();
  if (text.length > 32_768) throw new HttpError(413, 'request_too_large');
  let raw;
  try { raw = JSON.parse(text); } catch { throw new HttpError(400, 'invalid_json'); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(400, 'invalid_input');
  return parsed.data;
}

// Bazadagi umumiy hisoblagich (auth_rate_limits) — Netlify funksiya nusxalari orasida ham ishlaydi.
async function rateLimit(sql, key, limit, windowMinutes) {
  const bucketKey = `content:${key}`;
  const [row] = await sql`
    INSERT INTO auth_rate_limits (bucket_key, window_started_at, hit_count) VALUES (${bucketKey}, now(), 1)
    ON CONFLICT (bucket_key) DO UPDATE SET
      window_started_at = CASE WHEN auth_rate_limits.window_started_at <= now() - (${windowMinutes} * interval '1 minute') THEN now() ELSE auth_rate_limits.window_started_at END,
      hit_count = CASE WHEN auth_rate_limits.window_started_at <= now() - (${windowMinutes} * interval '1 minute') THEN 1 ELSE auth_rate_limits.hit_count + 1 END
    RETURNING hit_count
  `;
  if (row.hit_count > limit) throw new HttpError(429, 'rate_limited');
}

const ipKey = (request) => createHash('sha256').update(getClientIp(request)).digest('hex').slice(0, 32);

async function requireUser(sql, request) {
  const user = await findSessionUser(sql, request);
  if (!user) throw new HttpError(401, 'unauthenticated');
  return user;
}

async function requireAccess(sql, request) {
  const user = await requireUser(sql, request);
  if (!accessState(user).active) throw new HttpError(402, 'subscription_required');
  return user;
}

// Konspekt kursidan test savollarining javobi va izohi olib tashlanadi: testlar faqat /api/tests/start orqali.
const stripQuestion = ({ text, topicId }) => ({ text, topicId });
export function publicCourse(course) {
  return {
    ...course,
    topics: course.topics.map((topic) => ({ ...topic, quiz: topic.quiz.map(stripQuestion) })),
    midterm: { ...course.midterm, questions: [] },
    final: { ...course.final, questions: [] },
  };
}

const startSchema = z.object({
  source: z.enum(['konspekt', 'exam', 'mock']),
  key: z.string().max(80).optional(),
  part: z.enum(['topic', 'midterm', 'final']).optional(),
  topicId: z.union([z.string().max(20), z.number().int()]).optional(),
  lang: z.string().max(5).optional(),
  subject: z.string().max(40).optional(),
  variant: z.string().max(40).optional(),
});
const answerItem = z.union([z.number().int().min(0).max(20), z.string().max(5000), z.null()]);
const testSubmitSchema = z.object({
  sessionId: z.string().uuid(),
  answers: z.record(z.string().regex(/^\d{1,3}$/), z.union([answerItem, z.array(answerItem).max(10)])).refine((a) => Object.keys(a).length <= 200),
});

const demoSchema = z.object({ subject: z.enum(DEMO_SUBJECTS), answers: z.array(z.number().int().min(0).max(5).nullable()).max(DEMO_COUNT) });

const practiceSchema = z.object({
  key: z.string().max(80),
  topicId: z.number().int(),
  lang: z.enum(['uz', 'ru', 'en']).default('uz'),
  answer: z.object({ id: z.string().uuid(), option: z.number().int().min(0).max(3) }).optional(),
});

const courseByKey = (key) => Object.values(konspektCourses).find((item) => item.key === key);
function practiceBank(key, lang) {
  const entry = courseByKey(key);
  const bank = isPro(entry) && entry.grade === 'toplam' ? loadBank(entry.dir, lang) : null;
  if (!bank) throw new HttpError(404, 'not_found');
  return bank;
}

// Mashq: javob (bo'lsa) baholanadi va shu mavzudan keyingi savol javobsiz qaytariladi.
async function practice(sql, user, { key, topicId, lang, answer }) {
  const topic = practiceBank(key, lang).find((item) => item.id === topicId);
  if (!topic) throw new HttpError(404, 'not_found');
  const access = accessState(user);
  if (!canOpenProTopic(access, key, topicId)) throw new HttpError(402, lockedCode(access));
  const stateKey = `practice:${key}`;
  const before = await readServerState(sql, user.id, stateKey) || { n: 0, u: {}, cur: null };
  let state = before;
  let result = null;
  if (answer && state.cur?.id === answer.id && state.cur.t === topicId) ({ state, result } = answerQuestion(state, topic, answer.option));
  state = nextQuestion(state, topic);
  if (state !== before && !(await saveServerState(sql, user.id, stateKey, before.cur?.id ?? null, state))) {
    // Parallel so'rov (ikki marta bosish, ikkinchi tab) oldinroq yozgan: saqlangan holat ko'rsatiladi.
    state = await readServerState(sql, user.id, stateKey);
    result = null;
  }
  if (result?.correct) await recordStudySafely(sql, user.id, 1);
  const current = state.cur?.t === topicId ? state : { ...state, cur: null };
  return { result, question: publicPracticeQuestion(current, topic), progress: topicProgress(state, topic) };
}

let reviewTableReady = null;
function ensureReviewTable(sql) {
  reviewTableReady ??= sql`
    CREATE TABLE IF NOT EXISTS question_reviews (
      question_id text PRIMARY KEY,
      status text NOT NULL CHECK (status IN ('approved', 'needs_review', 'rejected')),
      note text NOT NULL DEFAULT '',
      reviewer_id text REFERENCES app_users(id) ON DELETE SET NULL,
      reviewed_at timestamptz NOT NULL DEFAULT now()
    )
  `.catch((error) => { reviewTableReady = null; throw error; });
  return reviewTableReady;
}

// Admin qarorlari (question_reviews) — 60 soniyalik kesh bilan.
let decisionsLoadedAt = 0;
async function loadDecisions(sql) {
  if (Date.now() - decisionsLoadedAt < 60_000) return;
  decisionsLoadedAt = Date.now();
  try {
    setAdminDecisions(await sql`SELECT question_id, status FROM question_reviews`);
  } catch {
    // Jadval hali yaratilmagan bo'lsa audit holati ishlatiladi.
  }
}

const reportSchema = z.object({
  source: z.enum(['question', 'tutor']),
  questionId: z.string().trim().min(1).max(120),
  message: z.string().trim().max(1000).default(''),
  context: z.string().max(4000).default(''),
});
const subjectSchema = z.object({
  subject: z.string().trim().min(2).max(80),
  contact: z.string().trim().max(120).default(''),
  note: z.string().trim().max(500).default(''),
});

async function handle(request, injectedSql) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  // Ro'yxatdan o'tmagan mehmon uchun: doim bir xil 5 ta savol, natija hech qayerga yozilmaydi.
  if (path === '/api/tests/demo') {
    if (method === 'POST') {
      const { subject, answers } = await readBody(request, demoSchema);
      const { details, earned, max } = gradeSession(demoQuestions(subject).map((q) => ({ ...q, weights: null })), answers);
      return json(200, { details, earned, max });
    }
    if (method !== 'GET') return json(405, { error: 'method_not_allowed' });
    const questions = demoQuestions(url.searchParams.get('subject'));
    if (!questions.length) throw new HttpError(404, 'not_found');
    return json(200, { questions: questions.map(publicQuestion) });
  }
  const sql = injectedSql || getDatabase();

  if (path === '/api/tests/mock' && method === 'GET') {
    await requireAccess(sql, request);
    await loadDecisions(sql);
    const requested = url.searchParams.get('subject');
    const subject = mockFormat(requested) ? requested : 'matematika';
    return json(200, { subject, variants: listMockVariants(subject) });
  }
  if (path === '/api/tests/start' && method === 'POST') {
    const user = await requireUser(sql, request);
    const body = await readBody(request, startSchema);
    // Pro kursning ochiq mavzusini startSession tekshiradi; qolgan hamma testlar faol huquq talab qiladi.
    if (!(body.source === 'konspekt' && isPro(courseByKey(body.key))) && !accessState(user).active) throw new HttpError(402, 'subscription_required');
    await rateLimit(sql, `start:${user.id}`, 60, 60);
    await loadDecisions(sql);
    return json(200, await startSession(sql, user, body));
  }
  if (path === '/api/tests/submit' && method === 'POST') {
    const user = await requireUser(sql, request);
    const body = await readBody(request, testSubmitSchema);
    await rateLimit(sql, `submit:${user.id}`, 60, 60);
    return json(200, await submitSession(sql, user, body));
  }
  if (path === '/api/tests/part' && method === 'POST') {
    const user = await requireUser(sql, request);
    const body = await readBody(request, testSubmitSchema);
    await rateLimit(sql, `part:${user.id}`, 60, 60);
    return json(200, await finishPart(sql, user, body));
  }
  if (path === '/api/pro/practice' && method === 'GET') {
    const user = await requireUser(sql, request);
    const key = url.searchParams.get('key') || '';
    const bank = practiceBank(key);
    const state = await readServerState(sql, user.id, `practice:${key}`) || { u: {} };
    const access = accessState(user);
    return json(200, { topics: bank.map((topic) => ({ id: topic.id, locked: !canOpenProTopic(access, key, topic.id), ...topicProgress(state, topic) })) });
  }
  if (path === '/api/pro/practice' && method === 'POST') {
    const user = await requireUser(sql, request);
    const body = await readBody(request, practiceSchema);
    await rateLimit(sql, `practice:${user.id}`, 1000, 60);
    return json(200, await practice(sql, user, body));
  }
  if (path.startsWith('/api/content/') && method === 'GET') {
    const user = await requireUser(sql, request);
    const access = accessState(user);
    const param = (name) => url.searchParams.get(name) || '';
    const pro = path === '/api/content/konspekt' && isPro(courseByKey(param('key')));
    if (!pro && !access.active) throw new HttpError(402, 'subscription_required');
    if (path === '/api/content/konspekt') {
      const entry = courseByKey(param('key'));
      if (!entry) throw new HttpError(404, 'not_found');
      const course = loadCourse(entry, hasTranslation(entry, param('lang')) ? param('lang') : 'uz');
      return json(200, publicCourse(pro ? proCourseFor(access, entry.key, course) : course));
    }
    if (path === '/api/content/curriculum') {
      const grades = Object.hasOwn(curricula, param('subject')) ? curricula[param('subject')] : {};
      if (!Object.hasOwn(grades, param('grade'))) throw new HttpError(404, 'not_found');
      return json(200, grades[param('grade')]);
    }
    throw new HttpError(404, 'not_found');
  }
  if (path === '/api/reports' && method === 'POST') {
    const user = await requireUser(sql, request);
    const body = await readBody(request, reportSchema);
    await rateLimit(sql, `report:${user.id}`, 20, 60);
    const id = randomUUID();
    await sql`INSERT INTO question_reports (id, user_id, source, question_id, message, context) VALUES (${id}, ${user.id}, ${body.source}, ${body.questionId}, ${body.message}, ${body.context})`;
    return json(201, { ok: true, id });
  }
  if (path === '/api/subject-requests' && method === 'POST') {
    const body = await readBody(request, subjectSchema);
    await rateLimit(sql, `subject:${ipKey(request)}`, 5, 60);
    const user = await findSessionUser(sql, request).catch(() => null);
    await sql`INSERT INTO subject_requests (id, user_id, subject, contact, note) VALUES (${randomUUID()}, ${user?.id || null}, ${body.subject}, ${body.contact}, ${body.note})`;
    return json(201, { ok: true });
  }
  if (path === '/api/me/payments' && method === 'GET') {
    const user = await requireUser(sql, request);
    const payments = await sql`
      SELECT id, amount_som, status, admin_note, created_at, reviewed_at FROM premium_requests WHERE user_id = ${user.id}
      UNION ALL
      SELECT id, (amount_tiyin / 100)::int, CASE status WHEN 'paid' THEN 'approved' WHEN 'cancelled' THEN 'rejected' ELSE status END, provider, created_at, paid_at FROM payment_transactions WHERE user_id = ${user.id} AND provider <> 'manual'
      ORDER BY created_at DESC LIMIT 50
    `;
    return json(200, { access: accessState(user), payments });
  }
  // Savollarni tekshirish navbati: needs_review savollar o'quvchiga ko'rinmaydi, admin tasdiqlagach chiqadi.
  if (path === '/api/admin/questions' && (method === 'GET' || method === 'PATCH')) {
    const user = await requireUser(sql, request);
    if (user.role !== 'admin') throw new HttpError(403, 'forbidden');
    await ensureReviewTable(sql);
    if (method === 'PATCH') {
      const body = await readBody(request, z.object({ id: z.string().min(1).max(160), status: z.enum(['approved', 'needs_review', 'rejected']), note: z.string().max(500).default('') }));
      await sql`
        INSERT INTO question_reviews (question_id, status, note, reviewer_id) VALUES (${body.id}, ${body.status}, ${body.note}, ${user.id})
        ON CONFLICT (question_id) DO UPDATE SET status = EXCLUDED.status, note = EXCLUDED.note, reviewer_id = EXCLUDED.reviewer_id, reviewed_at = now()
      `;
      decisionsLoadedAt = 0;
      return json(200, { ok: true });
    }
    decisionsLoadedAt = 0;
    await loadDecisions(sql);
    return json(200, { questions: reviewQueue() });
  }
  if (path === '/api/admin/reports' && (method === 'GET' || method === 'PATCH')) {
    const user = await requireUser(sql, request);
    if (user.role !== 'admin') throw new HttpError(403, 'forbidden');
    if (method === 'PATCH') {
      const { id } = await readBody(request, z.object({ id: z.string().uuid() }));
      await sql`UPDATE question_reports SET status = 'resolved' WHERE id = ${id}`;
      return json(200, { ok: true });
    }
    const reports = await sql`
      SELECT r.id, r.source, r.question_id, r.message, r.context, r.status, r.created_at, u.email
      FROM question_reports r LEFT JOIN app_users u ON u.id = r.user_id ORDER BY r.created_at DESC LIMIT 100
    `;
    const subjects = await sql`SELECT id, subject, contact, note, created_at FROM subject_requests ORDER BY created_at DESC LIMIT 100`;
    return json(200, { reports, subjects });
  }
  return json(404, { error: 'not_found' });
}

export async function handleContentRequest(request, sql) {
  try {
    return await handle(request, sql);
  } catch (error) {
    if (error instanceof HttpError || error instanceof TestError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[content] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
    return json(500, { error: 'internal_error' });
  }
}
