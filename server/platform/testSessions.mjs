// Server test sessiyasi: savollar serverda tanlanadi va saqlanadi, brauzerga javob/izohsiz yuboriladi.
// Baholash, ball, XP va vaqt (deadline) faqat serverda; izoh va to'g'ri javob test yakunlangach qaytadi.
import { randomUUID } from 'node:crypto';
import { isPro, konspektCourses } from '../../src/data/konspekt/index.js';
import { answerText, selectedText } from '../../src/utils/examResult.js';
import { buildQuestionSet } from '../../src/utils/quizGenerator.js';
import { generateExam } from '../content/examGenerator.mjs';
import { loadCourse } from '../content/lessons.mjs';
import { mockVariantQuestions, isVisible, mockFormat } from '../content/questionBank.mjs';
import { canOpenProTopic } from '../../src/config/planLimits.js';
import { accessState, lockedCode, proCourseFor } from './access.mjs';
import { ensureTable as ensureAttemptsTable, insertAttempt, isGatedCourse, PASS_PERCENT } from './attempts.mjs';
import { evalAnswer } from './mathAnswer.mjs';
import { recordStudySafely } from './awards.mjs';
import { awardXp, XP_PER_CORRECT } from './leaderboard.mjs';

export { XP_PER_CORRECT };
// Tarmoq kechikishi uchun: deadline'dan keyin shuncha soniya ichida kelgan javoblar qabul qilinadi.
export const SUBMIT_GRACE_SECONDS = 90;
const TOPIC_SIZE = 15;
const EXAM_SIZES = { midterm: 20, final: 30 };
// Konspekt mavzu/oraliq/yakuniy testlari rasmiy imtihon emas — sayt o'z vaqtini beradi.
const DURATIONS = { topic: 20 * 60, midterm: 30 * 60, final: 45 * 60, exam: 40 * 60 };

export class TestError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

