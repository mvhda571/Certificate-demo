import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, callbackUpdate, fakeApi, mockSql } from './telegram-helpers.mjs';

const { createBot } = await import('../server/telegram/bot.mjs');
const { BANK, SUBJECTS, dailyQuestions, questionById } = await import('../server/telegram/questions.mjs');

const student = (extra = {}) => ({
  id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali',
  trial_started_at: new Date().toISOString(), premium_until: null, xp: 0, streak: 0, ...extra,
});

test('question bank merges math mock questions and konspekt quizzes into one valid format', () => {
  assert.ok(BANK.length > 1000);
  for (const subject of SUBJECTS) assert.ok(BANK.some((q) => q.subject === subject), subject);
  for (const q of BANK) {
    assert.ok(q.correct >= 0 && q.correct < q.options.length, q.id);
    assert.equal(typeof q.question, 'string');
  }
  assert.ok(BANK.some((q) => q.image?.startsWith('/mock-question-images/')));
});

test('daily set is the same for everyone on a day and changes between days', () => {
  const today = dailyQuestions('2026-12-17').map((q) => q.id);
  assert.equal(today.length, SUBJECTS.length);
  assert.deepEqual(dailyQuestions('2026-12-17').map((q) => q.id), today);
  assert.notDeepEqual(dailyQuestions('2026-12-18').map((q) => q.id), today);
  assert.equal(new Set(today).size, SUBJECTS.length);
});

test('answer buttons never carry the correct option', async () => {
  let session = null;
  const sql = mockSql([
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['FROM telegram_accounts ta', () => [student()]],
    ['INSERT INTO telegram_sessions', (values) => { session = { state: values[1], data: JSON.parse(values[2]) }; return []; }],
    ['FROM telegram_sessions', () => (session ? [session] : [])],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(callbackUpdate(10, 42, 'qc:tarix:5'));

  const question = calls.find(({ method, payload }) => method === 'sendMessage' && payload.reply_markup?.inline_keyboard);
  const buttons = question.payload.reply_markup.inline_keyboard.flat();
  const correct = questionById(session.data.ids[0]).correct;
  assert.equal(buttons.length, questionById(session.data.ids[0]).options.length);
  // Har bir tugma faqat nonce, savol raqami va o'zining harfini bildiradi — to'g'ri javob belgisi yo'q.
  buttons.forEach((button, index) => assert.equal(button.callback_data, `qa:${session.data.nonce}:0:${index}`));
  assert.ok(!JSON.stringify(question.payload.reply_markup).includes('correct'));
  assert.ok(Number.isInteger(correct));
});

test('pressing an answer twice counts it only once', async () => {
  const id = BANK.find((q) => q.subject === 'tarix').id;
  const data = { nonce: 'abcdef12', mode: 'quiz', ids: [id, id], index: 0, correct: 0, wrong: [], skipped: 0 };
  let advanced = 0;
  const sql = mockSql([
    ...baseRoutes(student(), { state: 'quiz', data }).filter(([pattern]) => pattern !== 'INSERT INTO telegram_sessions'),
    ['UPDATE telegram_sessions', () => (advanced++ === 0 ? [{ chat_id: 42 }] : [])],
    ['INSERT INTO telegram_quiz_answers', () => []],
    ['INSERT INTO telegram_sessions', () => []],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  await bot.handleUpdate(callbackUpdate(11, 42, 'qa:abcdef12:0:1'));
  await bot.handleUpdate(callbackUpdate(12, 42, 'qa:abcdef12:0:1'));

  assert.equal(sql.queries.filter(({ query }) => query.includes('INSERT INTO telegram_quiz_answers')).length, 1);
  const answers = calls.filter(({ method }) => method === 'answerCallbackQuery');
  assert.match(answers.at(-1).payload.text, /javob berilgan/);
});

test('an expired student cannot start a test and is pointed to the subscription', async () => {
  const sql = mockSql(baseRoutes(student({ trial_started_at: '2020-01-01T00:00:00Z' })));
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(callbackUpdate(13, 42, 'qd'));

  assert.equal(sql.ran('telegram_quiz_answers'), false);
  const message = calls.find(({ method }) => method === 'sendMessage').payload;
  assert.match(message.text, /sinov muddati tugagan/);
  assert.equal(message.reply_markup.inline_keyboard[0][0].callback_data, 'premium');
});

test('finishing the daily test adds XP through the site XP events, once per day', async () => {
  const question = BANK.find((q) => q.subject === 'tarix');
  const data = { nonce: 'abcdef12', mode: 'daily', ids: [question.id], index: 0, correct: 0, wrong: [], skipped: 0 };
  let reward;
  const sql = mockSql([
    ...baseRoutes(student(), { state: 'quiz', data }).filter(([pattern]) => pattern !== 'INSERT INTO telegram_sessions'),
    ['UPDATE telegram_sessions', () => [{ chat_id: 42 }]],
    ['INSERT INTO telegram_quiz_answers', () => []],
    ['INSERT INTO telegram_sessions', () => []],
    ['INSERT INTO app_xp_events', (values) => { reward = values; return [{ xp: 10, streak: 1, last_study_date: '2026-12-18', awarded: 10 }]; }],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(callbackUpdate(14, 42, `qa:abcdef12:0:${question.correct}`));

  assert.ok(reward.some((value) => String(value).startsWith('tg-daily:')));
  assert.ok(reward.includes(10), 'XP = 1 correct * XP_PER_CORRECT');
  assert.ok(calls.some(({ payload }) => /\+10 XP/.test(payload.text || '')));
});
