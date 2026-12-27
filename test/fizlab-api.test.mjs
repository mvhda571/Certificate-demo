import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../server/content/fizikaLab.mjs';
import { handleFizLabRequest, parseFizAttempt, scoreFizAttempt } from '../server/platform/fizlab.mjs';
import { LAB_XP_PER_STAR } from '../server/platform/lab.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const student = () => ({ id: 'student-1', role: 'student', status: 'active', created_at: new Date().toISOString(), trial_started_at: new Date().toISOString() });
const expired = { ...student(), trial_started_at: new Date(Date.now() - 30 * 86_400_000).toISOString(), premium_until: null };
function mockSql(user, store = []) {
  return async (strings, ...values) => {
    const query = strings.join(' ');
    if (query.includes('SELECT u.*')) return user ? [user] : [];
    if (query.includes('UPDATE app_sessions') || query.includes('CREATE ')) return [];
    if (query.includes('AS best FROM')) return [{ best: Math.max(0, ...store.filter((r) => r.experiment === values[1]).map((r) => r.stars)) }];
    if (query.includes('INSERT INTO app_lab_usage')) return [{ used: 1 }];
    if (query.includes('FROM app_lab_usage')) return query.includes('SELECT 1') ? [{}] : [];
    if (query.includes('INSERT INTO app_lab_attempts')) { store.push({ clientId: values[1], experiment: values[2], stars: values[3] }); return []; }
    if (query.includes("LIKE 'fiz:%'")) return [{ experiment_id: 'fiz:oddiy', best_stars: 2, attempts: 1, completed: true, last_at: new Date() }];
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
}
const get = (path) => new Request(`${ORIGIN}${path}`, { headers: { cookie } });
const post = (body) => new Request(`${ORIGIN}/api/fizlab/attempts`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const topic = (id) => catalog.topics.find((t) => t.id === id);
const circuit = { w: [['B1.p', 'S1.a'], ['S1.b', 'L1.a'], ['L1.b', 'B1.n']], st: { S1: 1 } };
const oddiy = [{ i: 0, a: circuit }, { i: 1, a: 1 }, { i: 2, a: 2 }, { i: 3, a: 1 }];

test('fizika lab: server zanjirni o\'zi hisoblaydi', () => {
  const t = topic('oddiy'), score = (answers) => scoreFizAttempt(t, parseFizAttempt({ clientId: 'c', topicId: 'oddiy', answers }).answers);
  assert.deepEqual(score(oddiy), { completed: true, stars: 3, mistakes: 0, solved: 4 });
  assert.equal(score([{ i: 0, a: 'boom' }, ...oddiy]).stars, 2);
  assert.equal(score([{ i: 0, a: { ...circuit, st: { S1: 0 } } }]).mistakes, 1);
  assert.equal(score([{ i: 0, a: { w: [['B1.p', 'B1.n']], st: {} } }]).solved, 0);
  assert.equal(score([{ i: 0, a: 'ok' }]).solved, 0);
});

test('fizika lab: son, sozlash, qism va tartib javoblari', () => {
  const run = (id, answers) => { const p = parseFizAttempt({ clientId: 'c', topicId: id, answers }); return p && scoreFizAttempt(p.topic, p.answers); };
  assert.equal(run('mayatnik', [{ i: 0, a: { l: 99, m: 100, a: 10, pl: 0 } }]).solved, 1);
  assert.equal(run('mayatnik', [{ i: 0, a: { l: 60, m: 100, a: 10, pl: 0 } }]).mistakes, 1);
  assert.equal(run('mayatnik', [{ i: 0, a: { l: 99 } }]), null);
  assert.equal(run('prujina', [{ i: 0, a: 40.3 }]).solved, 1);
  assert.equal(run('ledlampa', [{ i: 0, a: 'drayver' }, { i: 1, a: 'sokol' }]).mistakes, 1);
  assert.equal(run('choynak', [{ i: 0, a: 'termostat' }, { i: 1, a: 'isitkich' }, { i: 2, a: 360 }, { i: 3, a: '01234' }]).stars, 3);
});

test('fizika lab: noto\'g\'ri so\'rovlar rad etiladi', () => {
  const bad = (o) => assert.equal(parseFizAttempt({ clientId: 'a1', topicId: 'oddiy', answers: [], ...o }), null);
  bad({ topicId: 'yoq' }); bad({ topicId: 'erkin' }); bad({ clientId: 'a b' }); bad({ answers: [{ i: 9, a: 0 }] });
  bad({ answers: [{ i: 0, a: '<script>' }] }); bad({ answers: [{ i: 0, a: { w: [['X.p', 'B1.n']] } }] });
  bad({ answers: Array(13).fill({ i: 0, a: circuit }) }); bad({ answers: [{ i: 0, a: { w: [['B1.p', 'S1.a']], st: { S1: 'x' } } }] });
});

test('fizika lab API: kirish, obuna, XP bir marta', async () => {
  assert.equal((await handleFizLabRequest(get('/api/fizlab/list'), mockSql(null))).status, 401);
  assert.equal((await handleFizLabRequest(get('/api/fizlab/list'), mockSql(expired))).status, 402);
  assert.equal((await (await handleFizLabRequest(get('/api/fizlab/list'), mockSql(student()))).json()).topics.length, catalog.topics.length);
  assert.deepEqual((await (await handleFizLabRequest(get('/api/fizlab/attempts'), mockSql(student()))).json()).results.map((r) => [r.topicId, r.bestStars]), [['oddiy', 2]]);
  const seen = new Set(), award = async (_s, _u, r) => { if (seen.has(r.eventId)) return { awarded: 0 }; seen.add(r.eventId); return { awarded: r.xp }; }, store = [];
  const send = async (clientId) => (await handleFizLabRequest(post({ clientId, topicId: 'oddiy', answers: oddiy }), mockSql(student(), store), { award })).json();
  assert.equal((await send('c1')).xpAwarded, 3 * LAB_XP_PER_STAR);
  assert.equal((await send('c2')).xpAwarded, 0);
  assert.deepEqual([...seen], ['fizlab:oddiy:s1', 'fizlab:oddiy:s2', 'fizlab:oddiy:s3']);
});
