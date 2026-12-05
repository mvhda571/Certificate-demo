import assert from 'node:assert/strict';
import test from 'node:test';
import { handleAdminRequest } from '../server/platform/admin.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

function requestWithSession(path, token = 'session-token') {
  const request = new Request(`http://localhost${path}`, {
    headers: token ? { cookie: `${sessionCookieName(new Request('http://localhost'))}=${token}` } : {},
  });
  return request;
}

function mockSql(user, overview = {}) {
  const queries = [];
  const sql = async (strings) => {
    const query = strings.join(' ');
    queries.push(query);
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions')) return [];
    if (query.includes('AS total_users')) return [overview];
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
  sql.queries = queries;
  return sql;
}

test('admin endpoints reject requests without a valid user session', async () => {
  const sql = mockSql(null);
  const response = await handleAdminRequest(requestWithSession('/api/admin/overview', ''), sql);

  assert.equal(response.status, 401);
  assert.equal(sql.queries.length, 0);
});

test('admin endpoints reject signed-in users without the database admin role', async () => {
  const sql = mockSql({ id: 'student-1', role: 'student' });
  const response = await handleAdminRequest(requestWithSession('/api/admin/overview'), sql);

  assert.equal(response.status, 403);
  assert.equal(sql.queries.some(query => query.includes('AS total_users')), false);
});

test('admin endpoints return dashboard data to a user with the admin role', async () => {
  const overview = {
    total_users: 3,
    active_users: 2,
    new_users_7d: 1,
    new_feedback: 0,
    completed_lessons: 7,
  };
  const sql = mockSql({ id: 'admin-1', role: 'admin' }, overview);
  const response = await handleAdminRequest(requestWithSession('/api/admin/overview'), sql);

  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).overview, overview);
});
