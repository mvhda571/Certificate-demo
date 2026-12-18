import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, callbackUpdate, fakeApi, mockSql, textUpdate } from './telegram-helpers.mjs';

const { referralFromCookie, applySignupReferral, rewardReferral } = await import('../server/platform/referral.mjs');
const { hitChatLimit } = await import('../server/telegram/store.mjs');
const { createBot } = await import('../server/telegram/bot.mjs');

const REF = '11111111-2222-4333-8444-555555555555';
const req = (cookie) => new Request('https://example.test/', { headers: cookie ? { cookie } : {} });
const session = { state: 'idle', data: {}, language: 'uz' };

test('referral cookie is accepted only as a user id; self-referral is ignored', async () => {
  assert.equal(referralFromCookie(req(`a=1; cert_ref=${REF}`)), REF);
  assert.equal(referralFromCookie(req('cert_ref=../../admin')), null);
  const sql = mockSql([['SET referred_by', () => []]]);
  await applySignupReferral(sql, req(`cert_ref=${REF}`), REF);
  assert.equal(sql.queries.length, 0);
  await applySignupReferral(sql, req(`cert_ref=${REF}`), 'new-user');
  assert.match(sql.queries[0].query, /created_at > now\(\) - interval '10 minutes'/);
});

test('the inviter gets +7 days only once per invited person', async () => {
  let rewarded = false;
  let bonuses = 0;
  const sql = mockSql([
    ['SET referred_by = tc.referred_by', () => []],
    ['SET referral_rewarded_at', () => (rewarded ? [] : (rewarded = true, [{ referred_by: REF }]))],
    ['SET premium_until', (values) => { bonuses += 1; assert.equal(values[0], 7); return [{ id: REF }]; }],
    ['SELECT chat_id FROM telegram_accounts', () => [{ chat_id: 777 }]],
  ]);
  assert.deepEqual(await rewardReferral(sql, 'u-new', 42), { referrerChatId: 777 });
  assert.equal(await rewardReferral(sql, 'u-new', 42), null);
  assert.equal(bonuses, 1);
});

test('/start ref_ID stores the inviter for the chat, but never the chat owner itself', async () => {
  for (const [account, expected] of [[null, REF], [{ id: REF, status: 'active', role: 'student', language: 'uz' }, null]]) {
    let stored;
    const sql = mockSql([
      ['INSERT INTO telegram_chats', (values) => { stored = values[2]; return []; }],
      ...baseRoutes(account, session),
    ]);
    const bot = createBot({ sql });
    fakeApi(bot);
    await bot.handleUpdate(textUpdate(40, 42, `/start ref_${REF}`));
    assert.equal(stored, expected);
    assert.equal(sql.ran('telegram_link_codes'), false);
  }
});

test('more than 20 messages a minute is recorded as spam once and blocked', async () => {
  for (const [hits, spamWrite, blocked] of [[20, false, false], [21, true, true], [22, false, true]]) {
    const sql = mockSql([['INSERT INTO auth_rate_limits', () => [{ hit_count: hits }]], ['INSERT INTO telegram_chats', () => []]]);
    assert.equal(await hitChatLimit(sql, 42), blocked);
    assert.equal(sql.ran('spam_count'), spamWrite, String(hits));
  }
});

test('/admin opens only for admins; users list shows site name and Telegram username, paged', async () => {
  const student = { id: 'u1', status: 'active', role: 'student', language: 'uz' };
  const admin = { ...student, role: 'admin' };
  const users = Array.from({ length: 10 }, (_, i) => ({ display_name: `User ${i}`, role: 'student', username: i ? `user_${i}` : null, chat_id: i ? i : null, total: 12 }));

  const studentSql = mockSql(baseRoutes(student, session));
  const studentBot = createBot({ sql: studentSql });
  const studentCalls = fakeApi(studentBot);
  await studentBot.handleUpdate(textUpdate(41, 42, '/admin'));
  assert.doesNotMatch(studentCalls[0].payload.text, /Admin panel/);

  const sql = mockSql([['FROM app_users u', () => users], ...baseRoutes(admin, session)]);
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  await bot.handleUpdate(textUpdate(42, 42, '/admin'));
  assert.match(calls[0].payload.text, /Admin panel/);
  await bot.handleUpdate(callbackUpdate(43, 42, 'ad:users'));
  const list = calls.find(({ payload }) => /Foydalanuvchilar/.test(payload.text || '')).payload;
  assert.match(list.text, /1\. User 0 — ulanmagan/);
  assert.match(list.text, /2\. User 1 — @user_1/);
  assert.deepEqual(list.reply_markup.inline_keyboard.flat().map((b) => b.callback_data), ['ad:u:1']);
});
