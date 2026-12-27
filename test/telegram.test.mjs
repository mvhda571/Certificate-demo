import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, callbackUpdate, fakeApi, mockSql, textUpdate } from './telegram-helpers.mjs';

const { handleTelegramWebhook } = await import('../server/telegram/webhook.mjs');
const { consumeLinkCode } = await import('../server/telegram/store.mjs');
const { createBot } = await import('../server/telegram/bot.mjs');

const webhookRequest = (update, secret = 'webhook-secret') => new Request('https://example.test/api/telegram/webhook', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(secret ? { 'x-telegram-bot-api-secret-token': secret } : {}) },
  body: JSON.stringify(update),
});

test('webhook rejects a wrong or missing secret token with 401 before touching the database', async () => {
  const sql = mockSql([]);
  let handled = 0;
  const bot = { handleUpdate: async () => { handled += 1; } };

  for (const secret of ['wrong-secret', '']) {
    const response = await handleTelegramWebhook(webhookRequest(textUpdate(1, 1, 'hi'), secret), { sql, bot });
    assert.equal(response.status, 401);
  }
  assert.equal(sql.queries.length, 0);
  assert.equal(handled, 0);
});

test('webhook handles a repeated update_id only once', async () => {
  const seen = new Set();
  const sql = mockSql([
    ['INSERT INTO telegram_updates', ([id]) => (seen.has(id) ? [] : (seen.add(id), [{ update_id: id }]))],
  ]);
  let handled = 0;
  const bot = { api: { sendChatAction: async () => {} }, handleUpdate: async () => { handled += 1; } };
  const update = textUpdate(77, 5, 'salom');

  const first = await handleTelegramWebhook(webhookRequest(update), { sql, bot });
  const second = await handleTelegramWebhook(webhookRequest(update), { sql, bot });

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(await second.text(), 'duplicate');
  assert.equal(handled, 1);
});

