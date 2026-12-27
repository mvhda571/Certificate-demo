import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, callbackUpdate, fakeApi, mockSql } from './telegram-helpers.mjs';

const { createBot } = await import('../server/telegram/bot.mjs');
const { questionBank, drillQuestions, topicTitle, weakTopics } = await import('../server/telegram/questions.mjs');
const BANK = questionBank();
const { CARD_SUBJECTS, coursesFor, loadDecks } = await import('../server/telegram/cards.mjs');
const { isSunday, jobQueue, runCron, weeklyText } = await import('../server/telegram/jobs.mjs');
const { runTutorJob } = await import('../server/telegram/tutor.mjs');
const { useTelegramApi } = await import('../server/telegram/notify.mjs');

const active = { id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali', trial_started_at: new Date().toISOString(), premium_until: null, xp: 0, streak: 3 };

// Bir mavzudan 3 ta xato, boshqasidan 3 ta to'g'ri javob.
const weakTopic = BANK.find((q) => q.topic?.startsWith('fizika-10:')).topic;
const strongTopic = BANK.find((q) => q.topic?.startsWith('adabiyot-11:')).topic;
const inTopic = (topic) => BANK.filter((q) => q.topic === topic);
const answers = [
  ...inTopic(weakTopic).slice(0, 3).map((q) => ({ question_id: q.id, is_correct: false })),
  ...inTopic(strongTopic).slice(0, 3).map((q) => ({ question_id: q.id, is_correct: true })),
];

test('every bank question has a topic with a readable title', () => {
  for (const q of BANK.filter((item) => item.subject !== 'math')) assert.ok(q.topic, q.id);
  assert.match(topicTitle(weakTopic), /\(10-sinf\)$/);
  assert.notEqual(topicTitle(weakTopic), weakTopic);
});

test('weak topics are those below 70% and the drill draws only from them', () => {
  const weak = weakTopics(answers);
  assert.deepEqual(weak.map((item) => item.topic), [weakTopic]);
  const drill = drillQuestions(weak, 10);
  assert.ok(drill.length > 0 && drill.length <= 10);
  assert.ok(drill.every((q) => q.topic === weakTopic));
  assert.deepEqual(weakTopics([{ question_id: inTopic(weakTopic)[0].id, is_correct: false }]), [], 'one answer is not enough');
});

test('the weak topics button starts a quiz from the weak topic', async () => {
  let session = null;
  const sql = mockSql([
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['FROM telegram_accounts ta', () => [active]],
    ['FROM telegram_quiz_answers', () => answers],
    ['INSERT INTO telegram_sessions', (values) => { session = { state: values[1], data: JSON.parse(values[2]) }; return []; }],
    ['FROM telegram_sessions', () => (session ? [session] : [])],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(callbackUpdate(70, 42, 'qw'));

  assert.equal(session.state, 'quiz');
  assert.equal(session.data.mode, 'mistakes');
  assert.ok(session.data.ids.every((id) => BANK.find((q) => q.id === id).topic === weakTopic));
  assert.ok(calls.some(({ payload }) => /Zaif mavzular mashqi/.test(payload.text || '')));
});

test('flashcard decks exist for every card subject', () => {
  const decks = loadDecks();
  for (const subject of CARD_SUBJECTS) assert.ok(coursesFor(subject).length > 0, subject);
  for (const cards of Object.values(decks)) assert.ok(cards.every((card) => card.front && card.back));
});

test('a card not known goes to the end once; pressing twice counts once', async () => {
  const course = coursesFor('fizika')[0];
  const [first, second] = loadDecks()[course];
  let session = { state: 'cards', data: { nonce: 'abcdef12', course, ids: [first.id, second.id], index: 0, known: 0, again: [] } };
  const sql = mockSql([
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['FROM telegram_accounts ta', () => [active]],
    ['FROM telegram_sessions', () => [session]],
    ['UPDATE telegram_sessions', (values) => {
      const [data, , , nonce, index] = values;
      if (session.data.nonce !== nonce || session.data.index !== index) return [];
      session = { state: 'cards', data: JSON.parse(data) };
      return [{ chat_id: 42 }];
    }],
    ['INSERT INTO telegram_sessions', (values) => { session = { state: values[1], data: JSON.parse(values[2]) }; return []; }],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  await bot.handleUpdate(callbackUpdate(71, 42, 'cf:abcdef12:0'));
  const flipped = calls.find(({ method }) => method === 'editMessageText').payload;
  assert.ok(flipped.text.includes('💡'));

  await bot.handleUpdate(callbackUpdate(72, 42, 'ck:abcdef12:0:0'));
  await bot.handleUpdate(callbackUpdate(73, 42, 'ck:abcdef12:0:0'));
  assert.deepEqual(session.data.ids, [first.id, second.id, first.id]);
  assert.equal(session.data.index, 1);

  await bot.handleUpdate(callbackUpdate(74, 42, 'ck:abcdef12:1:1'));
  await bot.handleUpdate(callbackUpdate(75, 42, 'ck:abcdef12:2:1'));
  assert.equal(session.state, 'idle');
  const result = calls.filter(({ method }) => method === 'sendMessage').at(-1).payload.text;
  assert.match(result, /1\/2/);
  assert.match(result, /Takrorlangan kartalar: 1/);
});

test('weekly report shows answers, XP, days and the weakest topic', () => {
  const { text, weak } = weeklyText('uz', { answers, xp: 120, days: 4, streak: 3 });
  assert.ok(weak);
  assert.match(text, /Botdagi savollar: <b>6<\/b>, to‘g‘ri: <b>50%<\/b>/);
  assert.match(text, /\+120/);
  assert.match(text, /4\/7/);
  assert.ok(text.includes('Eng zaif mavzu'));
  assert.ok(text.includes('Eng yaxshi mavzu'));
});

test('weekly report goes out on Sunday 19:00 only to students who studied', async () => {
  assert.equal(isSunday('2026-12-20'), true);
  assert.equal(isSunday('2026-12-21'), false);
  const sent = [];
  useTelegramApi({ sendMessage: async (chatId, text, extra) => { sent.push({ chatId, text, extra }); } });
  const users = [
    { chat_id: 1, language: 'uz', id: 'u1', role: 'student', streak: 3, trial_started_at: new Date().toISOString(), created_at: new Date().toISOString() },
    { chat_id: 2, language: 'uz', id: 'u2', role: 'student', streak: 0, trial_started_at: new Date().toISOString(), created_at: new Date().toISOString() },
  ];
  const sql = mockSql([
    ['FROM telegram_accounts ta', () => users],
    ['FROM telegram_notifications WHERE day', () => []],
    ['INSERT INTO telegram_notifications', () => [{ kind: 'x' }]],
    ['FROM telegram_quiz_answers', () => answers.map((row) => ({ ...row, user_id: 'u1' }))],
    ['FROM app_xp_events', () => [{ user_id: 'u1', xp: 60, days: 2 }]],
  ]);
  // 2026-12-20 yakshanba, 14:00 UTC = 19:00 Toshkent.
  await runCron(sql, 19, Date.parse('2026-12-20T14:00:00Z'));

  const weekly = sent.filter(({ text }) => text.includes('Haftalik hisobot'));
  assert.equal(weekly.length, 1);
  assert.equal(weekly[0].chatId, 1);
  assert.equal(weekly[0].extra.reply_markup.inline_keyboard[0][0].callback_data, 'qw');
});

test('a photo sent to the AI Tutor is queued by file id and reaches the tutor as an image', async () => {
  const jobs = [];
  const original = jobQueue.enqueue;
  jobQueue.enqueue = async (job) => { jobs.push(job); };
  try {
    const sql = mockSql(baseRoutes(active, { state: 'tutor', data: {} }));
    const bot = createBot({ sql });
    fakeApi(bot);
    await bot.handleUpdate({
      update_id: 80,
      message: {
        message_id: 80, date: 0, chat: { id: 42, type: 'private' }, from: { id: 42, is_bot: false, first_name: 'T' },
        caption: 'Shuni yeching',
        photo: [{ file_id: 'small', file_unique_id: 's', width: 90, height: 90, file_size: 2000 }, { file_id: 'big', file_unique_id: 'b', width: 1280, height: 1280, file_size: 200000 }],
      },
    });
  } finally {
    jobQueue.enqueue = original;
  }
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].fileId, 'big');
  assert.equal(jobs[0].text, 'Shuni yeching');

  useTelegramApi({ sendMessage: async () => {}, sendChatAction: async () => {} });
  let body;
  const sql = mockSql([
    ['FROM app_users WHERE id', () => [active]],
    ['SELECT chat_id FROM telegram_accounts', () => [{ chat_id: 42 }]],
  ]);
  await runTutorJob(sql, jobs[0], {
    downloadFile: async (id) => (id === 'big' ? Buffer.from('jpeg-bytes') : null),
    handleTutorRequest: async (request) => {
      body = await request.json();
      return new Response(JSON.stringify({ type: 'delta', text: 'Javob' }), { headers: { 'content-type': 'application/x-ndjson' } });
    },
  });
  assert.equal(body.messages[0].content, 'Shuni yeching');
  assert.deepEqual(body.messages[0].images, [`data:image/jpeg;base64,${Buffer.from('jpeg-bytes').toString('base64')}`]);
});
