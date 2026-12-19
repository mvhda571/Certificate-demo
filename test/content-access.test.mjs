import assert from 'node:assert/strict';
import test from 'node:test';
import { gradeVariant, handleContentRequest, listVariants, variantQuestions } from '../server/platform/content.mjs';
import { handleAdminRequest } from '../server/platform/admin.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const DAY = 24 * 60 * 60 * 1000;

const student = (overrides = {}) => ({ id: 'student-1', role: 'student', status: 'active', created_at: new Date().toISOString(), trial_started_at: new Date().toISOString(), ...overrides });
const expired = student({ trial_started_at: new Date(Date.now() - 30 * DAY).toISOString(), premium_until: null });

function mockSql(user) {
  return async (strings) => {
    const query = strings.join(' ');
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions')) return [];
    if (query.includes('auth_rate_limits')) return [{ hit_count: 1 }];
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
}

const get = (path) => new Request(`${ORIGIN}${path}`, { headers: { cookie } });
const post = (path, body) => new Request(`${ORIGIN}${path}`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const variant = listVariants()[0].id;

test('paid test content: anonymous gets 401, expired trial gets 402', async () => {
  assert.equal((await handleContentRequest(get(`/api/tests/mock?variant=${variant}`), mockSql(null))).status, 401);
  const response = await handleContentRequest(get(`/api/tests/mock?variant=${variant}`), mockSql(expired));
  assert.equal(response.status, 402);
  assert.equal((await response.json()).error, 'subscription_required');
  assert.equal((await handleContentRequest(post('/api/tests/mock/submit', { variantId: variant, answers: {} }), mockSql(expired))).status, 402);
});

test('questions sent to the browser never include answers or explanations', async () => {
  const response = await handleContentRequest(get(`/api/tests/mock?variant=${variant}`), mockSql(student()));
  assert.equal(response.status, 200);
  const { questions } = await response.json();
  assert.ok(questions.length > 0);
  for (const question of questions) {
    assert.equal('correctOption' in question, false);
    assert.equal('explanation' in question, false);
  }
});

test('server grades the test and rejects malformed answers', async () => {
  const questions = variantQuestions(variant);
  const allWrong = gradeVariant(variant, {});
  assert.equal(allWrong.correct, 0);
  assert.equal(allWrong.total, questions.length);
  const right = Object.fromEntries(allWrong.details.map((d) => [d.id, d.correctOption]));
  const response = await handleContentRequest(post('/api/tests/mock/submit', { variantId: variant, answers: right }), mockSql(student()));
  const result = await response.json();
  assert.equal(result.correct, questions.length);
  assert.equal(result.percent, 100);
  const bad = await handleContentRequest(post('/api/tests/mock/submit', { variantId: variant, answers: { x: 'A' } }), mockSql(student()));
  assert.equal(bad.status, 400);
});

test('non-admin users cannot reach admin endpoints', async () => {
  assert.equal((await handleContentRequest(get('/api/admin/reports'), mockSql(student()))).status, 403);
  assert.equal((await handleAdminRequest(get('/api/admin/users'), mockSql(student()))).status, 403);
});

test('lessons: anonymous gets 401, expired trial gets 402, student gets the full course', async () => {
  const paths = ['/api/content/konspekt?key=fizika-7&lang=uz', '/api/content/curriculum?subject=matematika&grade=6', '/api/content/exam?subject=tarix'];
  for (const path of paths) {
    assert.equal((await handleContentRequest(get(path), mockSql(null))).status, 401, path);
    assert.equal((await handleContentRequest(get(path), mockSql(expired))).status, 402, path);
    assert.equal((await handleContentRequest(get(path), mockSql(student()))).status, 200, path);
  }
  const course = await (await handleContentRequest(get('/api/content/konspekt?key=tarix-6&lang=ru'), mockSql(student()))).json();
  assert.ok(course.topics[0].translated && course.topics[0].sections.length && course.topics[0].quiz.length);
});

test('lessons: unknown course, subject or prototype key gets 404', async () => {
  for (const path of ['konspekt?key=../../.env', 'konspekt', 'curriculum?subject=constructor&grade=name', 'curriculum?subject=matematika&grade=toString', 'exam?subject=kimyo']) {
    assert.equal((await handleContentRequest(get(`/api/content/${path}`), mockSql(student()))).status, 404, path);
  }
});