test('a button is answered and "typing" is shown before the database wakes up, and Telegram retries get no second reply', async () => {
  const seen = new Set();
  let wake;
  const sql = mockSql([
    ['INSERT INTO telegram_updates', async ([id]) => {
      await new Promise((resolve) => { wake = resolve; });
      return seen.has(id) ? [] : (seen.add(id), [{ update_id: id }]);
    }],
    ...baseRoutes(null, { state: 'idle', data: {}, language: 'uz' }),
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  const send = async (update) => {
    const pending = handleTelegramWebhook(webhookRequest(update), { sql, bot });
    await new Promise((resolve) => setTimeout(resolve, 20));
    const early = calls.map(({ method }) => method);
    wake();
    await pending;
    return early;
  };

  assert.deepEqual(await send(callbackUpdate(301, 42, 'cd')), ['answerCallbackQuery']);
  assert.deepEqual(calls.map(({ method }) => method), ['answerCallbackQuery', 'sendMessage']);
  await send(callbackUpdate(301, 42, 'cd'));
  assert.equal(calls.filter(({ method }) => method === 'sendMessage').length, 1);

  calls.length = 0;
  assert.deepEqual(await send(textUpdate(302, 42, 'Pifagor teoremasi nima?')), ['sendChatAction']);

  // Eski savol tugmasi: "soat" allaqachon o'chirilgan, izoh oddiy xabar bo'lib keladi.
  calls.length = 0;
  await send(callbackUpdate(303, 42, 'qa:abcdef12:0:1'));
  assert.deepEqual(calls.map(({ method }) => method), ['answerCallbackQuery', 'sendMessage']);
  assert.match(calls[1].payload.text, /javob berilgan/);

  // Admin tugmasidagi ogohlantirish oynasi saqlanadi.
  calls.length = 0;
  assert.deepEqual(await send(callbackUpdate(304, 42, 'ad:stats')), []);
  assert.equal(calls[0].payload.show_alert, true);
});

test('over the per-minute limit nothing is sent after the instant acknowledgement', async () => {
  const sql = mockSql([['INSERT INTO auth_rate_limits', () => [{ hit_count: 22 }]], ...baseRoutes()]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await handleTelegramWebhook(webhookRequest(callbackUpdate(310, 42, 'cd')), { sql, bot });
  await handleTelegramWebhook(webhookRequest(textUpdate(311, 42, '/help')), { sql, bot });
  assert.deepEqual(calls.map(({ method }) => method), ['answerCallbackQuery', 'sendChatAction']);
});

test('link codes: expired and already used codes are refused and never re-marked', async () => {
  const now = Date.parse('2026-12-17T10:00:00Z');
  const expiredSql = mockSql([
    ['FROM telegram_link_codes', () => [{ user_id: 'u1', expires_at: '2026-12-17T09:59:00Z', used_at: null }]],
  ]);
  assert.deepEqual(await consumeLinkCode(expiredSql, 'abcdefghijklmnop', now), { error: 'expired' });
  assert.equal(expiredSql.ran('UPDATE telegram_link_codes'), false);

  const usedSql = mockSql([
    ['FROM telegram_link_codes', () => [{ user_id: 'u1', expires_at: '2026-12-17T10:05:00Z', used_at: '2026-12-17T09:58:00Z' }]],
  ]);
  assert.deepEqual(await consumeLinkCode(usedSql, 'abcdefghijklmnop', now), { error: 'used' });
  assert.equal(usedSql.ran('UPDATE telegram_link_codes'), false);

  // Ikkita parallel /start: SELECT ikkalasida ham "ishlatilmagan" ko'rsatadi, lekin UPDATE faqat bittasiga qator qaytaradi.
  let updates = 0;
  const raceSql = mockSql([
    ['SELECT user_id, expires_at, used_at', () => [{ user_id: 'u1', expires_at: '2026-12-17T10:05:00Z', used_at: null }]],
    ['UPDATE telegram_link_codes', () => (updates++ === 0 ? [{ user_id: 'u1' }] : [])],
  ]);
  assert.deepEqual(await consumeLinkCode(raceSql, 'abcdefghijklmnop', now), { userId: 'u1' });
  assert.deepEqual(await consumeLinkCode(raceSql, 'abcdefghijklmnop', now), { error: 'used' });
});

test('/start with an expired link code does not link the chat', async () => {
  const sql = mockSql([
    ...baseRoutes(null, { state: 'idle', data: {}, language: 'uz' }),
    ['FROM telegram_link_codes', () => [{ user_id: 'u1', expires_at: '2020-01-01T00:00:00Z', used_at: null }]],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(textUpdate(2, 42, '/start abcdefghijklmnop'));

  assert.equal(sql.ran('INSERT INTO telegram_accounts'), false);
  assert.match(calls.find(({ method }) => method === 'sendMessage').payload.text, /muddati tugagan/);
});

test('/start with a valid code links the chat and shows the menu', async () => {
  let linked = false;
  const account = { id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali <b>' };
  const sql = mockSql([
    ['SELECT user_id, expires_at, used_at', () => [{ user_id: 'u1', expires_at: '2999-01-01T00:00:00Z', used_at: null }]],
    ['u.telegram FROM telegram_link_codes', () => [{ user_id: 'u1', expires_at: '2999-01-01T00:00:00Z', used_at: null, telegram: ' @Ali_Student ' }]],
    ['UPDATE telegram_link_codes', () => [{ user_id: 'u1' }]],
    ['DELETE FROM telegram_accounts', () => []],
    ['INSERT INTO telegram_accounts', () => { linked = true; return []; }],
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['INSERT INTO telegram_chats', () => []],
    ['information_schema.columns', () => [{ count: 3 }]],
    ['CREATE UNIQUE INDEX', () => []],
    ['SET referred_by = tc.referred_by', () => []],
    ['SET referral_rewarded_at', () => []],
    ['FROM telegram_accounts ta', () => (linked ? [account] : [])],
    ['INSERT INTO telegram_sessions', () => []],
    ['FROM telegram_sessions', () => [{ state: 'idle', data: {}, language: 'uz' }]],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  const update = textUpdate(5, 42, '/start abcdefghijklmnop');
  update.message.from.username = 'ali_student';
  await bot.handleUpdate(update);

  assert.equal(linked, true);
  const message = calls.find(({ method }) => method === 'sendMessage').payload;
  // Ism HTML'ga qo'yilishidan oldin escape qilinadi.
  assert.match(message.text, /Ali &lt;b&gt;/);
  assert.ok(message.reply_markup.keyboard);
});

test('bot ignores group chats and suspended accounts get no menu', async () => {
  const sql = mockSql(baseRoutes({ id: 'u1', status: 'suspended', role: 'student', language: 'uz' }));
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  const group = textUpdate(3, -100, '/start');
  group.message.chat = { id: -100, type: 'group', title: 'g' };
  await bot.handleUpdate(group);
  assert.equal(calls.length, 0);
  assert.equal(sql.queries.length, 0);

  await bot.handleUpdate(callbackUpdate(4, 42, 'unlink'));
  assert.equal(sql.ran('DELETE FROM telegram_accounts'), false);
  assert.match(calls.find(({ method }) => method === 'sendMessage').payload.text, /bloklangan/);
});

test('first /start asks for a language, then continues in the chosen language', async () => {
  let session = null;
  const sql = mockSql([
    ['INSERT INTO telegram_updates', () => [{ update_id: 1 }]],
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['INSERT INTO telegram_chats', () => []],
    ['SET referred_by = tc.referred_by', () => []],
    ['SET referral_rewarded_at', () => []],
    ['FROM telegram_accounts ta', () => []],
    ['INSERT INTO telegram_sessions (chat_id, language)', (values) => { session = { ...(session || { state: 'idle', data: {} }), language: values[1] }; return []; }],
    ['INSERT INTO telegram_sessions', (values) => { session = { ...session, state: values[1], data: JSON.parse(values[2]) }; return []; }],
    ['FROM telegram_sessions', () => (session ? [session] : [])],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  await bot.handleUpdate(textUpdate(10, 42, '/start'));
  const picker = calls.find(({ method }) => method === 'sendMessage').payload;
  assert.match(picker.text, /Tilni tanlang/);
  assert.deepEqual(picker.reply_markup.inline_keyboard.flat().map((b) => b.callback_data), ['lang:uz', 'lang:ru', 'lang:en']);

  calls.length = 0;
  await bot.handleUpdate(callbackUpdate(11, 42, 'lang:ru'));
  assert.equal(session.language, 'ru');
  assert.ok(calls.some(({ method, payload }) => method === 'sendMessage' && /Здравствуйте/.test(payload.text)));

  // Ikkinchi /start endi til so'ramaydi.
  calls.length = 0;
  await bot.handleUpdate(textUpdate(12, 42, '/start'));
  assert.match(calls.find(({ method }) => method === 'sendMessage').payload.text, /Здравствуйте/);
});

test('rating shows the top students and exam date saves to the same column as the website', async () => {
  const account = { id: 'u1', status: 'active', role: 'student', language: 'uz', xp: 5, display_name: 'Ali' };
  let session = { state: 'idle', data: {}, language: 'uz' };
  let savedExam;
  const sql = mockSql([
    ['INSERT INTO telegram_updates', () => [{ update_id: 1 }]],
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['INSERT INTO telegram_chats', () => []],
    ['SET referred_by = tc.referred_by', () => []],
    ['SET referral_rewarded_at', () => []],
    ['FROM telegram_accounts ta', () => [account]],
    ['ORDER BY xp DESC', () => [{ id: 'u2', display_name: 'Vali & Ali', xp: 900 }, { id: 'u3', display_name: 'Ali 901234567', nickname: 'Burgut', xp: 800 }]],
    ['count(*)::int + 1 AS place', () => [{ place: 7 }]],
    ['UPDATE app_users SET exam_date', (values) => { savedExam = values[0]; return []; }],
    ['INSERT INTO telegram_sessions', (values) => { session = { ...session, state: values[1], data: JSON.parse(values[2]) }; return []; }],
    ['FROM telegram_sessions', () => [session]],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  await bot.handleUpdate(textUpdate(20, 42, '🏆 Reyting'));
  const text = calls.find(({ method }) => method === 'sendMessage').payload.text;
  assert.match(text, /🥇 Vali &amp; Ali — 900 XP\n🥈 Burgut — 800 XP/);
  assert.match(text, /7-o‘rin/);

  session = { ...session, state: 'exam' };
  calls.length = 0;
  await bot.handleUpdate(textUpdate(21, 42, '2027-13-40'));
  assert.equal(savedExam, undefined);
  assert.match(calls[0].payload.text, /noto‘g‘ri/);

  await bot.handleUpdate(textUpdate(22, 42, '2027-05-20'));
  assert.equal(savedExam, '2027-05-20');
  assert.equal(session.state, 'idle');
});

test('/start code is refused with a clear reason and is not used up', async () => {
  const cases = [
    ['someone_else', '@ali_student', null, /Profilda: @ali_student, siz: @someone_else/],
    [undefined, '@ali_student', null, /username yo‘q/],
    ['ali_student', '', null, /profilda Telegram username yozilmagan/],
    ['ali_student', '@ali_student', { id: 'u2', status: 'active', role: 'student', language: 'uz' }, /boshqa sayt akkauntiga/],
  ];
  for (const [username, profile, account, reason] of cases) {
    const sql = mockSql([
      ...baseRoutes(account, { state: 'idle', data: {}, language: 'uz' }),
      ['u.telegram FROM telegram_link_codes', () => [{ user_id: 'u1', expires_at: '2999-01-01T00:00:00Z', used_at: null, telegram: profile }]],
    ]);
    const bot = createBot({ sql });
    const calls = fakeApi(bot);
    const update = textUpdate(6, 42, '/start abcdefghijklmnop');
    if (username) update.message.from.username = username;
    await bot.handleUpdate(update);
    assert.equal(sql.ran('INSERT INTO telegram_accounts'), false, String(username));
    assert.equal(sql.ran('UPDATE telegram_link_codes'), false, 'code must not be used up');
    assert.match(calls.find(({ method }) => method === 'sendMessage').payload.text, reason);
  }
});
