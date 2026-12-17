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
  const bot = { handleUpdate: async () => { handled += 1; } };
  const update = textUpdate(77, 5, 'salom');

  const first = await handleTelegramWebhook(webhookRequest(update), { sql, bot });
  const second = await handleTelegramWebhook(webhookRequest(update), { sql, bot });

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(await second.text(), 'duplicate');
  assert.equal(handled, 1);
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
    ...baseRoutes(null),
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
    ['UPDATE telegram_link_codes', () => [{ user_id: 'u1' }]],
    ['DELETE FROM telegram_accounts', () => []],
    ['INSERT INTO telegram_accounts', () => { linked = true; return []; }],
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['FROM telegram_accounts ta', () => (linked ? [account] : [])],
    ['INSERT INTO telegram_sessions', () => []],
  ]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(textUpdate(5, 42, '/start abcdefghijklmnop'));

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
