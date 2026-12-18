import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { fakeApi, mockSql, textUpdate } from './telegram-helpers.mjs';

const { verifyInitData, handleTelegramLogin } = await import('../server/telegram/webapp.mjs');
const { createBot } = await import('../server/telegram/bot.mjs');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;

function signInitData(fields, token = TOKEN) {
  const params = new URLSearchParams(fields);
  const check = [...params.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  params.set('hash', createHmac('sha256', secret).update(check).digest('hex'));
  return params.toString();
}

const now = Date.now();
const fields = { auth_date: String(Math.floor(now / 1000)), query_id: 'q', user: JSON.stringify({ id: 42, username: 'ali_student' }) };

test('verifyInitData accepts Telegram-signed data and rejects forged, foreign or stale data', () => {
  assert.equal(verifyInitData(signInitData(fields), TOKEN, now).id, 42);
  const forged = signInitData(fields).replace('ali_student', 'someone_else');
  assert.equal(verifyInitData(forged, TOKEN, now), null);
  assert.equal(verifyInitData(signInitData(fields, '999:other-bot'), TOKEN, now), null);
  assert.equal(verifyInitData(signInitData({ ...fields, auth_date: String(Math.floor(now / 1000) - 2 * 86400) }), TOKEN, now), null);
  assert.equal(verifyInitData('', TOKEN, now), null);
});

test('Mini App login opens a session only for a linked chat', async () => {
  const sql = mockSql([
    ['FROM app_users u WHERE lower(u.telegram)', () => []],
    ['FROM telegram_accounts ta JOIN app_users u', () => [{ id: 'u1' }]],
    ['DELETE FROM app_sessions', () => []],
    ['INSERT INTO app_sessions', () => []],
    ['INSERT INTO app_session_visits', () => []],
  ]);
  const ok = await handleTelegramLogin(new Request('https://example.test/api/auth/telegram', {
    method: 'POST', body: JSON.stringify({ initData: signInitData(fields) }),
  }), { sql });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie') || '', /=/);

  const bad = await handleTelegramLogin(new Request('https://example.test/api/auth/telegram', {
    method: 'POST', body: JSON.stringify({ initData: signInitData(fields).replace('ali_student', 'x') }),
  }), { sql });
  assert.equal(bad.status, 401);
});

function autoLinkSql(match) {
  let linked = false;
  const account = { id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali', xp: 120, streak: 3 };
  const sql = mockSql([
    ['INSERT INTO telegram_updates', () => [{ update_id: 1 }]],
    ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
    ['FROM app_users u WHERE lower(u.telegram)', (values) => (values[0] === '@ali_student' ? [match] : [])],
    ['FROM telegram_accounts ta', () => (linked ? [account] : [])],
    ['INSERT INTO telegram_accounts', () => { linked = true; return [{ chat_id: 42 }]; }],
    ['INSERT INTO telegram_sessions', () => []],
    ['FROM telegram_sessions', () => [{ state: 'idle', data: {}, language: 'uz' }]],
  ]);
  return { sql, isLinked: () => linked };
}

test('a message from the Telegram username saved in the site profile links that account', async () => {
  const { sql, isLinked } = autoLinkSql({ id: 'u1', role: 'student', status: 'active', linked: false });
  const bot = createBot({ sql });
  const calls = fakeApi(bot);
  const update = textUpdate(30, 42, 'salom');
  update.message.from.username = 'ali_student';
  await bot.handleUpdate(update);
  assert.equal(isLinked(), true);
  assert.ok(calls.some(({ payload }) => /Ali/.test(payload.text || '')));
});

test('admins and already-linked accounts are never linked by username', async () => {
  for (const match of [
    { id: 'a1', role: 'admin', status: 'active', linked: false },
    { id: 'u1', role: 'student', status: 'active', linked: true },
    { id: 'u1', role: 'student', status: 'suspended', linked: false },
  ]) {
    const { sql, isLinked } = autoLinkSql(match);
    const bot = createBot({ sql });
    fakeApi(bot);
    const update = textUpdate(31, 42, 'salom');
    update.message.from.username = 'ali_student';
    await bot.handleUpdate(update);
    assert.equal(isLinked(), false, match.role + ' ' + match.linked);
  }
});
