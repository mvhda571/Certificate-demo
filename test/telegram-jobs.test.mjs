import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, fakeApi, mockSql, textUpdate } from './telegram-helpers.mjs';

const { planMessages, runCron, handleWorkerRequest, tashkentHour, MAX_AUTO_PER_DAY } = await import('../server/telegram/jobs.mjs');
const { useTelegramApi } = await import('../server/telegram/notify.mjs');
const { createBot } = await import('../server/telegram/bot.mjs');

// 2026-12-17 08:00 Toshkent = 03:00 UTC.
const MORNING = Date.parse('2026-12-17T03:00:00Z');
const EVENING = Date.parse('2026-12-17T16:00:00Z');

const user = (extra = {}) => ({
  id: 'u1', chat_id: 900, language: 'uz', role: 'student', reminder_enabled: true, reminder_hour: 8,
  trial_started_at: '2026-12-01T00:00:00Z', premium_until: null, created_at: '2026-12-01T00:00:00Z',
  streak: 0, last_study_date: null, exam_date: null, ...extra,
});

test('cron schedule hours (UTC) map to the Tashkent reminder hours', () => {
  const hours = [3, 9, 14, 16].map((utc) => tashkentHour(new Date(Date.UTC(2026, 11, 17, utc))));
  assert.deepEqual(hours, [8, 14, 19, 21]);
});

test('morning plan orders subscription before exam before reminder', () => {
  // Sinov 10 kun: 2026-12-09 dan boshlangan bo'lsa 2026-12-19 da tugaydi — 2 kun qoldi.
  const plan = planMessages(user({ trial_started_at: '2026-12-09T05:00:00Z', exam_date: '2026-12-24' }), 8, MORNING);
  assert.deepEqual(plan, ['trial_2d', 'exam_7', 'reminder']);

  const paid = planMessages(user({ premium_until: '2026-12-20T10:00:00Z', exam_date: '2027-01-16' }), 8, MORNING);
  assert.deepEqual(paid, ['sub_3d', 'exam_30', 'reminder']);
});

test('no reminder for a student who already studied today; streak warning replaces the 21:00 reminder', () => {
  assert.deepEqual(planMessages(user({ last_study_date: '2026-12-17' }), 8, MORNING), []);
  const evening = planMessages(user({ reminder_hour: 21, streak: 5, last_study_date: '2026-12-16' }), 21, EVENING);
  assert.deepEqual(evening, ['streak_freeze']);
  const at = (frozen_on, hour, time) => planMessages(user({ reminder_hour: hour, streak: 5, last_study_date: '2026-12-16', frozen_on }), hour, time);
  // Muzlatish shu hafta ishlatilgan bo'lsa «o'chadi», 7 kun o'tgan bo'lsa yana «muzlaydi».
  assert.deepEqual(at('2026-12-16', 21, EVENING), ['streak_risk']);
  assert.deepEqual(at('2026-12-11', 21, EVENING), ['streak_risk']);
  assert.deepEqual(at('2026-12-10', 21, EVENING), ['streak_freeze']);
  assert.deepEqual(at('2026-12-16', 8, MORNING), ['streak_frozen']);
  assert.deepEqual(planMessages(user({ reminder_hour: 21, reminder_enabled: false }), 21, EVENING), []);
});

test('cron sends at most two automatic messages per student per day, most important first', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chatId, text) => { sent.push({ chatId, text }); } });
  const claimed = [];
  const sql = mockSql([
    ['FROM telegram_accounts ta', () => [user({ trial_started_at: '2026-12-09T05:00:00Z', exam_date: '2026-12-24' })]],
    ['FROM telegram_notifications WHERE day', () => []],
    ['INSERT INTO telegram_notifications', ([, kind]) => { claimed.push(kind); return [{ kind }]; }],
  ]);
  const result = await runCron(sql, 8, MORNING);

  assert.equal(MAX_AUTO_PER_DAY, 2);
  assert.deepEqual(claimed, ['trial_2d', 'exam_7']);
  assert.equal(result.sent, 2);
  assert.match(sent[0].text, /2 kun qoldi/);
});

test('a streak warning is sent even when the daily limit is used up', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chatId, text) => { sent.push(text); } });
  const sql = mockSql([
    ['FROM telegram_accounts ta', () => [user({ streak: 5, last_study_date: '2026-12-16' })]],
    ['FROM app_study_days WHERE frozen', () => [{ user_id: 'u1', day: '2026-12-16' }]],
    ['FROM telegram_notifications WHERE day', () => [{ user_id: 'u1', sent: 2 }]],
    ['INSERT INTO telegram_notifications', ([, kind]) => [{ kind }]],
  ]);
  assert.equal((await runCron(sql, 8, MORNING)).sent, 1);
  assert.match(sent[0], /muzlatib saqlandi/);
});

test('cron skips a student who already got two messages today and a message already claimed', async () => {
  useTelegramApi({ sendMessage: async () => { throw new Error('should not send'); } });
  const sql = mockSql([
    ['FROM telegram_accounts ta', () => [user(), user({ id: 'u2', chat_id: 901 })]],
    ['FROM telegram_notifications WHERE day', () => [{ user_id: 'u1', sent: 2 }]],
    ['INSERT INTO telegram_notifications', () => []],
  ]);
  const result = await runCron(sql, 8, MORNING);
  assert.equal(result.sent, 0);
  assert.equal(sql.queries.filter(({ query }) => query.includes('INSERT INTO telegram_notifications')).length, 1);
});

test('a 403 from Telegram marks the chat blocked', async () => {
  useTelegramApi({ sendMessage: async () => { const error = new Error('Forbidden'); error.error_code = 403; throw error; } });
  const sql = mockSql([
    ['FROM telegram_accounts ta', () => [user()]],
    ['FROM telegram_notifications WHERE day', () => []],
    ['INSERT INTO telegram_notifications', ([, kind]) => [{ kind }]],
    ['UPDATE telegram_accounts SET blocked = true', () => []],
  ]);
  await runCron(sql, 8, MORNING);
  assert.equal(sql.ran('UPDATE telegram_accounts SET blocked = true'), true);
});

test('background worker refuses requests without the internal secret', async () => {
  const sql = mockSql([]);
  for (const secret of [undefined, 'guess']) {
    const response = await handleWorkerRequest(new Request('https://example.test/.netlify/functions/telegram-worker-background', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(secret ? { 'x-internal-secret': secret } : {}) },
      body: JSON.stringify({ job: 'broadcast', audience: 'all', text: 'spam' }),
    }), { sql });
    assert.equal(response.status, 401);
  }
  assert.equal(sql.queries.length, 0);
});

test('/stats and /broadcast are hidden from non-admin accounts', async () => {
  const sql = mockSql(baseRoutes({ id: 'u1', status: 'active', role: 'student', language: 'uz' }));
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(textUpdate(30, 42, '/stats'));
  await bot.handleUpdate(textUpdate(31, 42, '/broadcast'));

  assert.equal(sql.ran('payment_transactions'), false);
  assert.equal(calls.length, 2);
  for (const { payload } of calls) assert.match(payload.text, /Tushunmadim/);
});
