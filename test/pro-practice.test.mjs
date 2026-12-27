import assert from 'node:assert/strict';
import test from 'node:test';
import { answerQuestion, loadBank, nextQuestion, REVIEW_DAYS, topicProgress } from '../server/content/practice.mjs';
import { call, courses, DAY, expired, full, get, legacy, limited, mockSql, pro, practice } from './pro-helpers.mjs';

const collections = courses.filter((entry) => entry.grade === 'toplam');

test('mashq API: Standart, sinov va muddati tugagan yopiq to‘plamdan savol ololmaydi', async () => {
  assert.equal(collections.length, 6);
  for (const entry of collections) {
    for (const account of Object.values(limited)) {
      const sql = mockSql(account);
      for (const topicId of [1, 2]) assert.deepEqual(await practice(sql, entry.key, topicId), { status: 402, body: { error: 'pro_required' } });
      const list = await call(get(`/api/pro/practice?key=${entry.key}`), sql);
      assert.ok(list.body.topics.length === entry.course.topics.length && list.body.topics.every((topic) => topic.locked));
      assert.deepEqual(Object.keys(list.body.topics[1]).sort(), ['closed', 'due', 'id', 'locked', 'nextDue', 'total']);
    }
    assert.equal((await practice(mockSql(expired), entry.key, 1)).body.error, 'subscription_required');
    assert.equal((await practice(mockSql(legacy), entry.key, 2)).status, 402);
    const { status, body } = await practice(mockSql(legacy), entry.key, 1);
    assert.equal(status, 200);
    assert.deepEqual(Object.keys(body.question).sort(), ['calc', 'id', 'options', 'streak', 'text']); // javob va yechim yo'q
    for (const account of Object.values(full)) assert.equal((await practice(mockSql(account), entry.key, 2)).status, 200);
  }
  // Obuna paytida olingan savolga muddat tugagach javob berib ham yechimni olib bo'lmaydi.
  const states = new Map();
  const { body } = await practice(mockSql(pro, states), 'pro-kimyo-toplam', 2);
  assert.equal((await practice(mockSql(expired, states), 'pro-kimyo-toplam', 2, { id: body.question.id, option: 0 })).status, 402);
  for (const [key, topicId, status] of [['pro-kimyo', 1, 404], ['fizika-7', 1, 404], ['../../.env', 1, 404], ['pro-kimyo-toplam', 99, 404], ['pro-kimyo-toplam', '1', 400]]) {
    assert.equal((await practice(mockSql(pro), key, topicId)).status, status, key);
  }
  assert.equal((await practice(mockSql(null), 'pro-kimyo-toplam', 1)).status, 401);
});

test('ruscha va inglizcha mashq: baza tuzilishi o‘zbekchasi bilan bir xil, yopiq mavzu tarjimada ham berilmaydi, til almashsa savol o‘sha', async () => {
  const shape = (bank) => bank.map((topic) => [topic.id, topic.units.map((unit) => [unit.id, unit.calc, unit.items.map((item) => item.w.length)])]);
  for (const entry of collections) for (const lang of ['ru', 'en']) {
    const bank = loadBank(entry.dir, lang);
    assert.notEqual(bank, loadBank(entry.dir));
    assert.deepEqual(shape(bank), shape(loadBank(entry.dir)), entry.key);
    for (const topic of bank) for (const unit of topic.units) for (const { q, a, w } of unit.items) assert.equal(new Set([a, ...w]).size, w.length + 1, `${entry.key}/${lang}: ${q}`);
    for (const account of Object.values(limited)) assert.deepEqual(await practice(mockSql(account), entry.key, 2, undefined, lang), { status: 402, body: { error: 'pro_required' } });
  }
  assert.equal(loadBank('pro-kimyo-toplam', 'de'), loadBank('pro-kimyo-toplam')); // tarjimasi yo'q til — o'zbekcha
  const states = new Map();
  const [uz, ru] = [await practice(mockSql(pro, states), 'pro-tarix-toplam', 1), await practice(mockSql(pro, states), 'pro-tarix-toplam', 1, undefined, 'ru')].map((reply) => reply.body.question);
  assert.equal(uz.id, ru.id);
  assert.ok(/[а-я]{3}/i.test(ru.text) && !/[а-я]{3}/i.test(uz.text));
  assert.equal((await practice(mockSql(pro), 'pro-kimyo-toplam', 1, undefined, '../uz')).status, 400);
});

