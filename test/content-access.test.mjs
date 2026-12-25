import assert from 'node:assert/strict';
import test from 'node:test';
import { handleContentRequest } from '../server/platform/content.mjs';
import { handleAdminRequest } from '../server/platform/admin.mjs';
import { listMockVariants } from '../server/content/questionBank.mjs';
import { gradeQuestion, openMatches } from '../server/platform/testSessions.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const DAY = 24 * 60 * 60 * 1000;

const student = (overrides = {}) => ({ id: 'student-1', role: 'student', status: 'active', created_at: new Date().toISOString(), trial_started_at: new Date().toISOString(), ...overrides });
const expired = student({ trial_started_at: new Date(Date.now() - 30 * DAY).toISOString(), premium_until: null });

// Test sessiyalari uchun xotiradagi soxta baza: faqat kontent API ishlatadigan so'rovlar.
function mockSql(user, { clockOffsetSeconds = 0, failAttemptInserts = 0 } = {}) {
  let failuresLeft = failAttemptInserts;
  const sessions = new Map();
  const attempts = [];
  const sql = async (strings, ...values) => {
    const query = strings.join(' ');
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions')) return [];
    if (query.includes('auth_rate_limits')) return [{ hit_count: 1 }];
    if (/CREATE (TABLE|INDEX)|ALTER TABLE/.test(query)) return [];
    if (query.includes('question_reviews')) throw new Error('relation does not exist');
    if (query.includes('INSERT INTO app_test_sessions')) {
      const [id, userId, testId, kind, topicId, title, questions, duration] = values;
      const now = Date.now();
      sessions.set(id, { id, user_id: userId, test_id: testId, kind, topic_id: topicId, title, questions: JSON.parse(questions), deadline: now + duration * 1000, submitted_at: null, result: null });
      return [{ started_at: new Date(now), deadline_at: new Date(now + duration * 1000), server_now: new Date(now) }];
    }
    if (query.includes('FROM app_test_sessions WHERE id') && query.includes('expired')) {
      const [grace, id, userId] = values;
      const row = sessions.get(id);
      if (!row || row.user_id !== userId) return [];
      return [{ ...row, expired: Date.now() + clockOffsetSeconds * 1000 > row.deadline + grace * 1000 }];
    }
    if (query.includes('SET part_answers')) {
      const [answersText, , seconds, id] = values; const row = sessions.get(id);
      if (!row.part_answers) { row.part_answers = JSON.parse(answersText); row.deadline = Date.now() + seconds * 1000; }
      return [];
    }
    if (query.includes('SELECT id, test_id, questions, submitted_at FROM')) { const row = sessions.get(values[0]); return row?.user_id === values[1] ? [row] : []; }
    if (query.includes('SELECT deadline_at, now() AS server_now')) return [{ deadline_at: new Date(sessions.get(values[0]).deadline), server_now: new Date() }];
    if (query.includes('UPDATE app_test_sessions SET submitted_at = NULL')) {
      const row = sessions.get(values[0]);
      if (row && !row.result) row.submitted_at = null;
      return [];
    }
    if (query.includes('UPDATE app_test_sessions SET submitted_at')) {
      const row = sessions.get(values[0]);
      if (!row || row.submitted_at) return [];
      row.submitted_at = new Date();
      return [{ id: row.id }];
    }
    if (query.includes('UPDATE app_test_sessions SET result')) { sessions.get(values[1]).result = JSON.parse(values[0]); return []; }
    if (query.includes('SELECT result FROM app_test_sessions')) return [{ result: sessions.get(values[0]).result }];
    if (query.includes('max(score)')) {
      const [userId, testId, kind] = values;
      return [{ best: attempts.filter((a) => a.userId === userId && a.testId === testId && a.kind === kind).reduce((m, a) => Math.max(m, a.score), 0) }];
    }
    if (query.includes('INSERT INTO app_test_attempts')) { if (failuresLeft-- > 0) throw new Error('db hiccup'); attempts.push({ userId: values[0], testId: values[2], kind: values[3], score: values[6] }); return []; }
    if (query.includes('INSERT INTO app_study_days')) return [{ correct: values[1], streak: 1, last_study_date: '2026-12-25' }];
    if (query.includes('INSERT INTO app_xp_events')) {
      const xp = values.find((v) => typeof v === 'number');
      return [{ xp: 100, streak: 1, last_study_date: null, awarded: xp }];
    }
    if (query.includes('SELECT xp, streak')) return [{ xp: 0, streak: 1, last_study_date: null }];
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
  sql.sessions = sessions;
  return sql;
}

const get = (path) => new Request(`${ORIGIN}${path}`, { headers: { cookie } });
const post = (path, body) => new Request(`${ORIGIN}${path}`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const variant = listMockVariants('matematika')[0].id;
const right = (q) => (q.parts ? q.parts.map((p) => p.answer[0]) : q.answer);

const FORBIDDEN_KEYS = ['answer', 'correctOption', 'explanation', 'answerParts', 'a', 'e'];
function assertNoAnswers(value, where) {
  if (Array.isArray(value)) return value.forEach((item) => assertNoAnswers(item, where));
  if (!value || typeof value !== 'object') return;
  for (const [key, inner] of Object.entries(value)) {
    assert.ok(!FORBIDDEN_KEYS.includes(key), `${where}: '${key}' maydoni brauzerga ketmoqda`);
    assertNoAnswers(inner, where);
  }
}

test('paid test content: anonymous gets 401, expired trial gets 402', async () => {
  assert.equal((await handleContentRequest(get('/api/tests/mock'), mockSql(null))).status, 401);
  const response = await handleContentRequest(get('/api/tests/mock'), mockSql(expired));
  assert.equal(response.status, 402);
  assert.equal((await response.json()).error, 'subscription_required');
  assert.equal((await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'matematika', variant }), mockSql(expired))).status, 402);
});

