// Testlarni serverda tuzish va baholash.
// 1) POST /api/tests/start  { testId }            → server savollarni tanlaydi, javoblar kalitini bazada saqlaydi,
//                                                   brauzerga faqat savol va variantlarni qaytaradi.
// 2) POST /api/tests/submit { sessionId, answers } → server javoblarni kalit bilan solishtiradi, foiz va XP'ni
//                                                   o'zi hisoblaydi. Brauzer yuborgan foizga endi ishonilmaydi.
// Savollar banki (server/platform/examBank.json) `npm run catalog:rewards` bilan yaratiladi va brauzerga kirmaydi.
import { randomInt, randomUUID } from 'node:crypto';
import examBank from './examBank.json' with { type: 'json' };
import { isSameOrigin } from '../tutor/http.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { awardXp, DailyXpLimitError } from './leaderboard.mjs';
import { rewardReferral } from './referrals.mjs';
import { findSessionUser } from './session.mjs';

const UZBMB_PREFIX = 'math-uzbmb-';
const PLATFORM_EXAM_SIZE = 20;
const PLATFORM_EXAM_MINUTES = 180; // Platforma testida taymer yo'q: sessiya 3 soat ochiq turadi.
const SUBMIT_GRACE_MINUTES = 15; // Internet sekin bo'lsa ham taymer tugagandan keyin topshirish ulgursin.
const STARTS_PER_HOUR = 40;

const subjects = new Map(examBank.subjects.map((subject) => [subject.id, subject]));
const uzbmbByVariant = new Map();
for (const question of examBank.uzbmb) {
  if (!uzbmbByVariant.has(question.variant)) uzbmbByVariant.set(question.variant, []);
  uzbmbByVariant.get(question.variant).push(question);
}

export class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function readJson(request, maxChars = 16_384) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) throw new HttpError(415, 'json_required');
  const text = await request.text();
  if (text.length > maxChars) throw new HttpError(413, 'request_too_large');
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('not an object');
    return body;
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
}

