import assert from 'node:assert/strict';
import test from 'node:test';
import { handleEventsRequest, normalizePath } from '../server/platform/events.mjs';

const ORIGIN = 'https://certificate-academy.uz';
const post = (body, headers = {}) => new Request(`${ORIGIN}/api/events`, {
  method: 'POST',
  headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-nf-client-connection-ip': headers.ip || '1.1.1.1', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
const fakeSql = () => {
  const inserts = [];
  const sql = async (strings, ...values) => {
    if (strings.join('?').includes('INSERT INTO app_client_events')) inserts.push(values);
    return [];
  };
  return { sql, inserts };
};

test('event paths drop query, hash and id-like segments', () => {
  assert.equal(normalizePath('/tests/1234567?email=a@b.uz#x'), '/tests/:id');
  assert.equal(normalizePath('/u/3f2504e0-4f89-11d3-9a0c-0305e82c3301/x'), '/u/:id/x');
  assert.equal(normalizePath('/subjects/tarix/grade/5'), '/subjects/tarix/grade/5');
});

test('page views and errors are stored without personal data', async () => {
  const { sql, inserts } = fakeSql();
  const response = await handleEventsRequest(post({ events: [
    { kind: 'page', path: '/profile?token=secret' },
    { kind: 'error', path: '/tests', message: 'window: boom', stack: 'at x' },
  ] }, { ip: '2.2.2.2' }), { sql });
  assert.equal(response.status, 202);
  assert.deepEqual(inserts.map((values) => values.slice(0, 3)), [['page', '/profile', ''], ['error', '/tests', 'window: boom']]);
  assert.doesNotMatch(JSON.stringify(inserts), /secret|2\.2\.2\.2/);
});

test('events endpoint rejects other origins, bad input and floods', async () => {
  const { sql } = fakeSql();
  assert.equal((await handleEventsRequest(post({ events: [{ kind: 'page', path: '/' }] }, { origin: 'https://evil.example' }), { sql })).status, 403);
  assert.equal((await handleEventsRequest(post({ events: [{ kind: 'click', path: '/' }] }, { ip: '3.3.3.3' }), { sql })).status, 400);
  assert.equal((await handleEventsRequest(post('{', { ip: '3.3.3.3' }), { sql })).status, 400);
  const statuses = [];
  for (let i = 0; i < 32; i++) statuses.push((await handleEventsRequest(post({ events: [{ kind: 'page', path: '/' }] }, { ip: '4.4.4.4' }), { sql })).status);
  assert.equal(statuses.filter((status) => status === 429).length, 2);
});
