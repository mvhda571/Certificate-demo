import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import manifest from '../src/data/english/manifest.json' with { type: 'json' };
import photos from '../src/data/english/photos.json' with { type: 'json' };
import { mergeEnglish } from '../src/utils/mergeState.js';
import { exerciseOf, gradeExercise, publicUnit, sectionXp, wordQuiz } from '../src/english/grade.js';
import { ENGLISH_LEVELS, handleEnglishRequest, splitScore, writingPrompt } from '../server/platform/english.mjs';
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
  assert.equal((await handleEnglishRequest(post('section', { level: 'b2', unit: 5, ex: 'test', answers: [] }), sqlFor(student()))).status, 402);
});

const exercises = (unit) => ['words', 'reading', 'test', ...unit.listen.map((_, i) => `listening-${i}`), ...unit.grammar.flatMap((part, i) => part.ex.map((_, j) => `grammar-${i}-${j}`))];
const rightAnswers = (unit, ex, round) => { const task = exerciseOf(unit, ex, round); return [...task.g.map((item) => item.a.at(-1)), ...task.m.map((item) => item.a)]; };
// Bazaning o'rniga: XP hodisalari xotirada.
const bank = (limit = Infinity) => {
  const events = new Map();
  const studied = [];
  const total = (id) => [...events.values()].filter((item) => !id || item.lessonId === id).reduce((sum, item) => sum + item.xp, 0);
  return {
    events, studied,
    earned: async (_, __, id) => total(id),
    async award(_, __, item) { const xp = Math.min(item.xp, limit - total()); if (xp <= 0 || events.has(item.eventId)) return { awarded: 0, xp: total() }; events.set(item.eventId, { ...item, xp }); return { awarded: xp, xp: total() }; },
    async study(_, __, correct) { studied.push(correct); return { streak: 3, lastStudyDate: '2027-01-01' }; },
  };
};

test('ingliz tili: to‘g‘ri javoblar brauzerga bormaydi', () => {
  for (const { unit, id } of units) {
    const open = publicUnit(unit);
    const items = [...open.test, ...open.read.qs, ...open.listen.flatMap((part) => [...part.gaps, ...part.qs]), ...open.grammar.flatMap((part) => part.ex.flatMap((ex) => ex.items))];
    assert.ok(items.length > 30 && items.every((item) => item.q && !('a' in item)), id);
  }
});

test('ingliz tili: har mashq serverda baholanadi, 100% mumkin', () => {
  for (const { unit, id } of units) {
    for (const ex of exercises(unit)) {
      const result = gradeExercise(unit, ex, rightAnswers(unit, ex));
      assert.equal(result.percent, 100, `${id} ${ex}`);
      assert.equal(result.key.length, result.total);
    }
    assert.equal(sectionXp(unit, 'grammar') + sectionXp(unit, 'listening') + sectionXp(unit, 'reading') + sectionXp(unit, 'test') + sectionXp(unit, 'words'), exercises(unit).reduce((sum, ex) => sum + rightAnswers(unit, ex).length * 10, 0), id);
    for (const round of [0, 1, 7]) for (const question of wordQuiz(unit, round)) assert.equal(new Set(question.o).size, 4, `${id}: ${question.q}`);
  }
  const [unit] = ENGLISH_LEVELS.a1;
  assert.notDeepEqual(wordQuiz(unit, 0), wordQuiz(unit, 1));
  for (const ex of ['toString', 'grammar', 'grammar-99-0', 'grammar-0-0-1', 'listening-5', 'speaking', '']) assert.equal(gradeExercise(unit, ex, []), null, ex);
  const key = rightAnswers(unit, 'test');
  for (const answers of [null, key.slice(1), key.map(() => 9), key.map(String)]) assert.equal(gradeExercise(unit, 'test', answers), null);
  assert.equal(gradeExercise(unit, 'grammar-0-0', rightAnswers(unit, 'grammar-0-0').map(() => 'x')).right, 0);
});

