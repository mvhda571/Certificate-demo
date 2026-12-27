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

test('the inviter gets 7 days of Pro only once per invited person', async () => {
  let rewarded = false;
  let bonuses = 0;
  const sql = mockSql([
    ['information_schema.columns', () => [{ count: 3 }]],
    ['CREATE UNIQUE INDEX', () => []],
    ['SET referred_by = tc.referred_by', () => []],
    ['SET referral_rewarded_at', () => (rewarded ? [] : (rewarded = true, [{ referred_by: REF }]))],
    ['SET pro_until', (values, query) => { bonuses += 1; assert.equal(values[0], 7); assert.match(query, /premium_until = GREATEST/); return [{ id: REF }]; }],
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

test('admins get only admin buttons, students get the student menu; admin buttons work only for admins', async () => {
  const student = { id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali' };
  const admin = { ...student, role: 'admin' };
  const run = async (account, text) => {
    const sql = mockSql([
      ['FROM app_users u', () => [{ display_name: 'Ali', role: 'student', username: 'ali_x', chat_id: 7, total: 1 }]],
      ['FROM telegram_chats', () => [{ started: 5, spammers: 1, linked: 2 }]],
      ['(SELECT count(*)::int FROM app_users WHERE role', () => [{ students: 1, bot_linked: 2, month_tiyin: 0, today_tiyin: 0 }]],
      ['DELETE FROM telegram_accounts', () => []],
      ['DELETE FROM telegram_link_codes', () => []],
      ['DELETE FROM telegram_sessions', () => []],
      ...baseRoutes(account, session),
    ]);
    const bot = createBot({ sql });
    const calls = fakeApi(bot);
    await bot.handleUpdate(textUpdate(50, 42, text));
    return { sql, reply: calls.find(({ method }) => method === 'sendMessage')?.payload };
  };
  const labels = (reply) => reply.reply_markup.keyboard.flat().map((b) => b.text);

  const adminMenu = labels((await run(admin, '/start')).reply);
  assert.deepEqual(adminMenu, ['📊 Statistika', '👥 Foydalanuvchilar', '📢 Xabar yuborish', '🌐 Sayt', '⚙️ Uzish']);
  assert.ok((await run(admin, '/start')).reply.reply_markup.keyboard.flat().find((b) => b.text === '🌐 Sayt').web_app);
  const studentMenu = labels((await run(student, '/start')).reply);
  assert.ok(studentMenu.includes('👥 Do‘stlarni taklif qilish'));
  assert.ok(!studentMenu.some((label) => adminMenu.slice(0, 3).includes(label)));

  assert.match((await run(admin, '📊 Statistika')).reply.text, /\/start bosganlar: 5/);
  assert.match((await run(admin, '👥 Foydalanuvchilar')).reply.text, /Ali — @ali_x/);
  assert.match((await run(admin, '📢 Xabar yuborish')).reply.text, /./);
  const unlinked = await run(admin, '⚙️ Uzish');
  assert.ok(unlinked.sql.ran('DELETE FROM telegram_accounts'));

  for (const text of ['📊 Statistika', '👥 Foydalanuvchilar', '📢 Xabar yuborish']) {
    const { sql, reply } = await run(student, text);
    assert.equal(sql.ran('FROM telegram_chats') || sql.ran('FROM app_users u'), false, text);
    assert.doesNotMatch(reply.text, /bosganlar|Foydalanuvchilar|auditoriya/i, text);
  }
});