test('test start sends questions without answers or explanations (all sources)', async () => {
  const bodies = [
    { source: 'mock', subject: 'matematika', variant: '1' },
    { source: 'mock', subject: 'tarix', variant: '1' },
    { source: 'exam', subject: 'tarix' },
    { source: 'exam', subject: 'matematika' },
    { source: 'konspekt', key: 'tarix-6', part: 'topic', topicId: 1 },
    { source: 'konspekt', key: 'algebra-9-konspekt', part: 'midterm' },
    { source: 'konspekt', key: 'fizika-7', part: 'final' },
  ];
  for (const body of bodies) {
    const response = await handleContentRequest(post('/api/tests/start', body), mockSql(student()));
    assert.equal(response.status, 200, JSON.stringify(body));
    const data = await response.json();
    assert.ok(data.questions.length > 0 && data.sessionId && data.deadline);
    assertNoAnswers(data, JSON.stringify(body));
  }
});

test('mock follows the official totals: matematika 45 / 150 min, tarix 45 / 90 min', async () => {
  const math = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'matematika', variant: '1' }), mockSql(student()))).json();
  assert.equal(math.durationSeconds, 150 * 60);
  assert.equal(math.questions.length, 45);
  const tarix = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'tarix', variant: '1' }), mockSql(student()))).json();
  assert.equal(tarix.durationSeconds, 90 * 60);
  assert.equal(tarix.questions.length, 45);
});

