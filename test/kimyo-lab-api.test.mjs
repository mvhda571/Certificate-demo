import assert from 'node:assert/strict';
import test from 'node:test';
import { handleLabRequest, LAB_XP_PER_STAR, parseLabAttempt } from '../server/platform/lab.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const DAY = 24 * 60 * 60 * 1000;
const student = (overrides = {}) => ({ id: 'student-1', role: 'student', status: 'active', created_at: new Date().toISOString(), trial_started_at: new Date().toISOString(), ...overrides });
const expired = student({ trial_started_at: new Date(Date.now() - 30 * DAY).toISOString(), premium_until: null });

function mockSql(user, store = []) {
  return async (strings, ...values) => {
    const query = strings.join(' ');
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions') || query.includes('CREATE ')) return [];
    if (query.includes('AS best FROM')) return [{ best: Math.max(0, ...store.filter((r) => r.experiment === values[1]).map((r) => r.stars)) }];
    if (query.includes('INSERT INTO app_lab_usage')) return [{ used: 1 }];
    if (query.includes('FROM app_lab_usage')) return query.includes('SELECT 1') ? [{}] : [];
    if (query.includes('INSERT INTO app_lab_attempts')) {
      if (!store.some((r) => r.clientId === values[1])) store.push({ clientId: values[1], experiment: values[2], stars: values[3], completed: values[4], mistakes: JSON.parse(values[5]) });
      return [];
    }
    if (query.includes('GROUP BY experiment_id')) return [{ experiment_id: 'titrlash', best_stars: 3, attempts: 2, completed: true, last_at: new Date() }];
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
}

const get = (path) => new Request(`${ORIGIN}${path}`, { headers: { cookie } });
const post = (body) => new Request(`${ORIGIN}/api/lab/attempts`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const pours = (...list) => list.flatMap(([r, n]) => Array.from({ length: n }, () => ({ type: 'pour', r })));

test('kimyo lab API: kirish va obuna tekshiriladi', async () => {
  assert.equal((await handleLabRequest(get('/api/lab/list'), mockSql(null))).status, 401);
  assert.equal((await handleLabRequest(get('/api/lab/list'), mockSql(expired))).status, 402);
  const response = await handleLabRequest(get('/api/lab/list'), mockSql(student()));
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.ok(!text.includes('"steps"') && !text.includes('"why"')); // ro'yxatda tajriba mazmuni yo'q
  const catalog = JSON.parse(text);
  assert.equal(catalog.experiments.length, 37);
});

test('kimyo lab API: noto\'g\'ri so\'rovlar rad etiladi', () => {
  assert.equal(parseLabAttempt({ clientId: 'a1', experimentId: 'yoq', actions: [] }), null);
  assert.equal(parseLabAttempt({ clientId: 'a1', experimentId: 'titrlash', actions: [{ type: 'pour', r: 'kmno4' }] }), null);
  assert.equal(parseLabAttempt({ clientId: 'a 1', experimentId: 'titrlash', actions: [] }), null);
  assert.equal(parseLabAttempt({ clientId: 'a1', experimentId: 'titrlash', actions: Array(201).fill({ type: 'heat' }) }), null);
  assert.equal(parseLabAttempt({ clientId: 'a1', experimentId: 'titrlash', actions: pours(['naoh', 1]), durationSec: 12 }).actions.length, 1);
});

test('kimyo lab API: server o\'zi baholaydi va XP har yulduz uchun bir marta', async () => {
  const store = [];
  const awarded = new Set();
  const award = async (_sql, _user, reward) => { const fresh = !awarded.has(reward.eventId); awarded.add(reward.eventId); return { awarded: fresh ? reward.xp : 0 } };
  const actions = pours(['naoh', 4], ['php', 1], ['hcl', 5]);
  // Brauzer "3 yulduz" deb yuborsa ham server harakatlardan 2 yulduz hisoblaydi.
  let res = await (await handleLabRequest(post({ clientId: 'c1', experimentId: 'titrlash', actions: [...actions, ...pours(['naoh', 1])], stars: 3 }), mockSql(student(), store), { award })).json();
  assert.equal(res.completed, true);
  assert.equal(res.stars, 2);
  assert.deepEqual(res.mistakes, ['overH']);
  assert.equal(res.xpAwarded, 2 * LAB_XP_PER_STAR);
  res = await (await handleLabRequest(post({ clientId: 'c2', experimentId: 'titrlash', actions: pours(['naoh', 4], ['php', 1], ['hcl', 4]) }), mockSql(student(), store), { award })).json();
  assert.equal(res.stars, 3);
  assert.equal(res.xpAwarded, LAB_XP_PER_STAR);
  assert.equal(res.bestStars, 3);
  res = await (await handleLabRequest(post({ clientId: 'c3', experimentId: 'titrlash', actions: pours(['naoh', 4], ['php', 1], ['hcl', 4]) }), mockSql(student(), store), { award })).json();
  assert.equal(res.xpAwarded, 0);
  const notDone = await (await handleLabRequest(post({ clientId: 'c4', experimentId: 'titrlash', actions: pours(['naoh', 2]) }), mockSql(student(), store), { award })).json();
  assert.equal(notDone.completed, false);
  assert.equal(notDone.stars, 0);
  const list = await (await handleLabRequest(get('/api/lab/attempts'), mockSql(student(), store))).json();
  assert.deepEqual(list.results[0].experimentId, 'titrlash');
  const foreign = new Request(`${ORIGIN}/api/lab/attempts`, { method: 'POST', headers: { cookie, origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal((await handleLabRequest(foreign, mockSql(student(), store))).status, 403);
});
