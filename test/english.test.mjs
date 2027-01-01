import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import manifest from '../src/data/english/manifest.json' with { type: 'json' };
import photos from '../src/data/english/photos.json' with { type: 'json' };
import { mergeEnglish } from '../src/utils/mergeState.js';
import { ENGLISH_LEVELS, gradeTest, handleEnglishRequest, writingPrompt } from '../server/platform/english.mjs';
import { sessionCookieName } from '../server/platform/session.mjs';

const ORIGIN = 'http://localhost';
const cookie = `${sessionCookieName(new Request(ORIGIN))}=session-token`;
const DAY = 24 * 60 * 60 * 1000;
const at = (days) => new Date(Date.now() + days * DAY).toISOString();
const student = (extra = {}) => ({ id: 'student-1', role: 'student', status: 'active', created_at: at(-1), trial_started_at: at(-1), ...extra });
const expired = student({ trial_started_at: at(-30) });
const pro = student({ trial_started_at: at(-30), pro_until: at(10), premium_until: at(10) });
const sqlFor = (user) => async (strings) => (strings.join(' ').includes('SELECT u.*') && user ? [user] : []);
const get = (level, unit) => new Request(`${ORIGIN}/api/english/unit?level=${level}&unit=${unit}`, { headers: { cookie } });
const post = (path, body) => new Request(`${ORIGIN}/api/english/${path}`, { method: 'POST', headers: { cookie, origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const units = Object.entries(ENGLISH_LEVELS).flatMap(([level, list]) => list.map((unit) => ({ level, unit, id: `${level}-${unit.n}` })));

test('ingliz tili: 68 unit, manifest matnga mos, ovoz va rasm fayllari bor', () => {
  assert.equal(units.length, 68);
  for (const { level, unit, id } of units) {
    const words = unit.vocab.flatMap((group) => group.w);
    assert.deepEqual(manifest[level][unit.n - 1], { n: unit.n, title: unit.title, sub: unit.sub, words: words.length }, id);
    assert.equal(unit.times.length, words.length, `${id}: so'z vaqtlari`);
    if (photos[id]) assert.ok(existsSync(new URL(`../public/english/photo/${id}.webp`, import.meta.url)), id);
    for (const file of [...['l1', 'l2', 's', 'w'].map((part) => `audio/${level}-u${unit.n}-${part}.mp3`), `ic/${id}.json`, `img/${id}.webp`]) assert.ok(existsSync(new URL(`../public/english/${file}`, import.meta.url)), file);
  }
});

test('ingliz tili: har savolda bitta to‘g‘ri javob, har bo‘limda mashq bor', () => {
  for (const { unit, id } of units) {
    assert.match(unit.write.task, /\d+–\d+ (so|words)/, `${id}: so'z soni`);
    assert.ok(unit.grammar.length && unit.dialog.lines.length && unit.tasks.length && unit.listen.length === 2, id);
    for (const question of [...unit.test, ...unit.read.qs, ...unit.listen.flatMap((part) => part.qs)]) {
      assert.ok(Number.isInteger(question.a) && question.o[question.a], `${id}: ${question.q}`);
      assert.equal(new Set(question.o).size, question.o.length, `${id}: ${question.q}`);
    }
    for (const item of [...unit.grammar.flatMap((part) => part.ex.flatMap((ex) => ex.items)), ...unit.listen.flatMap((part) => part.gaps)]) assert.ok(item.a.length && item.a.every(Boolean), `${id}: ${item.q}`);
  }
});

test('ingliz tili: A1 hammaga, qolganida faqat 1-unit, hammasi Pro’da', async () => {
  const status = async (user, level, unit) => (await handleEnglishRequest(get(level, unit), sqlFor(user))).status;
  assert.equal(await status(null, 'a1', 1), 401);
  for (const user of [student(), expired]) {
    assert.equal(await status(user, 'a1', 10), 200);
    assert.equal(await status(user, 'c1', 1), 200);
    assert.equal(await status(user, 'a2', 2), 402);
  }
  assert.equal(await status(pro, 'c1', 10), 200);
  for (const [level, unit] of [['a1', 11], ['toString', 1], ['d1', 1], ['a1', '']]) assert.equal(await status(pro, level, unit), 404);
  assert.deepEqual(await (await handleEnglishRequest(get('b2', 5), sqlFor(student()))).json(), { error: 'pro_required' });
  assert.equal((await handleEnglishRequest(post('test', { level: 'b2', unit: 5, answers: [] }), sqlFor(student()))).status, 402);
});

test('ingliz tili: yakuniy test javobi brauzerga bormaydi, baho serverda', async () => {
  const body = await (await handleEnglishRequest(get('a1', 1), sqlFor(student()))).json();
  assert.ok(body.test.length && body.test.every((question) => !('a' in question)));
  const [unit] = ENGLISH_LEVELS.a1;
  const key = unit.test.map((question) => question.a);
  assert.equal(gradeTest(unit, key).percent, 100);
  assert.equal(gradeTest(unit, key.slice(1)), null);
  assert.equal(gradeTest(unit, key.map(() => 9)), null);
  const given = [];
  const deps = { award: async (_, __, reward) => { given.push(reward.eventId); return { awarded: reward.xp, xp: 500 }; }, study: async (_, __, correct) => ({ streak: correct >= 10 ? 4 : 3, lastStudyDate: '2027-01-01' }) };
  const wrongFour = key.map((answer, i) => (i < 4 ? (answer + 1) % unit.test[i].o.length : answer));
  const result = await (await handleEnglishRequest(post('test', { level: 'a1', unit: 1, answers: wrongFour }), sqlFor(student()), deps)).json();
  assert.equal(result.right, key.length - 4);
  assert.equal(result.xpAwarded, given.length * 50);
  assert.equal(result.xp, 500);
  assert.equal((await handleEnglishRequest(post('test', { level: 'a1', unit: 1, answers: [1] }), sqlFor(student()), deps)).status, 400);
});

test('ingliz tili: yozma ish AI’ga boradi, xato bo‘lsa limit qaytariladi', async () => {
  const before = { fetch: globalThis.fetch, key: process.env.GROQ_API_KEY };
  process.env.GROQ_API_KEY = 'test';
  let released = 0; let sent;
  const reserve = async () => ({ allowed: true, release: async () => { released++; } });
  const send = (body, deps = { reserve }) => handleEnglishRequest(post('writing', { level: 'a1', unit: 1, ...body }), sqlFor(student()), deps);
  const text = 'Hi, my name is Lola and I am from Tashkent.';
  try {
    globalThis.fetch = async (_, init) => { sent = JSON.parse(init.body); return Response.json({ choices: [{ message: { content: '**Yaxshi!**' } }] }); };
    assert.deepEqual(await (await send({ text })).json(), { text: 'Yaxshi!' });
    assert.match(sent.messages[1].content, /<text>\nHi, my name/);
    assert.equal((await send({ text: 'Hi.' })).status, 400);
    assert.equal((await send({ text }, { reserve: async () => ({ allowed: false }) })).status, 429);
    globalThis.fetch = async () => new Response('', { status: 500 });
    assert.equal((await send({ text })).status, 502);
    assert.equal(released, 1);
  } finally { globalThis.fetch = before.fetch; if (before.key === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = before.key; }
  assert.match(writingPrompt('a2', ENGLISH_LEVELS.a2[0]), /simple Uzbek/);
  assert.match(writingPrompt('b1-1', ENGLISH_LEVELS['b1-1'][0]), /simple English/);
});

test('ingliz tili: ikki qurilmadagi progress birlashadi', () => {
  const merged = mergeEnglish({ units: { 'a1:1': { done: { words: 1 }, known: { cat: 1 }, test: 60, text: 'Hi there' } } }, { units: { 'a1:1': { done: { test: 1 }, known: { dog: 1 }, test: 90, text: 'Hi' }, 'a1:2': { test: 10 } } });
  assert.deepEqual(merged.units['a1:1'], { done: { words: 1, test: 1 }, known: { cat: 1, dog: 1 }, test: 90, text: 'Hi there', g: {}, l: {}, sp: {} });
  assert.equal(merged.units['a1:2'].test, 10);
});
