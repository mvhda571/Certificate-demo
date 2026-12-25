import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUserStateBody, readUserState, writeUserState, USER_STATE_MAX_CHARS } from '../server/platform/userState.mjs';

test('user state: faqat ruxsat etilgan kalitlar va hajm', () => {
  assert.equal(parseUserStateBody({ key: 'tests', data: { attempts: [] } }).key, 'tests');
  assert.equal(parseUserStateBody({ key: 'admin', data: {} }), null);
  assert.equal(parseUserStateBody({ key: 'mistakes', data: [] }), null);
  assert.equal(parseUserStateBody({ key: 'mistakes', data: { x: 'a'.repeat(USER_STATE_MAX_CHARS) } }), null);
});

test('user state: yozish va o\'qish', async () => {
  const rows = new Map();
  const sql = async (strings, ...values) => {
    const q = strings.join('?');
    if (q.includes('INSERT INTO app_user_state')) rows.set(values[1], JSON.parse(values[2]));
    if (q.includes('SELECT key, data')) return [...rows].map(([key, data]) => ({ key, data }));
    return [];
  };
  await writeUserState(sql, 'u1', parseUserStateBody({ key: 'academy', data: { streak: 3 } }));
  assert.deepEqual(await readUserState(sql, 'u1'), { state: { academy: { streak: 3 } }, versions: { academy: '' } });
});