test('server grades, returns explanations only after submit, XP only for correct answers', async () => {
  const sql = mockSql(student());
  const started = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'matematika', variant }), sql)).json();
  const stored = sql.sessions.get(started.sessionId).questions;
  const answers = Object.fromEntries(stored.map((q, i) => [String(i), i === 0 ? (q.answer + 1) % q.options.length : right(q)]));
  const result = await (await handleContentRequest(post('/api/tests/submit', { sessionId: started.sessionId, answers }), sql)).json();
  const max = stored.reduce((n, q) => n + (q.parts?.length || 1), 0);
  assert.equal(result.earned, max - 1);
  assert.equal(result.details[0].correct, false);
  assert.equal(result.details[0].answer, stored[0].answer);
  assert.equal(typeof result.details[1].explanation, 'string');
  assert.equal(result.xpAwarded, (max - 1) * 10);
  // Qayta yuborish natijani o'zgartirmaydi va qayta XP bermaydi.
  const again = await (await handleContentRequest(post('/api/tests/submit', { sessionId: started.sessionId, answers: {} }), sql)).json();
  assert.equal(again.alreadySubmitted, true);
  assert.equal(again.earned, result.earned);
  // Ikkinchi urinish: avvalgi eng yaxshi natijadan oshmagani uchun XP yo'q.
  const second = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'matematika', variant }), sql)).json();
  const res2 = await (await handleContentRequest(post('/api/tests/submit', { sessionId: second.sessionId, answers: {} }), sql)).json();
  assert.equal(res2.earned, 0);
  assert.equal(res2.xpAwarded, 0);
});

test('a submit that fails midway can be retried and the result is not lost', async () => {
  const sql = mockSql(student(), { failAttemptInserts: 1 });
  const started = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'matematika', variant }), sql)).json();
  const stored = sql.sessions.get(started.sessionId).questions;
  const answers = Object.fromEntries(stored.map((q, i) => [String(i), right(q)]));
  const failed = await handleContentRequest(post('/api/tests/submit', { sessionId: started.sessionId, answers }), sql);
  assert.equal(failed.status, 500);
  assert.equal(sql.sessions.get(started.sessionId).submitted_at, null);
  const retried = await (await handleContentRequest(post('/api/tests/submit', { sessionId: started.sessionId, answers }), sql)).json();
  assert.equal(retried.alreadySubmitted, undefined);
  assert.equal(retried.percent, 100);
});

test('answers after the server deadline (+grace) are ignored', async () => {
  const sql = mockSql(student(), { clockOffsetSeconds: 150 * 60 + 600 });
  const started = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'matematika', variant }), sql)).json();
  const stored = sql.sessions.get(started.sessionId).questions;
  const answers = Object.fromEntries(stored.map((q, i) => [String(i), right(q)]));
  const result = await (await handleContentRequest(post('/api/tests/submit', { sessionId: started.sessionId, answers }), sql)).json();
  assert.equal(result.timedOut, true);
  assert.equal(result.earned, 0);
});

test('submit rejects malformed input and foreign sessions', async () => {
  assert.equal((await handleContentRequest(post('/api/tests/submit', { sessionId: 'x', answers: {} }), mockSql(student()))).status, 400);
  assert.equal((await handleContentRequest(post('/api/tests/submit', { sessionId: crypto.randomUUID(), answers: { a: 1 } }), mockSql(student()))).status, 400);
  assert.equal((await handleContentRequest(post('/api/tests/submit', { sessionId: crypto.randomUUID(), answers: {} }), mockSql(student()))).status, 404);
});

test('matching and open questions are graded per part', () => {
  assert.deepEqual(gradeQuestion({ type: 'matching', prompts: ['a', 'b', 'c'], options: ['x', 'y', 'z'], answer: [2, 0, 1] }, [2, 1, 1]), { max: 3, earned: 2, selected: [2, 1, 1] });
  assert.equal(gradeQuestion({ type: 'open', parts: [{ answer: '3/4' }, { answer: ['-2', '−2'] }] }, ['0,75', '-2']).earned, 2);
  assert.ok(openMatches(' 12 ', 12) && !openMatches('', '') && openMatches('Amir Temur', ['amir temur']));
});

test('non-admin users cannot reach admin endpoints', async () => {
  assert.equal((await handleContentRequest(get('/api/admin/reports'), mockSql(student()))).status, 403);
  assert.equal((await handleContentRequest(get('/api/admin/questions'), mockSql(student()))).status, 403);
  assert.equal((await handleAdminRequest(get('/api/admin/users'), mockSql(student()))).status, 403);
});

