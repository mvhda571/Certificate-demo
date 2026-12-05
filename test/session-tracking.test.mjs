import assert from 'node:assert/strict';
import test from 'node:test';
import { createSession, hashSessionToken, recordSessionVisit, revokeSession, sessionCookieName } from '../server/platform/session.mjs';

function createSqlRecorder() {
  const calls = [];
  const sql = async (strings, ...values) => {
    calls.push({ query: strings.join(' ? '), values });
    return [];
  };
  sql.calls = calls;
  return sql;
}

test('new sessions store only a normalized country code', async () => {
  const sql = createSqlRecorder();
  await createSession(sql, 'user-1', new Request('https://academy.example'), 'uS');

  const insert = sql.calls.find(call => call.query.includes('country_code'));
  assert.ok(insert);
  assert.equal(insert.values.at(-1), 'US');
  assert.equal(insert.values.includes('203.0.113.42'), false);
  assert.ok(sql.calls.some(call => call.query.includes("interval '13 months'")));
  assert.ok(sql.calls.some(call => call.query.includes('app_session_visits')));
});

test('invalid country metadata is discarded', async () => {
  const sql = createSqlRecorder();
  await createSession(sql, 'user-1', new Request('https://academy.example'), 'US;DROP');

  const insert = sql.calls.find(call => call.query.includes('country_code'));
  assert.ok(insert);
  assert.equal(insert.values.at(-1), null);
});

test('authenticated visits are deduplicated by session and Tashkent day', async () => {
  const token = 'opaque-token';
  const request = new Request('https://academy.example/api/auth/me', {
    headers: { cookie: `${sessionCookieName(new Request('https://academy.example'))}=${token}` },
  });
  const sql = createSqlRecorder();
  await recordSessionVisit(sql, request, 'user-1');

  assert.match(sql.calls[0].query, /ON CONFLICT \(session_hash, visit_day\) DO NOTHING/);
  assert.equal(sql.calls[0].values[0], hashSessionToken(token));
  assert.equal(sql.calls[0].values.includes(token), false);
});

test('logout marks the session ended instead of deleting its analytics record', async () => {
  const request = new Request('https://academy.example/api/auth/logout', {
    headers: { cookie: `${sessionCookieName(new Request('https://academy.example'))}=opaque-token` },
  });
  const sql = createSqlRecorder();
  await revokeSession(sql, request);

  assert.match(sql.calls[0].query, /UPDATE app_sessions/);
  assert.match(sql.calls[0].query, /logged_out_at/);
  assert.doesNotMatch(sql.calls[0].query, /DELETE FROM app_sessions/);
  assert.equal(sql.calls[0].values[0], hashSessionToken('opaque-token'));
});