let tableReady = null;
function ensureTable(sql) {
  tableReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS app_test_sessions (
        id text PRIMARY KEY,
        user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        test_id text NOT NULL,
        kind text NOT NULL,
        topic_id text,
        title text NOT NULL DEFAULT '',
        questions jsonb NOT NULL,
        started_at timestamptz NOT NULL DEFAULT now(),
        deadline_at timestamptz NOT NULL,
        submitted_at timestamptz,
        result jsonb
      )
    `;
    // Ikki qismli imtihon: 1-qism yakunlangach javoblari shu yerda qulflanadi.
    await sql`ALTER TABLE app_test_sessions ADD COLUMN IF NOT EXISTS part_answers jsonb`;
    // Essening AI tekshiruvi (server/tutor/essay.mjs): qayta bosilganda AI yana chaqirilmaydi.
    await sql`ALTER TABLE app_test_sessions ADD COLUMN IF NOT EXISTS essay_check jsonb`;
    await sql`CREATE INDEX IF NOT EXISTS app_test_sessions_user_idx ON app_test_sessions (user_id, started_at DESC)`;
  })().catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

const lang = (value) => (['uz', 'ru', 'en'].includes(value) ? value : 'uz');

// Konspekt savollariga barqaror id: tekshiruv holati (needs_review) shu id bo'yicha.
const authoredWithIds = (entry, list, prefix) => list.map((question, index) => ({ ...question, id: `${entry.key}:${prefix}:${index}` }));

function konspektQuestions(body, access) {
  const entry = Object.values(konspektCourses).find((item) => item.key === body.key);
  if (!entry) throw new TestError(404, 'not_found');
  // Pro: oraliq va yakuniy test ham yopiq mavzulardan tuziladi, shuning uchun faqat butun kurs ochiq bo'lsa beriladi.
  if (isPro(entry) && !canOpenProTopic(access, entry.key, body.part === 'topic' ? body.topicId : null)) throw new TestError(402, lockedCode(access));
  const loaded = loadCourse(entry, lang(body.lang));
  const course = isPro(entry) ? proCourseFor(access, entry.key, loaded) : loaded;
  const visible = (list) => list.filter((question) => isVisible(question.id));
  // Rasmiy qonun matni har doim o'zbekcha; karta va testlar bir xil moddani so'raydi, shuning uchun javob takrorlanmaydi.
  const options = { allTopics: course.topics, lang: entry.official ? 'uz' : lang(body.lang), uniqueAnswers: entry.official };
  if (body.part === 'topic') {
    const topic = course.topics.find((item) => String(item.id) === String(body.topicId));
    if (!topic) throw new TestError(404, 'not_found');
    const authored = visible(authoredWithIds(entry, topic.quiz, `q${topic.id}`));
    return {
      testId: entry.key, kind: 'topic', topicId: String(topic.id), title: `${topic.id}. ${topic.title}`, duration: DURATIONS.topic,
      questions: buildQuestionSet({ ...options, topics: [topic], authored, size: TOPIC_SIZE }),
    };
  }
  if (body.part !== 'midterm' && body.part !== 'final') throw new TestError(400, 'invalid_input');
  const exam = course[body.part];
  const covered = course.topics.slice(0, exam.lastTopic);
  const authored = visible([
    ...authoredWithIds(entry, exam.questions, body.part),
    ...covered.flatMap((topic) => authoredWithIds(entry, topic.quiz, `q${topic.id}`)),
  ]);
  return {
    testId: `${entry.key}-${body.part}`, kind: body.part, topicId: null, title: exam.title, duration: DURATIONS[body.part],
    questions: buildQuestionSet({ ...options, topics: covered, authored, size: EXAM_SIZES[body.part] }),
  };
}

function examQuestions(body) {
  const questions = generateExam(body.subject).filter((question) => !question.id || isVisible(question.id));
  if (!questions.length) throw new TestError(404, 'not_found');
  return { testId: body.subject, kind: 'mock', topicId: null, title: `${body.subject} sinov testi`, duration: DURATIONS.exam, questions };
}

function mockQuestions(body) {
  const subject = body.subject || 'matematika';
  const format = mockFormat(subject);
  const questions = format ? mockVariantQuestions(body.variant, subject) : [];
  if (!questions.length) throw new TestError(404, 'not_found');
  return { testId: `mock-${subject}-${body.variant}`, kind: 'mock', topicId: null, title: `${format.title} · ${body.variant}`, duration: format.minutes * 60, questions, format: subject };
}

// Faqat ko'rsatish uchun kerakli maydonlar — javob, izoh, manba brauzerga ketmaydi.
export function publicQuestion(question, index) {
  const type = question.type || 'single';
  const base = { index, id: question.id ? String(question.id) : null, type, text: question.text, topic: question.topic || null, image: question.image || null, imageAlt: question.imageAlt || null };
  // Milliy sertifikat variantlari: rasmiy topshiriq raqami, bo'lim va 33–35 uchun umumiy shart.
  if (question.number) Object.assign(base, { number: question.number, section: question.section, stem: question.stem || null, weights: question.weights });
  if (type === 'single') return { ...base, options: question.options };
  if (type === 'matching') return { ...base, prompts: question.prompts, options: question.options };
  if (question.hint) base.hint = question.hint;
  return { ...base, parts: question.parts?.map((part) => ({ label: part.label, text: part.text })) || null };
}

// Apostrof turlari (o‘, oʻ, o', o’) bir xil sanaladi; oxiridagi nuqta va qo'shtirnoq e'tiborga olinmaydi.
const normalizeOpen = (value) => String(value ?? '').trim().toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/[\s°«»“”"]+/g, '').replace(/[.,;!]+$/, '').replace(/,/g, '.').replace(/[−–]/g, '-');
export function openMatches(given, accepted) {
  const list = Array.isArray(accepted) ? accepted : [accepted];
  const n = evalAnswer(given);
  return list.some((item) => {
    const m = evalAnswer(item);
    return n !== null && m !== null ? Math.abs(n - m) < 1e-9 * Math.max(1, Math.abs(m)) : normalizeOpen(given) !== '' && normalizeOpen(item) === normalizeOpen(given);
  });
}

// Savolning maksimal balli va olingan ball. single: 1; matching: har to'g'ri juftlik 1; open va written: har qism 1; essay: baholanmaydi.
export function gradeQuestion(question, given) {
  const type = question.type || 'single';
  if (type === 'single') {
    const selected = Number.isInteger(given) ? given : null;
    return { max: 1, earned: selected === question.answer ? 1 : 0, selected };
  }
  if (type === 'matching') {
    const selected = question.answer.map((_, i) => (Array.isArray(given) && Number.isInteger(given[i]) ? given[i] : null));
    return { max: question.answer.length, earned: question.answer.filter((value, i) => selected[i] === value).length, selected };
  }
  if (type === 'essay') return { max: 0, earned: 0, selected: String(given ?? '').slice(0, 5000) };
  const parts = question.parts?.length ? question.parts : [{ answer: question.answer }];
  const selected = parts.map((_, i) => String((Array.isArray(given) ? given[i] : parts.length === 1 ? given : '') ?? '').slice(0, 200));
  const partsCorrect = parts.map((part, i) => openMatches(selected[i], part.answer));
  return { max: parts.length, earned: partsCorrect.filter(Boolean).length, selected, partsCorrect };
}

// Rasmiy ballar bo'lsa (weights): foiz va bo'limlar kesimi shu ballar bilan hisoblanadi.
function weighted(questions, details) {
  if (!questions.length || !questions.every((q) => q.weights)) return null;
  const sections = new Map();
  questions.forEach((q, i) => {
    const got = q.weights.reduce((sum, w, k) => sum + ((details[i].partsCorrect ? details[i].partsCorrect[k] : details[i].correct) ? w : 0), 0);
    const row = sections.get(q.section) || { name: q.section, earned: 0, max: 0 };
    row.earned += got; row.max += q.weights.reduce((a, b) => a + b, 0);
    sections.set(q.section, row);
  });
  const round = (n) => Math.round(n * 10) / 10;
  const rows = [...sections.values()].filter((r) => r.max > 0);
  const points = rows.reduce((a, r) => a + r.earned, 0); const maxPoints = rows.reduce((a, r) => a + r.max, 0);
  return { points: round(points), maxPoints: round(maxPoints), percent: Math.round((points / maxPoints) * 100), sections: rows.map((r) => ({ name: r.name, earned: round(r.earned), max: round(r.max) })) };
}

export function gradeSession(questions, answers) {
  const details = questions.map((question, index) => {
    const { max, earned, selected, partsCorrect = null } = gradeQuestion(question, answers?.[index]);
    return {
      ...publicQuestion(question, index), selected, max, earned, correct: earned === max, partsCorrect,
      answer: question.answer, answerParts: question.parts?.map((part) => part.answer) || null, explanation: question.explanation || '', topicId: question.topicId ?? null,
    };
  });
  const max = details.reduce((sum, item) => sum + item.max, 0);
  const earned = details.reduce((sum, item) => sum + item.earned, 0);
  return { details, max, earned, correct: details.filter((item) => item.correct && item.max).length, total: details.filter((item) => item.max).length, percent: max ? Math.round((earned / max) * 100) : 0, ...weighted(questions, details) };
}

function pickQuestions(body, access) {
  if (body.source === 'konspekt') return konspektQuestions(body, access);
  if (body.source === 'exam') return examQuestions(body);
  if (body.source === 'mock') return mockQuestions(body);
  throw new TestError(400, 'invalid_input');
}

// Ikki qismli formatda (kimyo, biologiya) 1-qismning chegarasi: nechta savol va har qism necha soniya.
function timedParts(format, questions) {
  const parts = mockFormat(format)?.parts;
  if (!parts) return null;
  const first = questions.filter((question) => question.number <= parts[0].to).length;
  return [{ count: first, seconds: parts[0].minutes * 60 }, { count: questions.length - first, seconds: parts[1].minutes * 60 }];
}
const formatOf = (testId) => /^mock-(.+)-\d+$/.exec(testId)?.[1] || '';

// 1-qismni yakunlash: javoblar qulflanadi, 2-qism vaqti shu paytdan (kechiksa, 1-qism muddati tugagan paytdan) boshlanadi.
export async function finishPart(sql, user, body) {
  await ensureTable(sql);
  const [session] = await sql`SELECT id, test_id, questions, submitted_at FROM app_test_sessions WHERE id = ${body.sessionId} AND user_id = ${user.id}`;
  if (!session) throw new TestError(404, 'not_found');
  const parts = timedParts(formatOf(session.test_id), session.questions);
  if (!parts || session.submitted_at) throw new TestError(400, 'invalid_input');
  const answers = Object.fromEntries(Object.entries(body.answers || {}).filter(([index]) => Number(index) < parts[0].count));
  // Takror so'rov (ikki marta bosish, uzilgan tarmoq) na javobni, na vaqtni o'zgartiradi.
  await sql`
    UPDATE app_test_sessions
    SET part_answers = ${JSON.stringify(answers)}::jsonb,
        deadline_at = LEAST(now(), started_at + (${parts[0].seconds} * interval '1 second')) + (${parts[1].seconds} * interval '1 second')
    WHERE id = ${session.id} AND part_answers IS NULL AND submitted_at IS NULL
  `;
  const [row] = await sql`SELECT deadline_at, now() AS server_now FROM app_test_sessions WHERE id = ${session.id}`;
  return { deadline: new Date(row.deadline_at).toISOString(), serverNow: new Date(row.server_now).toISOString() };
}

export async function startSession(sql, user, body) {
  await ensureTable(sql);
  const picked = pickQuestions(body, accessState(user));
  if (!picked.questions.length) throw new TestError(404, 'not_found');
  const id = randomUUID();
  const [row] = await sql`
    INSERT INTO app_test_sessions (id, user_id, test_id, kind, topic_id, title, questions, deadline_at)
    VALUES (${id}, ${user.id}, ${picked.testId}, ${picked.kind}, ${picked.topicId}, ${picked.title}, ${JSON.stringify(picked.questions)}::jsonb,
      now() + (${picked.duration} * interval '1 second'))
    RETURNING started_at, deadline_at, now() AS server_now
  `;
  return {
    sessionId: id, testId: picked.testId, kind: picked.kind, topicId: picked.topicId, title: picked.title, format: picked.format || null,
    durationSeconds: picked.duration, parts: timedParts(picked.format, picked.questions), startedAt: new Date(row.started_at).toISOString(), deadline: new Date(row.deadline_at).toISOString(), serverNow: new Date(row.server_now).toISOString(),
    questions: picked.questions.map(publicQuestion),
  };
}

// Yakunlangan testdagi esse: vazifa matni, o'quvchi yozgani va oldingi AI tekshiruvi.
export async function readEssay(sql, userId, sessionId) {
  await ensureTable(sql);
  const [session] = await sql`SELECT result, essay_check FROM app_test_sessions WHERE id = ${sessionId} AND user_id = ${userId}`;
  if (!session) throw new TestError(404, 'not_found');
  if (!session.result) throw new TestError(409, 'test_not_finished');
  const detail = session.result.details?.find((item) => item.type === 'essay');
  if (!detail) throw new TestError(404, 'not_found');
  return { task: detail.text, essay: String(detail.selected || ''), saved: session.essay_check || null };
}
export const saveEssayCheck = (sql, sessionId, check) => sql`UPDATE app_test_sessions SET essay_check = ${JSON.stringify(check)}::jsonb WHERE id = ${sessionId}`;

// Avvalgi eng yaxshi natijadan oshgan to'g'ri javoblar uchungina XP: bir testni qayta-qayta ishlab XP yig'ib bo'lmaydi.
async function previousBest(sql, userId, testId, kind, topicId, sessionId) {
  await ensureAttemptsTable(sql);
  const [row] = await sql`
    SELECT COALESCE(max(score), 0)::int AS best FROM app_test_attempts
    WHERE user_id = ${userId} AND test_id = ${testId} AND kind = ${kind} AND topic_id IS NOT DISTINCT FROM ${topicId} AND source = 'server'
      AND client_id <> ${sessionId}
  `;
  return row?.best || 0;
}

export async function submitSession(sql, user, body) {
  await ensureTable(sql);
  const [session] = await sql`
    SELECT id, test_id, kind, topic_id, title, questions, submitted_at, result, part_answers,
      now() > deadline_at + (${SUBMIT_GRACE_SECONDS} * interval '1 second') AS expired
    FROM app_test_sessions WHERE id = ${body.sessionId} AND user_id = ${user.id}
  `;
  if (!session) throw new TestError(404, 'not_found');
  if (session.submitted_at && session.result) return { ...session.result, alreadySubmitted: true };
  // Bir vaqtda kelgan ikki so'rovdan faqat bittasi baholaydi.
  // Natijasiz qolib ketgan da'vo (funksiya yarim yo'lda o'chgan) 60 soniyadan keyin qayta olinadi.
  const [claimed] = await sql`
    UPDATE app_test_sessions SET submitted_at = now()
    WHERE id = ${session.id} AND (submitted_at IS NULL OR (result IS NULL AND submitted_at < now() - interval '60 seconds'))
    RETURNING id
  `;
  if (!claimed) {
    const [again] = await sql`SELECT result FROM app_test_sessions WHERE id = ${session.id}`;
    return { ...(again?.result || {}), alreadySubmitted: true };
  }
  try {
    // Vaqt tugagach (grace'dan keyin) kelgan javoblar hisobga olinmaydi.
    // Ikki qismli imtihonda 1-qism javoblari qulflangan: keyin yuborilgan o'zgarish hisobga olinmaydi, kechiksa ham saqlanadi.
    let answers = session.expired ? {} : body.answers;
    if (session.part_answers) {
      const first = timedParts(formatOf(session.test_id), session.questions)?.[0].count || 0;
      answers = { ...Object.fromEntries(Object.entries(answers || {}).filter(([index]) => Number(index) >= first)), ...session.part_answers };
    }
    const graded = gradeSession(session.questions, answers);
    const best = await previousBest(sql, user.id, session.test_id, session.kind, session.topic_id, session.id);
    const newCorrect = Math.max(0, graded.earned - best);
    await insertAttempt(sql, user.id, {
      clientId: session.id, testId: session.test_id, kind: session.kind, topicId: session.topic_id, title: session.title,
      score: graded.earned, total: graded.max, percent: graded.percent, source: 'server', createdAt: null,
      answersText: JSON.stringify(graded.details.map((d) => ({ index: d.index, question: d.text, selected: d.type === 'essay' ? null : d.selected, correct: d.correct, isCorrect: d.correct }))),
      mistakesText: JSON.stringify(graded.details.filter((d) => !d.correct).map((d) => ({ text: d.text, topic: d.topic, options: d.options || null, answer: d.answer, back: answerText(d), selectedOption: typeof d.selected === 'number' ? d.selected : null, selectedText: selectedText(d), explanation: d.explanation }))),
    });
    let reward = { awarded: 0 };
    try {
      reward = newCorrect > 0
        ? await awardXp(sql, user.id, {
          type: 'test', eventId: `session:${session.id}`, xp: newCorrect * XP_PER_CORRECT,
          subjectId: session.test_id, lessonId: session.topic_id, lessonTitle: `${session.title} · ${graded.percent}%`,
        })
        : await awardXp(sql, user.id, { type: 'study', xp: 0 });
    } catch (error) {
      if (error?.name !== 'DailyXpLimitError') throw error;
      reward = { awarded: 0, dailyLimit: true };
    }
    // Konspekt mavzusi server baholagan testdan >= 70% bo'lsa yakunlanadi (keyingi mavzu ochiladi).
    const lessonCompleted = session.kind === 'topic' && graded.percent >= PASS_PERCENT && isGatedCourse(session.test_id);
    if (lessonCompleted) {
      await awardXp(sql, user.id, { type: 'lesson', eventId: `lesson:${session.test_id}:${session.topic_id}`, xp: 0, subjectId: session.test_id, lessonId: session.topic_id, lessonTitle: session.title }).catch(() => null);
    }
    // Streak: bugungi to'g'ri javoblar (takror ishlangan test ham o'qish hisoblanadi).
    const study = await recordStudySafely(sql, user.id, graded.earned);
    const result = {
      lessonCompleted,
      sessionId: session.id, testId: session.test_id, kind: session.kind, topicId: session.topic_id, title: session.title,
      ...graded, timedOut: Boolean(session.expired), xpAwarded: reward.awarded || 0, xp: reward.xp ?? null, streak: study?.streak ?? reward.streak ?? null, lastStudyDate: study?.lastStudyDate ?? reward.lastStudyDate ?? null, todayCorrect: study?.todayCorrect ?? null, dailyLimit: Boolean(reward.dailyLimit),
    };
    await sql`UPDATE app_test_sessions SET result = ${JSON.stringify(result)}::jsonb WHERE id = ${session.id}`;
    return result;
  } catch (error) {
    // Baholash yarim yo'lda uzilsa, sessiya qayta topshirilishi mumkin bo'lsin (natija yo'qolmasin).
    // Urinish va XP yozuvlari idempotent (ON CONFLICT DO NOTHING), qayta urinish ikki marta yozmaydi.
    await sql`UPDATE app_test_sessions SET submitted_at = NULL WHERE id = ${session.id} AND result IS NULL`.catch(() => null);
    throw error;
  }
}
