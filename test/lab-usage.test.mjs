import assert from 'node:assert/strict';
import test from 'node:test';
import { handleBioLabRequest } from '../server/platform/biolab.mjs';
import { handleFizLabRequest } from '../server/platform/fizlab.mjs';
import { handleLabRequest } from '../server/platform/lab.mjs';
import { periodEnd } from '../server/platform/labUsage.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';
import { expired, legacy, paid, pro, trial } from './pro-helpers.mjs';

// Hisobning o'zi (30 daqiqa, yangi davr, parallel bosish) Postgres so'rovida; bu yerda API uning javobiga qanday qarashi.
const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const LABS = [[handleLabRequest, 'lab', 'titrlash', 'titrlash'], [handleBioLabRequest, 'biolab', 'yurak', 'bio:yurak'], [handleFizLabRequest, 'fizlab', 'oddiy', 'fiz:oddiy']];

function mockSql(account, { opened = true, missing = false, row = null } = {}) {
  const calls = [];
  const sql = async (strings, ...values) => {
    const query = strings.join('?');
    if (query.includes('SELECT u.*')) return [account];
    if (/UPDATE app_sessions|CREATE /.test(query)) return [];
    if (query.includes('app_lab_usage')) {
      calls.push(values);
      if (missing) throw Object.assign(new Error('relation does not exist'), { code: '42P01' });
      if (query.includes('INSERT')) return opened ? [{ used: 1 }] : [];
      return row ? [row] : [];
    }
    throw new Error(`Unexpected SQL: ${query}`);
  };
  sql.calls = calls;
  return sql;
}
const request = (path, body) => new Request(`${ORIGIN}${path}`, body ? { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers: { cookie } });

test('davr oxiri: bir necha oy oldindan to‘langanda ham 30 kunlik davr', () => {
  const now = Date.UTC(2027, 0, 1);
  const at = (days) => new Date(now + days * 86_400_000);
  const end = (days, status = 'paid') => periodEnd({ status, endsAt: at(days).toISOString() }, now).getTime();
  assert.equal(end(10), at(10).getTime());
  assert.equal(end(30), at(30).getTime());
  assert.equal(end(40), at(10).getTime());
  assert.equal(end(90), at(30).getTime());
  assert.equal(end(45, 'trial'), at(45).getTime());
});

test('laboratoriya: limit tugasa mazmun berilmaydi, Pro va oldin to‘laganlar sanalmaydi', async () => {
  for (const [handle, api, id, labId] of LABS) {
    const open = async (account, options) => { const sql = mockSql(account, options); const response = await handle(request(`/api/${api}/open`, { id }), sql); return { status: response.status, body: await response.json(), calls: sql.calls }; };
    for (const account of [trial, paid]) {
      const ok = await open(account);
      assert.equal(ok.status, 200);
      assert.deepEqual(ok.calls[0].slice(0, 2), ['u1', labId]);
      assert.deepEqual([(await open(account, { opened: false })).status, (await open(account, { opened: false })).body], [402, { error: 'lab_limit' }]);
    }
    for (const account of [pro, legacy]) {
      const ok = await open(account);
      assert.deepEqual([ok.status, ok.calls.length, ok.body.quota], [200, 0, null]);
    }
    assert.equal((await open(expired)).body.error, 'subscription_required');
    assert.equal((await open(paid, { missing: true })).status, 200); // migratsiya 028 hali yo'q: to'xtab qolmaydi
    assert.equal((await handle(request(`/api/${api}/open`, { id: 'yoq' }), mockSql(paid))).status, 404);
    assert.equal((await handle(request(`/api/${api}/catalog`), mockSql(pro))).status, 404); // butun katalog endi berilmaydi
  }
});

test('ro‘yxat: qolgan kirishlar, 30 daqiqa ichida qayta kirish ochiq, mazmun yo‘q', async () => {
  const list = async (options) => (await handleFizLabRequest(request('/api/fizlab/list'), mockSql(paid, options))).json();
  const quota = ({ topics }, id) => topics.find((topic) => topic.id === id).quota;
  assert.deepEqual([quota(await list(), 'oddiy'), quota(await list(), 'erkin')], [{ left: 2, limit: 2, open: true }, { left: 3, limit: 3, open: true }]);
  assert.deepEqual(quota(await list({ row: { lab_id: 'fiz:oddiy', used: 2, recent: true } }), 'oddiy'), { left: 0, limit: 2, open: true });
  assert.deepEqual(quota(await list({ row: { lab_id: 'fiz:oddiy', used: 2, recent: false } }), 'oddiy'), { left: 0, limit: 2, open: false });
  assert.ok((await list()).topics.every((topic) => !topic.tasks && !topic.kit));
  // Kimyo: ochilgan tajriba to'liq, qolganlari faqat nomi bilan.
  const { catalog } = await (await handleLabRequest(request('/api/lab/open', { id: 'titrlash' }), mockSql(paid))).json();
  assert.deepEqual(catalog.experiments.filter((e) => e.steps).map((e) => e.id), ['titrlash']);
});

test('ochilmagan laboratoriya natijasi qabul qilinmaydi', async () => {
  const response = await handleLabRequest(request('/api/lab/attempts', { clientId: 'c1', experimentId: 'titrlash', actions: [] }), mockSql(paid));
  assert.deepEqual([response.status, await response.json()], [402, { error: 'lab_limit' }]);
});
