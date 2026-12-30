import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

// Sahifalar server xato berganda ham ochilishi, xato matni va «Qayta urinish» tugmasi chiqishi (brauzersiz, SSR orqali).
let server;
let load;
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
  load = (path) => server.ssrLoadModule(path);
  await load('/src/i18n/index.js');
});
after(() => server.close());

const page = (Component, props) => renderToString(createElement(MemoryRouter, null, createElement(Component, props)));
// renderToString zustand store'ning boshlang'ich holatini o'qiydi, shuning uchun u ham yangilanadi.
const put = (store, state) => { store.setState(state); Object.assign(store.getInitialState(), store.getState()); };
const signIn = async () => {
  const { useUserStore } = await load('/src/store/useUserStore.js');
  useUserStore.getState().setAuthenticatedUser({ id: 'u1', email: 'sinov@example.com', displayName: 'Sinov' });
  put(useUserStore, {});
};
const good = { cups: ['bronza'], fresh: [], skin: 'oddiy', week: { place: null, nextCup: 'kumush', weeksLeft: 2 } };

test('reyting: mukofotlar buzuq kelsa ham sahifa yiqilmaydi', async () => {
  await signIn();
  const { useAwardsStore } = await load('/src/store/useAwardsStore.js');
  const { LeaderboardPage } = await load('/src/pages/LeaderboardPage.jsx');
  for (const awards of [null, {}, { fresh: [] }, { cups: null, fresh: [], week: {} }, { cups: [], fresh: [] }]) {
    put(useAwardsStore, { ownerId: 'u1', awards });
    assert.match(page(LeaderboardPage), /<h1/, JSON.stringify(awards));
  }
  put(useAwardsStore, { ownerId: 'u1', awards: good });
  assert.match(page(LeaderboardPage), /Bronza/i);
});

test('mukofotlar: xato yoki buzuq javob oxirgi to‘g‘ri holatni o‘chirmaydi', async (t) => {
  await signIn();
  const { useAwardsStore } = await load('/src/store/useAwardsStore.js');
  useAwardsStore.setState({ ownerId: 'u1', awards: good });
  for (const response of [new Response('{}'), new Response('{"error":"internal_error"}', { status: 500 }), new Response('<html>', { status: 200 })]) {
    t.mock.method(globalThis, 'fetch', async () => response);
    await useAwardsStore.getState().load(true);
    assert.deepEqual(useAwardsStore.getState().awards, good);
  }
});

test('xato oynasi uch tilda: matn va «Qayta urinish» tugmasi', async () => {
  const { ContentStatus } = await load('/src/components/ContentStatus.jsx');
  const { default: i18n, setLanguage } = await load('/src/i18n/index.js');
  const seen = new Set();
  for (const [lang, retry] of [['uz', 'Qayta urinish'], ['ru', 'Повторить'], ['en', 'Try again']]) {
    await setLanguage(lang);
    const html = page(ContentStatus, { error: 'x', text: i18n.t('ui.board.loadError'), retry() {} });
    assert.match(html, /role="alert"/);
    assert.ok(html.includes(retry) && html.includes('<button'), lang);
    for (const key of ['ui.board.loadError', 'ui.board.liveError', 'resultsPage.syncError', 'ui.telegram.statusError']) { assert.ok(i18n.exists(key, { lng: lang, fallbackLng: [] }), `${lang} ${key}`); seen.add(i18n.t(key)); }
  }
  assert.equal(seen.size, 12);
  await setLanguage('uz');
});

test('natijalarim: serverdan olinmasa ogohlantiradi, qayta urinish tiklaydi', async (t) => {
  const { useTestStore } = await load('/src/store/useTestStore.js');
  const { startCloudSync, syncNow, useCloudStatus } = await load('/src/utils/cloudState.js');
  const { ResultsPage } = await load('/src/pages/ResultsPage.jsx');
  t.mock.method(console, 'error', () => {});
  let broken = '/api/auth/state';
  t.mock.method(globalThis, 'fetch', async (url) => url === broken ? new Response('{}', { status: 503 })
    : Response.json(url === '/api/auth/attempts' ? { attempts: [{ clientId: '7', testId: 'mock-huquq-1', kind: 'mock', title: 'x', score: 1, total: 2, percent: 50, mistakes: [], createdAt: 1 }] } : { state: {}, versions: {} }));
  await signIn();
  startCloudSync();
  for (broken of ['/api/auth/state', '/api/auth/attempts']) {
    await syncNow();
    assert.equal(useCloudStatus.getState().failed, true, broken);
    put(useCloudStatus, {});
    const html = page(ResultsPage);
    assert.match(html, /role="alert"/);
    assert.match(html, /Qayta urinish/);
  }
  broken = '';
  await syncNow();
  assert.equal(useCloudStatus.getState().failed, false);
  assert.equal(useTestStore.getState().attempts.length, 1);
});

test('mock va daraja testi sarlavhasi interfeys tilida', async () => {
  const { testTitle } = await load('/src/utils/examResult.js');
  const { default: i18n, setLanguage } = await load('/src/i18n/index.js');
  const { MOCK_FORMATS } = await load('/server/content/examFormats.mjs');
  const expected = { uz: ['Huquq · Milliy sertifikat formati · 3', 'Huquq · sinov testi'], ru: ['Право · Формат национального сертификата · 3', 'Право · пробный тест'], en: ['Law · National certificate format · 3', 'Law · trial test'] };
  for (const [lang, [mock, level]] of Object.entries(expected)) {
    await setLanguage(lang);
    assert.equal(testTitle(i18n.t, { testId: 'mock-huquq-3', title: 'x' }), mock);
    assert.equal(testTitle(i18n.t, { testId: 'huquq', kind: 'mock', title: 'huquq sinov testi' }), level);
    assert.equal(testTitle(i18n.t, { testId: 'huquq-8', kind: 'topic', title: 'Shaxs' }), 'Shaxs');
    for (const subject of Object.keys(MOCK_FORMATS)) assert.ok(!testTitle(i18n.t, { testId: `mock-${subject}-1` }).includes('mock.subjects'), subject);
  }
  await setLanguage('uz');
});
