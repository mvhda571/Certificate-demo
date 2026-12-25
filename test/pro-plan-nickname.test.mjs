import assert from 'node:assert/strict';
import test from 'node:test';
import { accessState, canOpenProTopic } from '../server/platform/access.mjs';
import { parseNickname } from '../server/platform/leaderboard.mjs';
import { planOffers, planPriceSom } from '../server/platform/payments.mjs';

const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString();
const base = { role: 'student', trial_started_at: day(-60), created_at: day(-60) };

test('Standart obuna Pro darsliklarni ochmaydi, Pro ochadi, muddati tugagach yana yopiladi', () => {
  const standard = accessState({ ...base, premium_until: day(5) });
  assert.deepEqual([standard.status, standard.pro, canOpenProTopic(standard, 1), canOpenProTopic(standard, 2)], ['paid', false, true, false]);
  const pro = accessState({ ...base, premium_until: day(5), pro_until: day(5) });
  assert.deepEqual([pro.status, pro.pro, canOpenProTopic(pro, 2)], ['paid', true, true]);
  const ended = accessState({ ...base, premium_until: day(5), pro_until: day(-1) });
  assert.deepEqual([ended.status, ended.pro], ['paid', false]);
  assert.equal(accessState({ ...base, premium_until: day(-1), pro_until: day(-1) }).active, false);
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