test('lessons: anonymous gets 401, expired trial gets 402, student gets the course without quiz answers', async () => {
  const paths = ['/api/content/konspekt?key=fizika-7&lang=uz', '/api/content/curriculum?subject=matematika&grade=6'];
  for (const path of paths) {
    assert.equal((await handleContentRequest(get(path), mockSql(null))).status, 401, path);
    assert.equal((await handleContentRequest(get(path), mockSql(expired))).status, 402, path);
    assert.equal((await handleContentRequest(get(path), mockSql(student()))).status, 200, path);
  }
  const course = await (await handleContentRequest(get('/api/content/konspekt?key=tarix-6&lang=ru'), mockSql(student()))).json();
  assert.ok(course.topics[0].translated && course.topics[0].sections.length && course.topics[0].quiz.length);
  for (const topic of course.topics) assertNoAnswers(topic.quiz, `quiz ${topic.id}`);
  assert.equal(course.midterm.questions.length, 0);
  assert.equal(course.final.questions.length, 0);
});

test('old answer endpoints are gone; unknown course/subject gets 404', async () => {
  assert.equal((await handleContentRequest(get('/api/content/exam?subject=tarix'), mockSql(student()))).status, 404);
  assert.equal((await handleContentRequest(post('/api/tests/mock/submit', { variantId: variant, answers: {} }), mockSql(student()))).status, 404);
  for (const path of ['konspekt?key=../../.env', 'konspekt', 'curriculum?subject=constructor&grade=name', 'curriculum?subject=matematika&grade=toString']) {
    assert.equal((await handleContentRequest(get(`/api/content/${path}`), mockSql(student()))).status, 404, path);
  }
  assert.equal((await handleContentRequest(post('/api/tests/start', { source: 'konspekt', key: '../../.env', part: 'topic', topicId: 1 }), mockSql(student()))).status, 404);
});

test('chemistry mock has two timed parts: the first one is locked once it is finished', async () => {
  const sql = mockSql(student());
  const started = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', subject: 'kimyo', variant: '1' }), sql)).json();
  assert.deepEqual(started.parts, [{ count: 40, seconds: 6000 }, { count: 3, seconds: 4800 }]);
  assert.equal(started.durationSeconds, 180 * 60);
  const { questions } = sql.sessions.get(started.sessionId);
  const first = { 0: questions[0].answer, 1: questions[1].answer };
  const part = await handleContentRequest(post('/api/tests/part', { sessionId: started.sessionId, answers: { ...first, 41: ['999'] } }), sql);
  assert.equal(part.status, 200);
  assert.ok(Math.abs(new Date((await part.json()).deadline) - Date.now() - 4800_000) < 5000);
  // Takroriy so'rov va 2-qismda yuborilgan 1-qism javoblari hech narsani o'zgartirmaydi.
  await handleContentRequest(post('/api/tests/part', { sessionId: started.sessionId, answers: {} }), sql);
  const result = await (await handleContentRequest(post('/api/tests/submit', { sessionId: started.sessionId, answers: { 1: (questions[1].answer + 1) % 4, 2: questions[2].answer, 40: right(questions[40]) } }), sql)).json();
  assert.deepEqual(result.details.slice(0, 4).map((item) => item.correct), [true, true, false, false]);
  assert.equal(result.details[40].correct, true);
  assert.equal((await handleContentRequest(post('/api/tests/part', { sessionId: started.sessionId, answers: {} }), sql)).status, 400);
  const math = await (await handleContentRequest(post('/api/tests/start', { source: 'mock', variant }), sql)).json();
  assert.equal(math.parts, null);
  assert.equal((await handleContentRequest(post('/api/tests/part', { sessionId: math.sessionId, answers: {} }), sql)).status, 400);
});