test('mashq API: bitta javob bir marta sanaladi va progress akkauntda qoladi', async () => {
  const states = new Map();
  const key = 'pro-matematika-toplam';
  const { question } = (await practice(mockSql(pro, states), key, 1)).body;
  assert.equal((await practice(mockSql(pro, states), key, 1)).body.question.id, question.id); // sahifa yangilansa ham shu savol
  const option = states.get(`practice:${key}`).cur.o.indexOf(0);
  const replies = await Promise.all([0, 1].map(() => practice(mockSql(pro, states), key, 1, { id: question.id, option })));
  assert.equal(replies.filter((reply) => reply.body.result?.correct).length, 1);
  assert.equal(states.get(`practice:${key}`).n, 1);
  assert.equal((await practice(mockSql(pro, states), key, 1, { id: question.id, option })).body.result, null);
});

const step = (state, topic, correct, now) => {
  const asked = nextQuestion(state, topic, now);
  const option = correct ? asked.cur.o.indexOf(0) : asked.cur.o.indexOf(1);
  return { cur: asked.cur, ...answerQuestion(asked, topic, option, now) };
};
const EMPTY = { n: 0, u: {}, cur: null };

test('hisob masalasi: xatodan keyin shu turdan boshqa masala, 2 ta ketma-ket to‘g‘ri — tur yopiladi, 1/3/7/21 kun', () => {
  const kimyo = loadBank('pro-kimyo-toplam').find((topic) => topic.units.some((unit) => unit.calc));
  const calcOnly = { ...kimyo, units: kimyo.units.filter((unit) => unit.calc) };
  for (const topic of [loadBank('pro-matematika-toplam')[0], calcOnly]) {
    let now = 1_000_000;
    let state = EMPTY;
    const seen = [];
    for (const [correct, closed] of [[true, false], [false, false], [true, false], [true, true]]) {
      const done = step(state, topic, correct, now);
      assert.equal(done.cur.u, topic.units[0].id);
      assert.ok(!seen.includes(done.cur.v), 'boshqa masala chiqishi kerak');
      seen.push(done.cur.v);
      assert.equal(done.result.closed, closed);
      state = done.state;
    }
    const single = { ...topic, units: [topic.units[0]] };
    for (const [index, days] of REVIEW_DAYS.entries()) {
      assert.equal(state.u[single.units[0].id].d, now + days * DAY);
      assert.equal(nextQuestion(state, single, now + days * DAY - 1).cur, null);
      now += days * DAY;
      assert.equal(topicProgress(state, single, now).due, 1);
      state = step(state, single, true, now).state;
      if (index === 3) assert.equal(state.u[single.units[0].id].d, 0);
    }
    assert.equal(nextQuestion(state, single, now + 1000 * DAY).cur, null);
  }
  assert.deepEqual(REVIEW_DAYS, [1, 3, 7, 21]);
});

test('takrorlashda xato: tur qayta ochiladi va yana 2 ta to‘g‘ri javob kerak', () => {
  const topic = { ...loadBank('pro-matematika-toplam')[0] };
  topic.units = topic.units.slice(0, 1);
  let state = step(step(EMPTY, topic, true, 0).state, topic, true, 0).state;
  const wrong = step(state, topic, false, DAY);
  assert.equal(wrong.result.closed, false);
  state = step(wrong.state, topic, true, DAY);
  assert.equal(state.result.closed, false);
  state = step(state.state, topic, true, DAY);
  assert.deepEqual([state.result.closed, state.result.nextDue], [true, 2 * DAY]);
});

test('fakt savoli: xato savolning o‘zi 3 ta boshqa savoldan keyin qaytadi', () => {
  const topic = loadBank('pro-tarix-toplam')[0];
  let done = step(EMPTY, topic, false, 0);
  const missed = done.cur.u;
  const order = [];
  for (let i = 0; i < 4; i += 1) { done = step(done.state, topic, true, 0); order.push(done.cur.u); }
  assert.equal(order.indexOf(missed), 3);
  let { state } = done;
  let guard = 0;
  while (nextQuestion(state, topic, 0).cur) { state = step(state, topic, true, 0).state; assert.ok((guard += 1) < 100); }
  assert.deepEqual(topicProgress(state, topic, 0), { total: topic.units.length, closed: topic.units.length, due: 0, nextDue: DAY });
});
