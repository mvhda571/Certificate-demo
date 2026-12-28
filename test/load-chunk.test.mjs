import assert from 'node:assert/strict';
import test from 'node:test';
import { isChunkError, loadChunk } from '../src/utils/loadChunk.js';
import { isForeignScriptError } from '../src/utils/monitoring.js';

const stale = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: https://certificate-academy.uz/assets/SubjectsPage-B5z5M1pF.js'));
const setup = (online = true) => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const env = { reloads: 0 };
  env.options = { reload: () => { env.reloads += 1; }, getStorage: () => storage, online: () => online, wait: async () => {} };
  return env;
};
const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

test('a brief network failure is retried without a reload', async () => {
  const env = setup();
  let calls = 0;
  assert.equal(await loadChunk(() => (calls++ ? Promise.resolve('page') : stale()), env.options), 'page');
  assert.equal(env.reloads, 0);
});

test('a chunk removed by a new deploy reloads the page once, never in a loop', async () => {
  const env = setup();
  void loadChunk(stale, env.options);
  await tick();
  assert.equal(env.reloads, 1);
  await assert.rejects(loadChunk(stale, env.options), /dynamically imported/);
  assert.equal(env.reloads, 1);
});

test('offline, blocked storage and ordinary errors never reload', async () => {
  const offline = setup(false);
  await assert.rejects(loadChunk(stale, offline.options));
  const blocked = setup();
  await assert.rejects(loadChunk(stale, { ...blocked.options, getStorage: () => { throw new Error('denied'); } }), /dynamically imported/);
  const broken = setup();
  await assert.rejects(loadChunk(() => Promise.reject(new Error('boom')), broken.options), /boom/);
  assert.deepEqual([offline.reloads, blocked.reloads, broken.reloads], [0, 0, 0]);
  assert.ok(isChunkError(new TypeError('Importing a module script failed.')));
});

test('masked errors of foreign scripts are skipped, our own are reported', () => {
  assert.equal(isForeignScriptError({ message: 'Script error.', error: null }), true);
  assert.equal(isForeignScriptError({ message: 'Uncaught Error: boom', error: new Error('boom') }), false);
});
