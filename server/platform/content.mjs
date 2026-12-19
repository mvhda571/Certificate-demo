import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import mockQuestions from '../content/mathMockQuestions.json' with { type: 'json' };
import { examSubjects } from '../../src/data/examSubjects.js';
import { hasTranslation, konspektCourses } from '../../src/data/konspekt/index.js';
import { curricula, generateExam } from '../content/examGenerator.mjs';
import { loadCourse } from '../content/lessons.mjs';
import { getClientIp, isSameOrigin } from '../tutor/http.mjs';
import { accessState } from './access.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { findSessionUser } from './session.mjs';

// Pullik kontent (konspektlar, darslar, mashq testlari) faqat shu yerdan, obuna serverda tekshirilgandan keyin beriladi.
// To'g'ri javob va izoh brauzerga faqat test topshirilgandan keyin, natija bilan birga yuboriladi.

const verified = mockQuestions.filter((q) => !q.isSourceError && Number.isInteger(q.correctOption));
const variantOf = (q) => q.examId || q.variantId;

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

const publicQuestion = ({ id, question, options, questionImageUrl, questionImageAlt, topic }) => ({ id, question, options, questionImageUrl, questionImageAlt, topic });

export function listVariants() {
  const variants = new Map();
  for (const q of verified) {
    const id = variantOf(q);
    const entry = variants.get(id) || { id, label: q.examLabel || `Variant ${id}`, count: 0 };
    entry.count += 1;
    variants.set(id, entry);
  }
  return [...variants.values()];
}

export function variantQuestions(variantId) {
  return verified.filter((q) => variantOf(q) === variantId).map(publicQuestion);
}

// answers: { [questionId]: optionIndex }. Faqat shu variant savollari hisoblanadi.
export function gradeVariant(variantId, answers) {
  const questions = verified.filter((q) => variantOf(q) === variantId);
  const details = questions.map((q) => {
    const selectedOption = Number.isInteger(answers[q.id]) ? answers[q.id] : null;
    return { ...publicQuestion(q), selectedOption, correctOption: q.correctOption, explanation: q.explanation || '', correct: selectedOption === q.correctOption };
  });
  const correct = details.filter((d) => d.correct).length;
  return { variantId, total: questions.length, correct, wrong: questions.length - correct, percent: questions.length ? Math.round((correct / questions.length) * 100) : 0, details };
}

const submitSchema = z.object({
  variantId: z.string().min(1).max(40),
  answers: z.record(z.string().max(80), z.number().int().min(0).max(9)).refine((a) => Object.keys(a).length <= 200),
});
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
  const sql = injectedSql || getDatabase();

  if (path === '/api/tests/mock' && method === 'GET') {
    await requireAccess(sql, request);
    const variantId = url.searchParams.get('variant');
    if (!variantId) return json(200, { variants: listVariants() });
    if (!/^[\w-]{1,40}$/.test(variantId)) throw new HttpError(400, 'invalid_input');
    const questions = variantQuestions(variantId);
    return questions.length ? json(200, { variantId, questions }) : json(404, { error: 'not_found' });
  }
  if (path.startsWith('/api/content/') && method === 'GET') {
    await requireAccess(sql, request);
    const param = (name) => url.searchParams.get(name) || '';
    if (path === '/api/content/konspekt') {
      const entry = Object.values(konspektCourses).find((item) => item.key === param('key'));
      if (!entry) throw new HttpError(404, 'not_found');
      return json(200, loadCourse(entry, hasTranslation(entry, param('lang')) ? param('lang') : 'uz'));
    }
    if (path === '/api/content/curriculum') {
      const grades = Object.hasOwn(curricula, param('subject')) ? curricula[param('subject')] : {};
      if (!Object.hasOwn(grades, param('grade'))) throw new HttpError(404, 'not_found');
      return json(200, grades[param('grade')]);
    }
    if (path === '/api/content/exam' && examSubjects.some(({ id }) => id === param('subject'))) {
      return json(200, { questions: generateExam(param('subject')) });
    }
    throw new HttpError(404, 'not_found');
  }
  if (path === '/api/tests/mock/submit' && method === 'POST') {
    const user = await requireAccess(sql, request);
    const body = await readBody(request, submitSchema);
    await rateLimit(sql, `submit:${user.id}`, 30, 60);
    const result = gradeVariant(body.variantId, body.answers);
    if (!result.total) throw new HttpError(404, 'not_found');
    return json(200, result);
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
      SELECT id, (amount_tiyin / 100)::int, CASE status WHEN 'paid' THEN 'approved' WHEN 'cancelled' THEN 'rejected' ELSE status END, provider, created_at, paid_at FROM payment_transactions WHERE user_id = ${user.id}
      ORDER BY created_at DESC LIMIT 50
    `;
    return json(200, { access: accessState(user), payments });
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
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[content] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
    return json(500, { error: 'internal_error' });
  }
}
