import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../server/content/biologiyaLab.json' with { type: 'json' };
import { handleBioLabRequest, parseBioAttempt, scoreBioAttempt } from '../server/platform/biolab.mjs';
import { LAB_XP_PER_STAR } from '../server/platform/lab.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const DAY = 24 * 60 * 60 * 1000;
const student = () => ({ id: 'student-1', role: 'student', status: 'active', created_at: new Date().toISOString(), trial_started_at: new Date().toISOString() });
const expired = { ...student(), trial_started_at: new Date(Date.now() - 30 * DAY).toISOString(), premium_until: null };

function mockSql(user, store = []) {
  return async (strings, ...values) => {
    const query = strings.join(' ');
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions') || query.includes('CREATE ')) return [];
    if (query.includes('AS best FROM')) return [{ best: Math.max(0, ...store.filter((r) => r.experiment === values[1]).map((r) => r.stars)) }];
    if (query.includes('INSERT INTO app_lab_usage')) return [{ used: 1 }];
    if (query.includes('FROM app_lab_usage')) return query.includes('SELECT 1') ? [{}] : [];
    if (query.includes('INSERT INTO app_lab_attempts')) {
      if (!store.some((r) => r.clientId === values[1])) store.push({ clientId: values[1], experiment: values[2], stars: values[3] });
      return [];
    }
    if (query.includes('GROUP BY experiment_id')) return [{ experiment_id: 'bio:yurak', best_stars: 2, attempts: 1, completed: true, last_at: new Date() }];
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
}

const get = (path) => new Request(`${ORIGIN}${path}`, { headers: { cookie } });
const post = (body) => new Request(`${ORIGIN}/api/biolab/attempts`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const correct = (task) => (task.t === 'find' ? task.part : task.t === 'mcq' ? task.c : 'ok');
const wrong = (task) => (task.t === 'mcq' ? (task.c + 1) % task.a.length : 'xato_javob');
const perfect = (topic) => topic.tasks.map((task, i) => ({ i, a: correct(task) }));

test('biologiya katalogi: har mavzu to\'g\'ri tuzilgan', () => {
  assert.equal(catalog.topics.length, 35);
  assert.equal(new Set(catalog.topics.map((t) => t.id)).size, 35);
  for (const topic of catalog.topics) {
    const parts = new Set(topic.parts.map((p) => p.id));
    assert.equal(topic.tasks.length, 5, topic.id);
    assert.equal(parts.size, topic.parts.length, topic.id);
    assert.ok(topic.real.length >= 3, `${topic.id}: "Haqiqiy hayotda" bo'limi`);
    for (const task of topic.tasks) {
      assert.ok(task.q, topic.id);
      if (task.t === 'find') assert.ok(parts.has(task.part), `${topic.id}: ${task.part}`);
      else if (task.t === 'mcq') assert.ok(Number.isInteger(task.c) && task.c >= 0 && task.c < task.a.length, topic.id);
      else assert.equal(task.t, 'check', topic.id);
    }
  }
});

test('biologiya lab: yulduzlar javoblardan hisoblanadi', () => {
  const topic = catalog.topics.find((t) => t.id === 'yurak');
  assert.deepEqual(scoreBioAttempt(topic, perfect(topic)), { completed: true, stars: 3, mistakes: 0, solved: 5 });
  const twoWrong = [{ i: 0, a: wrong(topic.tasks[0]) }, { i: 0, a: wrong(topic.tasks[0]) }, ...perfect(topic)];
  assert.equal(scoreBioAttempt(topic, twoWrong).stars, 2);
  const many = [...Array(5)].map(() => ({ i: 0, a: wrong(topic.tasks[0]) })).concat(perfect(topic));
  assert.equal(scoreBioAttempt(topic, many).stars, 1);
  assert.deepEqual(scoreBioAttempt(topic, perfect(topic).slice(0, 3)), { completed: false, stars: 0, mistakes: 0, solved: 3 });
  // Hali ochilmagan topshiriqqa javob berib bo'lmaydi.
  assert.equal(scoreBioAttempt(topic, [{ i: 2, a: correct(topic.tasks[2]) }]), null);
});

test('biologiya lab: noto\'g\'ri so\'rovlar rad etiladi', () => {
  assert.equal(parseBioAttempt({ clientId: 'a1', topicId: 'yoq', answers: [] }), null);
  assert.equal(parseBioAttempt({ clientId: 'a b', topicId: 'yurak', answers: [] }), null);
  assert.equal(parseBioAttempt({ clientId: 'a1', topicId: 'yurak', answers: [{ i: 9, a: 0 }] }), null);
  assert.equal(parseBioAttempt({ clientId: 'a1', topicId: 'yurak', answers: [{ i: 0, a: '<script>' }] }), null);
  assert.equal(parseBioAttempt({ clientId: 'a1', topicId: 'yurak', answers: Array(201).fill({ i: 0, a: 0 }) }), null);
  assert.ok(parseBioAttempt({ clientId: 'a1', topicId: 'yurak', answers: [{ i: 0, a: 'chapqorincha' }], durationSec: 30 }));
});

test('biologiya lab API: kirish va obuna tekshiriladi', async () => {
  assert.equal((await handleBioLabRequest(get('/api/biolab/list'), mockSql(null))).status, 401);
  assert.equal((await handleBioLabRequest(get('/api/biolab/list'), mockSql(expired))).status, 402);
  const response = await handleBioLabRequest(get('/api/biolab/list'), mockSql(student()));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).topics.length, 35);
  const results = await (await handleBioLabRequest(get('/api/biolab/attempts'), mockSql(student()))).json();
  assert.deepEqual(results.results.map((r) => [r.topicId, r.bestStars]), [['yurak', 2]]);
});

test('biologiya lab API: XP bir yulduz uchun bir marta beriladi', async () => {
  const topic = catalog.topics.find((t) => t.id === 'skelet');
  const store = [];
  const awarded = [];
  const award = async (_sql, _user, reward) => {
    if (awarded.includes(reward.eventId)) return { awarded: 0 };
    awarded.push(reward.eventId);
    return { awarded: reward.xp };
  };
  const send = (body) => handleBioLabRequest(post(body), mockSql(student(), store), { award });
  const first = await (await send({ clientId: 'c1', topicId: 'skelet', answers: perfect(topic) })).json();
  assert.equal(first.stars, 3);
  assert.equal(first.xpAwarded, 3 * LAB_XP_PER_STAR);
  const again = await (await send({ clientId: 'c2', topicId: 'skelet', answers: perfect(topic) })).json();
  assert.equal(again.xpAwarded, 0);
  assert.equal(again.bestStars, 3);
  assert.deepEqual(awarded, ['biolab:skelet:s1', 'biolab:skelet:s2', 'biolab:skelet:s3']);
  const bad = await send({ clientId: 'c3', topicId: 'skelet', answers: [{ i: 3, a: 'x' }] });
  assert.equal(bad.status, 400);
  const cross = await handleBioLabRequest(new Request(`${ORIGIN}/api/biolab/attempts`, { method: 'POST', headers: { cookie, origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: '{}' }), mockSql(student()));
  assert.equal(cross.status, 403);
});
