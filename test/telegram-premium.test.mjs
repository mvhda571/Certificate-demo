import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, callbackUpdate, fakeApi, mockSql } from './telegram-helpers.mjs';

const { createBot } = await import('../server/telegram/bot.mjs');
const { useTelegramApi } = await import('../server/telegram/notify.mjs');
const { reviewPremiumRequest } = await import('../server/platform/premium.mjs');

const REQUEST_ID = '11111111-2222-4333-8444-555555555555';
const admin = { id: 'admin-1', status: 'active', role: 'admin', language: 'uz', display_name: 'Admin' };
const student = { id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali', trial_started_at: new Date().toISOString() };

// notify.mjs dagi xabarlar tarmoqqa chiqmasdan yoziladi.
function stubNotifications() {
  const sent = [];
  useTelegramApi({
    sendMessage: async (chatId, text) => { sent.push({ chatId, text }); },
    sendPhoto: async (chatId) => { sent.push({ chatId, photo: true }); },
  });
  return sent;
}

// Tasdiqlash CTE'si faqat birinchi chaqiruvda qator qaytaradi (status = 'pending' sharti).
function approvalSql(account) {
  let approvals = 0;
  const sql = mockSql([
    ...baseRoutes(account),
    ['information_schema', () => [{ count: 3 }]],
    ['CREATE UNIQUE INDEX', () => []],
    ['WITH reviewed AS', () => (approvals++ === 0
      ? [{ id: REQUEST_ID, user_id: 'u1', status: 'approved', amount_som: 30000, premium_until: '2027-01-16T10:00:00Z' }]
      : [])],
    ['SELECT chat_id, language FROM telegram_accounts', () => [{ chat_id: 900, language: 'uz' }]],
  ]);
  return sql;
}

test('a non-admin pressing the approve button changes nothing', async () => {
  const sent = stubNotifications();
  const sql = approvalSql(student);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  await bot.handleUpdate(callbackUpdate(20, 42, `rv:a:${REQUEST_ID}`));
  await bot.handleUpdate(callbackUpdate(21, 42, `rv:r:${REQUEST_ID}`));

  assert.equal(sql.ran('UPDATE premium_requests'), false);
  assert.equal(sql.queries.some(({ values }) => values.includes('await_reject_reason')), false);
  assert.equal(sent.length, 0);
  const answers = calls.filter(({ method }) => method === 'answerCallbackQuery');
  assert.equal(answers.length, 2);
  for (const { payload } of answers) assert.match(payload.text, /faqat administrator/);
});

test('approving a receipt twice extends the subscription once and notifies the student once', async () => {
  const sent = stubNotifications();
  const sql = approvalSql(admin);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);

  await bot.handleUpdate(callbackUpdate(22, 7, `rv:a:${REQUEST_ID}`));
  await bot.handleUpdate(callbackUpdate(23, 7, `rv:a:${REQUEST_ID}`));

  const approvals = sql.queries.filter(({ query }) => query.includes('WITH reviewed AS'));
  assert.equal(approvals.length, 2);
  // premium_until faqat "pending" holatdagi so'rov uchun uzayadi — ikkinchisi hech narsa qaytarmaydi.
  assert.match(approvals[0].query, /status = 'pending'/);
  assert.equal(sent.filter(({ chatId }) => chatId === 900).length, 1);
  assert.match(sent[0].text, /tasdiqlandi/);
  const answers = calls.filter(({ method }) => method === 'answerCallbackQuery').map(({ payload }) => payload.text);
  assert.equal(answers[0], 'Tasdiqlandi');
  assert.match(answers[1], /allaqachon ko‘rib chiqilgan/);
});

test('a review made on the website also notifies the student in Telegram', async () => {
  const sent = stubNotifications();
  const sql = mockSql([
    ['UPDATE premium_requests', () => [{ id: REQUEST_ID, user_id: 'u1', status: 'rejected', admin_note: 'Summa <noto‘g‘ri>' }]],
    ['SELECT chat_id, language FROM telegram_accounts', () => [{ chat_id: 900, language: 'uz' }]],
  ]);
  await reviewPremiumRequest(sql, admin, { id: REQUEST_ID, action: 'reject', note: 'Summa <noto‘g‘ri>' });

  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /Summa &lt;noto‘g‘ri&gt;/);
});

test('rejecting without a reason is refused before touching the database', async () => {
  const sql = mockSql([]);
  await assert.rejects(reviewPremiumRequest(sql, admin, { id: REQUEST_ID, action: 'reject', note: ' ' }), { code: 'reject_reason_required' });
  assert.equal(sql.queries.length, 0);
});
