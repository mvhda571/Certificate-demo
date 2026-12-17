import assert from 'node:assert/strict';
import test from 'node:test';
import examBank from '../server/platform/examBank.json' with { type: 'json' };
import { SERVER_SCORED_SUBJECTS } from '../server/platform/leaderboard.mjs';
import { buildExam, handleTestsRequest, scoreAnswers, shuffle } from '../server/platform/tests.mjs';

const origin = 'https://academy.example';
const post = (path, body, headers = {}) => new Request(`${origin}${path}`, {
  method: 'POST',
  headers: { origin, 'content-type': 'application/json', cookie: '__Host-certificate_session=token', ...headers },
  body: JSON.stringify(body),
});

// Oddiy soxta baza: so'rov matniga qarab javob beradi va saqlangan sessiyani eslab qoladi.
function fakeDatabase(user = { id: 'student-1', status: 'active' }) {
  const state = { session: null, rewards: [] };
  const sql = async (strings, ...values) => {
    const text = strings.join('?');
    if (text.includes('FROM app_sessions s')) return user ? [user] : [];
    if (text.includes('UPDATE app_sessions')) return [];
    if (text.includes('count(*)::int AS total FROM app_test_sessions')) return [{ total: 0 }];
    if (text.includes('DELETE FROM app_test_sessions')) return [];
    if (text.includes('INSERT INTO app_test_sessions')) {
      state.session = { id: values[0], user_id: values[1], test_id: values[2], kind: values[3], title: values[4], answer_key: JSON.parse(values[5]), submitted_at: null, open: true };
      return [{ id: values[0], expires_at: new Date() }];
    }
    if (text.includes('SELECT id, test_id, kind, title, answer_key')) return state.session && values[0] === state.session.id ? [state.session] : [];
    if (text.includes('UPDATE app_test_sessions')) {
      if (!state.session || state.session.submitted_at) return [];
      state.session.submitted_at = new Date();
      return [{ id: state.session.id }];
    }
    if (text.includes('INSERT INTO app_xp_events')) {
      // awardXp so'rovidagi qiymatlar: [userId, type, xp, kunlik limit, eventId, ...]. 0 XP yozilmaydi.
      state.rewards.push(values);
      const xp = values[2];
      return xp > 0 ? [{ xp: 900, streak: 2, last_study_date: '2026-12-17', awarded: xp }] : [];
    }
    return [];
  };
  return { sql, state };
}

test('server-scored subject list matches the exam bank', () => {
  assert.deepEqual([...SERVER_SCORED_SUBJECTS].sort(), examBank.subjects.map((subject) => subject.id).sort());
});

test('shuffle keeps every item', () => {
  assert.deepEqual(shuffle([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5]);
});

test('exams sent to the browser never contain the answer key', () => {
  for (const testId of ['tarix', 'matematika', 'ona-tili', 'adabiyot', 'math-uzbmb-8001710']) {
    const exam = buildExam(testId);
    assert.ok(exam, testId);
    assert.ok(exam.questions.length > 0, testId);
    for (const question of exam.questions) {
      assert.equal('answer' in question.public, false);
      assert.equal('correctOption' in question.public, false);
      assert.equal('explanation' in question.public, false);
      assert.ok(Number.isInteger(question.key.correctOption));
      assert.ok(question.key.correctOption >= 0 && question.key.correctOption < question.public.options.length, testId);
    }
  }
  assert.equal(buildExam('tarix').questions.length, 20);
  assert.equal(buildExam('made-up'), null);
  assert.equal(buildExam('math-uzbmb-0000000'), null);
});

test('scoring counts only valid answers that match the key', () => {
  const key = [{ id: 'a', correctOption: 1 }, { id: 'b', correctOption: 0 }, { id: 'c', correctOption: 3 }, { id: 'd', correctOption: 2 }];
  const score = scoreAnswers(key, { a: 1, b: 2, c: '3', d: 2, extra: 0 });
  assert.equal(score.correct, 2);
  assert.equal(score.total, 4);
  assert.equal(score.percent, 50);
  assert.equal(score.results.find((item) => item.id === 'c').selectedOption, null);
  assert.equal(scoreAnswers(key, 'garbage').percent, 0);
});

test('tests endpoints require same origin and a signed-in user', async () => {
  const { sql } = fakeDatabase(null);
  assert.equal((await handleTestsRequest(post('/api/tests/start', { testId: 'tarix' }, { origin: 'https://evil.example' }), { sql })).status, 403);
  assert.equal((await handleTestsRequest(post('/api/tests/start', { testId: 'tarix' }), { sql })).status, 401);
  assert.equal((await handleTestsRequest(post('/api/tests/unknown', {}), { sql })).status, 404);
});

test('start hides answers, submit scores on the server and can only happen once', async () => {
  const { sql, state } = fakeDatabase();
  const started = await handleTestsRequest(post('/api/tests/start', { testId: 'math-uzbmb-8001710' }), { sql });
  assert.equal(started.status, 201);
  const exam = await started.json();
  assert.ok(exam.seconds > 0);
  assert.equal(JSON.stringify(exam).includes('correctOption'), false);

  // Hammasiga to'g'ri javob: kalit faqat bazadagi sessiyada.
  const answers = Object.fromEntries(state.session.answer_key.map((item) => [item.id, item.correctOption]));
  const submitted = await handleTestsRequest(post('/api/tests/submit', { sessionId: exam.sessionId, answers, percent: 5 }), { sql });
  assert.equal(submitted.status, 200);
  const result = await submitted.json();
  assert.equal(result.percent, 100);
  assert.equal(result.correct, exam.questions.length);
  assert.equal(result.reward.awarded, 1000);
  assert.ok(state.rewards[0].includes('test:math-uzbmb-8001710:mock'));

  const again = await handleTestsRequest(post('/api/tests/submit', { sessionId: exam.sessionId, answers }), { sql });
  assert.equal(again.status, 409);
});

test('browser-sent percent is ignored: wrong answers score zero', async () => {
  const { sql, state } = fakeDatabase();
  const exam = await (await handleTestsRequest(post('/api/tests/start', { testId: 'tarix' }), { sql })).json();
  const wrong = Object.fromEntries(state.session.answer_key.map((item) => [item.id, (item.correctOption + 1) % 4]));
  const result = await (await handleTestsRequest(post('/api/tests/submit', { sessionId: exam.sessionId, answers: wrong, percent: 100 }), { sql })).json();
  assert.equal(result.percent, 0);
  assert.equal(result.reward.awarded, 0);
});
