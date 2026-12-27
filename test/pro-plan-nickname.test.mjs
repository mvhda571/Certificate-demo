import assert from 'node:assert/strict';
import test from 'node:test';
import { accessState } from '../server/platform/access.mjs';
import { canOpenProTopic, hasUnlimitedLabs, PLAN_LIMITS } from '../src/config/planLimits.js';
import { konspektCourses } from '../src/data/konspekt/index.js';
import { parseNickname } from '../server/platform/leaderboard.mjs';
import { planOffers, planPriceSom } from '../server/platform/payments.mjs';

const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString();
const base = { role: 'student', trial_started_at: day(-60), created_at: day(-60) };

const [OPEN] = PLAN_LIMITS.openProCourses;
const CLOSED = 'pro-fizika-toplam';

test('config: ochiq darsliklar 3 ta va hammasi haqiqiy Pro kurs', () => {
  assert.equal(new Set(PLAN_LIMITS.openProCourses).size, 3);
  for (const key of PLAN_LIMITS.openProCourses) assert.ok(key.startsWith('pro-') && Object.values(konspektCourses).some((entry) => entry.key === key), key);
});

test('oldin to‘lagan o‘quvchi joriy muddati tugaguncha eski imkoniyatlarida qoladi', () => {
  const legacy = accessState({ ...base, premium_until: day(35), legacy_until: day(5) });
  assert.deepEqual([legacy.legacy, hasUnlimitedLabs(legacy), canOpenProTopic(legacy, CLOSED, 1), canOpenProTopic(legacy, CLOSED, 2), canOpenProTopic(legacy, CLOSED)], [true, true, true, false, false]);
  assert.equal(accessState({ ...base, premium_until: day(30), legacy_until: day(-1) }).legacy, false);
  assert.equal(accessState({ ...base, premium_until: null, legacy_until: day(5) }).legacy, false); // obuna bekor qilingan
});

test('Standartda faqat 3 ta Pro darslik ochiq, Pro hammasini ochadi, muddati tugagach yana yopiladi', () => {
  const standard = accessState({ ...base, premium_until: day(5) });
  assert.deepEqual([standard.status, standard.pro, canOpenProTopic(standard, OPEN, 2), canOpenProTopic(standard, CLOSED, 1), canOpenProTopic(standard, CLOSED, 2)], ['paid', false, true, true, false]);
  const pro = accessState({ ...base, premium_until: day(5), pro_until: day(5) });
  assert.deepEqual([pro.status, pro.pro, canOpenProTopic(pro, CLOSED, 2)], ['paid', true, true]);
  const ended = accessState({ ...base, premium_until: day(5), pro_until: day(-1) });
  assert.deepEqual([ended.status, ended.pro], ['paid', false]);
  const over = accessState({ ...base, premium_until: day(-1), pro_until: day(-1) });
  assert.deepEqual([over.active, canOpenProTopic(over, CLOSED, 1), canOpenProTopic(over, OPEN, 2)], [false, true, false]);
  assert.equal(accessState({ ...base, role: 'admin' }).pro, true);
});

test('Pro narxi 99 000, chizilgan narx 120 000', () => {
  assert.equal(planPriceSom('pro'), 99000);
  assert.equal(planPriceSom('standard'), 39000);
  assert.deepEqual(planOffers()[1], { id: 'pro', priceSom: 99000, oldPriceSom: 120000 });
});

test('nik: oddiy niklar o‘tadi, raqam, havola, rasmiy va standart ko‘rinishdagilar o‘tmaydi', () => {
  for (const ok of ['Muslima', 'Dil_shod7', 'Ali 2010', 'O‘ktam', 'Шахзод', 'x-ray']) assert.equal(parseNickname(ok).nickname, ok);
  assert.equal(parseNickname('  Ali   Vali ').nickname, 'Ali Vali');
  assert.equal(parseNickname('').nickname, null);
  for (const bad of ['ab', 'a'.repeat(21), '<b>x</b>', 'ali@mail', '998901234567', 'Ali\u202Ebc', '   -  ']) assert.equal(parseNickname(bad).error, 'invalid_nickname', bad);
  for (const bad of ['Admin', 'O‘quvchi-45BBE', "O'quvchi 1", 't me ali', 'www ali']) assert.equal(parseNickname(bad).error, 'nickname_not_allowed', bad);
});