// crypto.randomInt — brauzerdagi Math.random'dan farqli, natijani oldindan taxmin qilib bo'lmaydi.
export function shuffle(values, random = randomInt) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = random(index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

// UZBMB variantidagi savollar bilan bir xil davomiylik (MockTestPage'dagi jadval).
export function durationForQuestionCount(count) {
  if (count <= 10) return 20 * 60;
  if (count <= 15) return 30 * 60;
  if (count <= 20) return 45 * 60;
  return 90 * 60;
}

function platformDifficulties(total) {
  const easy = Math.round(total * 0.2);
  const medium = Math.round(total * 0.5);
  return shuffle([...Array(easy).fill('easy'), ...Array(medium).fill('medium'), ...Array(total - easy - medium).fill('hard')]);
}

const prompts = {
  easy: (lesson) => `${lesson.grade}-sinf, “${lesson.title}” mavzusiga tegishli asosiy qoida yoki faktni toping.`,
  medium: (lesson) => `“${lesson.title}” mavzusini amalda to‘g‘ri qo‘llaydigan xulosani belgilang.`,
  hard: (lesson) => `${lesson.grade}-sinfdagi “${lesson.title}” mavzusini boshqa o‘tilgan mavzular bilan bog‘lab, eng asosli javobni aniqlang.`,
};

// Avvalgi brauzerdagi generateExam bilan bir xil test: 20% oson, 50% o'rta, 30% qiyin savol.
// Har bir savol: { public: brauzerga ketadigan qism, key: faqat bazada qoladigan to'g'ri javob }.
export function buildPlatformExam(subjectId, total = PLATFORM_EXAM_SIZE) {
  const difficulties = platformDifficulties(total);
  if (subjectId === 'tarix') {
    return shuffle(examBank.history).slice(0, total).map((question, index) => {
      const options = shuffle(question.options);
      const correctOption = options.indexOf(question.options[question.answer]);
      return {
        public: { id: `q${index + 1}`, text: question.text, options, difficulty: difficulties[index], topic: question.topic, grade: question.grade },
        key: { id: `q${index + 1}`, correctOption, explanation: question.explanation },
      };
    });
  }
  const lessons = examBank.pools[subjectId] || [];
  return shuffle(lessons).slice(0, total).map((lesson, index) => {
    const distractors = shuffle(lessons.filter((item) => item !== lesson && item.fact !== lesson.fact).map((item) => item.fact)).slice(0, 3);
    const options = shuffle([lesson.fact, ...distractors]);
    const difficulty = difficulties[index];
    return {
      public: { id: `q${index + 1}`, text: prompts[difficulty](lesson), options, difficulty, topic: lesson.title, grade: lesson.grade },
      key: { id: `q${index + 1}`, correctOption: options.indexOf(lesson.fact), explanation: `${lesson.fact} Bu javob darsdagi asosiy qoida yoki faktga bevosita mos keladi.` },
    };
  });
}

export function buildUzbmbExam(variant) {
  return (uzbmbByVariant.get(variant) || []).map((question, index) => ({
    public: {
      id: question.id,
      number: index + 1,
      question: question.question,
      options: question.options,
      topic: question.topic,
      questionImageUrl: question.questionImageUrl,
      questionImageAlt: question.questionImageAlt,
    },
    key: { id: question.id, correctOption: question.correctOption, explanation: question.explanation },
  }));
}

// testId → { title, kind, questions, seconds } yoki null (noma'lum test).
export function buildExam(testId) {
  if (typeof testId !== 'string' || testId.length > 80) return null;
  if (subjects.has(testId)) {
    const questions = buildPlatformExam(testId);
    if (!questions.length) return null;
    return { title: `${subjects.get(testId).title} Mock Exam`, kind: 'mock', questions, seconds: PLATFORM_EXAM_MINUTES * 60, timed: false };
  }
  if (testId.startsWith(UZBMB_PREFIX)) {
    const variant = testId.slice(UZBMB_PREFIX.length);
    const questions = buildUzbmbExam(variant);
    if (!questions.length) return null;
    const label = uzbmbByVariant.get(variant)[0]?.examLabel;
    return { title: label ? `Matematika UZBMB · ${label}` : `Matematika UZBMB ${variant}`, kind: 'mock', questions, seconds: durationForQuestionCount(questions.length), timed: true };
  }
  return null;
}

// Javoblar { [savolId]: variantIndeksi }. Noma'lum savol yoki noto'g'ri indeks javob berilmagan deb olinadi.
export function scoreAnswers(answerKey, rawAnswers) {
  const answers = rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers) ? rawAnswers : {};
  const results = answerKey.map((item) => {
    const value = answers[item.id];
    const selectedOption = Number.isInteger(value) && value >= 0 && value < 10 ? value : null;
    return { id: item.id, selectedOption, correctOption: item.correctOption, correct: selectedOption === item.correctOption, explanation: item.explanation || '' };
  });
  const correct = results.filter((item) => item.correct).length;
  const percent = answerKey.length ? Math.round((correct / answerKey.length) * 100) : 0;
  return { results, correct, total: answerKey.length, percent };
}

async function startTest(request, sql, user) {
  const body = await readJson(request);
  const exam = buildExam(String(body.testId ?? ''));
  if (!exam) throw new HttpError(400, 'unknown_test');

  const [recent] = await sql`
    SELECT count(*)::int AS total FROM app_test_sessions
    WHERE user_id = ${user.id} AND created_at > now() - interval '1 hour'
  `;
  if ((recent?.total || 0) >= STARTS_PER_HOUR) throw new HttpError(429, 'rate_limited');
  // Topshirilmay qolgan eski sessiyalar bir kundan keyin o'chiriladi.
  await sql`DELETE FROM app_test_sessions WHERE submitted_at IS NULL AND expires_at < now() - interval '1 day'`;

  const sessionId = randomUUID();
  const answerKey = exam.questions.map((question) => question.key);
  const [session] = await sql`
    INSERT INTO app_test_sessions (id, user_id, test_id, kind, title, answer_key, question_count, expires_at)
    VALUES (${sessionId}, ${user.id}, ${String(body.testId)}, ${exam.kind}, ${exam.title}, ${JSON.stringify(answerKey)}::jsonb,
      ${answerKey.length}, now() + ${exam.seconds + SUBMIT_GRACE_MINUTES * 60} * interval '1 second')
    RETURNING id, expires_at
  `;
  return json(201, {
    sessionId: session.id,
    testId: String(body.testId),
    title: exam.title,
    seconds: exam.timed ? exam.seconds : null,
    questions: exam.questions.map((question) => question.public),
  });
}

