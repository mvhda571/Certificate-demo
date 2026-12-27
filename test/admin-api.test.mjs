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

function mockSql(user, { overview = {}, analytics = [], users = [], total = 0 } = {}) {
  const queries = [];
  const sql = async (strings) => {
    const query = strings.join(' ');
    queries.push(query);
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions')) return [];
    if (query.includes('AS total_users')) return [overview];
    if (query.includes('AS user_name') || query.includes('AS events') || query.includes('AS source')) return [];
    if (query.includes('AS registered')) return [{ registered: 0, onboarded: 0, studied: 0, paid: 0 }];
    if (query.includes('WITH anchor AS')) return analytics;
    if (query.includes('AS total') && query.includes('FROM app_users')) return [{ total }];
    if (query.includes('u.target_grade')) return users;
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
  const response = await handleAdminRequest(requestWithSession('/api/admin/analytics'), sql);

  assert.equal(response.status, 403);
  assert.equal(sql.queries.some(query => query.includes('AS total_users')), false);
  assert.equal(sql.queries.some(query => query.includes('WITH anchor AS')), false);
});

test('every admin action is refused on the server for a student, before any data is touched', async () => {
  const routes = [['GET', 'overview'], ['GET', 'analytics'], ['GET', 'events'], ['GET', 'users'], ['PATCH', 'users/access'], ['DELETE', 'users/delete'], ['GET', 'feedback'], ['PATCH', 'feedback/update']];
  for (const [method, path] of routes) {
    const sql = mockSql({ id: 'student-1', role: 'student' });
    const request = new Request(`http://localhost/api/admin/${path}`, { method, headers: requestWithSession('/').headers });
    assert.equal((await handleAdminRequest(request, sql)).status, 403, `${method} ${path}`);
    assert.equal(sql.queries.length, 2, 'only the session lookup');
  }
});

test('admin endpoints return dashboard data to a user with the admin role', async () => {
  const overview = {
    total_users: 3,
    active_users: 2,
    new_users_7d: 1,
    new_feedback: 0,
    completed_lessons: 7,
    logins_24h: 4,
    visitors_24h: 3,
    logouts_24h: 2,
    active_sessions: 1,
    database_size_bytes: '1048576',
  };
  const sql = mockSql({ id: 'admin-1', role: 'admin' }, { overview });
  const response = await handleAdminRequest(requestWithSession('/api/admin/overview'), sql);

  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).overview, overview);
});

test('admin activity endpoint returns the requested chart period', async () => {
  const chart = [{ label: '2026-03-01', visits: 3, unique_users: 2, logins: 2, logouts: 1, registrations: 1 }];
  const sql = mockSql({ id: 'admin-1', role: 'admin' }, { analytics: chart });
  const response = await handleAdminRequest(requestWithSession('/api/admin/analytics?period=day'), sql);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { period: 'day', timezone: 'Asia/Tashkent', series: chart });
});

test('admin activity endpoint rejects unsupported chart periods', async () => {
  const sql = mockSql({ id: 'admin-1', role: 'admin' });
  const response = await handleAdminRequest(requestWithSession('/api/admin/analytics?period=year'), sql);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'invalid_analytics_period' });
  assert.equal(sql.queries.some(query => query.includes('WITH anchor AS')), false);
});