test('ingliz tili: XP to‘g‘ri javobga qarab, qayta topshirganda faqat o‘sgani', async () => {
  const [unit] = ENGLISH_LEVELS.a1;
  const key = rightAnswers(unit, 'test');
  const wrong = (count) => key.map((answer, i) => (i < count ? (answer + 1) % unit.test[i].o.length : answer));
  const send = async (deps, body) => (await handleEnglishRequest(post('section', { level: 'a1', unit: 1, ex: 'test', ...body }), sqlFor(student()), deps)).json();
  const deps = bank();
  const first = await send(deps, { answers: wrong(4) });
  assert.deepEqual([first.right, first.xpAwarded, first.earned, first.streak], [key.length - 4, (key.length - 4) * 10, (key.length - 4) * 10, 3]);
  assert.deepEqual([first.ok[0], first.key[0]], [false, key[0]]);
  assert.equal((await send(deps, { answers: wrong(6) })).xpAwarded, 0);
  assert.equal((await send(deps, { answers: key })).xpAwarded, 40);
  assert.deepEqual([(await send(deps, { answers: key })).xpAwarded, deps.studied], [0, [key.length - 4, 4]]);
  // Bir vaqtda kelgan ikki so'rov XP'ni ikki marta bermaydi.
  const race = bank();
  const both = await Promise.all([send(race, { answers: key }), send(race, { answers: wrong(1) })]);
  assert.equal(both.filter((item) => item.xpAwarded).length, 1);
  // Kunlik chegara: qolgani ertaga olinadi.
  const day = await send(bank(50), { answers: key });
  assert.deepEqual([day.xpAwarded, day.earned, day.limited], [50, 50, true]);
  const talk = bank();
  assert.equal((await send(talk, { ex: 'speaking' })).xpAwarded, 10);
  assert.deepEqual([(await send(talk, { ex: 'speaking' })).xpAwarded, talk.studied], [0, []]);
  assert.equal((await send(deps, { answers: [1] })).error, 'invalid_answers');
});

test('ingliz tili: yozma ish AI’ga boradi, xato bo‘lsa limit qaytariladi', async () => {
  const before = { fetch: globalThis.fetch, key: process.env.GROQ_API_KEY };
  process.env.GROQ_API_KEY = 'test';
  let released = 0; let sent;
  const xp = bank();
  const reserve = async () => ({ allowed: true, release: async () => { released++; } });
  const send = (body, deps = { ...xp, reserve }) => handleEnglishRequest(post('writing', { level: 'a1', unit: 1, ...body }), sqlFor(student()), deps);
  const text = 'Hi, my name is Lola and I am from Tashkent.';
  try {
    globalThis.fetch = async (_, init) => { sent = JSON.parse(init.body); return Response.json({ choices: [{ message: { content: '**Yaxshi!**\nSCORE: 8/10' } }] }); };
    assert.deepEqual(await (await send({ text })).json(), { text: 'Yaxshi!', score: 8, xpAwarded: 40, earned: 40, xp: 40 });
    assert.equal((await (await send({ text })).json()).xpAwarded, 0);
    assert.match(sent.messages[1].content, /<text>\nHi, my name/);
    assert.equal((await send({ text: 'Hi.' })).status, 400);
    assert.equal((await send({ text }, { reserve: async () => ({ allowed: false }) })).status, 429);
    globalThis.fetch = async () => new Response('', { status: 500 });
    assert.equal((await send({ text })).status, 502);
    assert.equal(released, 1);
  } finally { globalThis.fetch = before.fetch; if (before.key === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = before.key; }
  assert.deepEqual(splitScore('Good.\nSCORE: 99/10'), { text: 'Good.', score: 10 });
  assert.deepEqual(splitScore('Good.'), { text: 'Good.', score: null });
  assert.match(writingPrompt('a2', ENGLISH_LEVELS.a2[0]), /simple Uzbek/);
  assert.match(writingPrompt('b1-1', ENGLISH_LEVELS['b1-1'][0]), /simple English/);
});

test('ingliz tili: ikki qurilmadagi progress birlashadi', () => {
  const merged = mergeEnglish({ units: { 'a1:1': { done: { words: 1 }, known: { cat: 1 }, test: 60, text: 'Hi there', xp: { test: 90, words: 20 } } } }, { units: { 'a1:1': { done: { test: 1 }, known: { dog: 1 }, test: 90, text: 'Hi', xp: { test: 120 } }, 'a1:2': { test: 10 } } });
  assert.deepEqual(merged.units['a1:1'], { done: { words: 1, test: 1 }, known: { cat: 1, dog: 1 }, test: 90, text: 'Hi there', g: {}, l: {}, sp: {}, xp: { test: 120, words: 20 } });
  assert.equal(merged.units['a1:2'].test, 10);
});