async function submitTest(request, sql, user) {
  const body = await readJson(request);
  const sessionId = String(body.sessionId || '');
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) throw new HttpError(400, 'invalid_session');

  const [session] = await sql`
    SELECT id, test_id, kind, title, answer_key, submitted_at, expires_at > now() AS open
    FROM app_test_sessions
    WHERE id = ${sessionId} AND user_id = ${user.id}
  `;
  if (!session) throw new HttpError(404, 'session_not_found');
  if (session.submitted_at) throw new HttpError(409, 'already_submitted');
  if (!session.open) throw new HttpError(410, 'session_expired');

  const answerKey = typeof session.answer_key === 'string' ? JSON.parse(session.answer_key) : session.answer_key;
  const score = scoreAnswers(answerKey, body.answers);
  const answers = Object.fromEntries(score.results.filter((item) => item.selectedOption !== null).map((item) => [item.id, item.selectedOption]));

  // submitted_at IS NULL sharti: ikki marta bir vaqtda yuborilsa ham faqat bittasi o'tadi.
  const [saved] = await sql`
    UPDATE app_test_sessions
    SET submitted_at = now(), answers = ${JSON.stringify(answers)}::jsonb, correct_count = ${score.correct}, percent = ${score.percent}
    WHERE id = ${session.id} AND user_id = ${user.id} AND submitted_at IS NULL AND expires_at > now()
    RETURNING id
  `;
  if (!saved) throw new HttpError(409, 'already_submitted');

  // XP oldingi qoida bo'yicha: bitta test uchun faqat birinchi urinish, kuniga 1000 XP gacha.
  let reward;
  try {
    reward = await awardXp(sql, user.id, {
      eventId: `test:${session.test_id}:${session.kind}`,
      type: 'test',
      xp: score.percent * 10,
      subjectId: session.test_id,
      lessonId: null,
      lessonTitle: `${String(session.title).slice(0, 140)} · ${score.percent}%`,
    });
  } catch (error) {
    if (!(error instanceof DailyXpLimitError)) throw error;
    reward = { awarded: 0, limited: true };
  }
  // Taklif bilan kelgan o'quvchining birinchi XP'li testi ham taklif bonusini ochadi.
  const referralBonusDays = Number(reward.awarded) > 0 ? await rewardReferral(sql, user.id) : 0;

  return json(200, {
    correct: score.correct,
    total: score.total,
    percent: score.percent,
    results: score.results,
    reward: {
      awarded: Number(reward.awarded) || 0,
      xp: reward.xp === undefined ? undefined : Number(reward.xp) || 0,
      streak: reward.streak === undefined ? undefined : Number(reward.streak) || 0,
      lastStudyDate: reward.lastStudyDate ?? reward.last_study_date ?? null,
      limited: Boolean(reward.limited),
      referralBonusDays,
    },
  });
}

const routes = { '/api/tests/start': startTest, '/api/tests/submit': submitTest };

// deps.sql — testlarda soxta baza uzatish uchun.
export async function handleTestsRequest(request, deps = {}) {
  try {
    const path = new URL(request.url).pathname;
    const handler = routes[path];
    if (!handler) return json(404, { error: 'not_found' });
    if (request.method.toUpperCase() !== 'POST') return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405, headers: { Allow: 'POST', 'Content-Type': 'application/json' } });
    if (!isSameOrigin(request)) throw new HttpError(403, 'origin_not_allowed');
    const sql = deps.sql || getDatabase();
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    return await handler(request, sql, user);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[tests] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/[^\s"'<>)]*/gi, '[database URL redacted]'));
    return json(500, { error: 'internal_error' });
  }
}
