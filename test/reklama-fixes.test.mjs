import assert from 'node:assert/strict';
import test from 'node:test';
import { consumeResetCode, sendResetCode } from '../server/platform/passwordReset.mjs';
import { useTelegramApi } from '../server/telegram/notify.mjs';
import { attemptFromResult, estimateGrade, selectedText } from '../src/utils/examResult.js';
import { studyPlan } from '../src/utils/studyPlan.js';

// Bitta foydalanuvchili soxta baza: kod hash'i, urinishlar va o'chirish haqiqiy SQL shartlari bilan bir xil.
function fakeDb({ linked = true } = {}) {
  const state = { row: null };
  const sql = async (strings, ...values) => {
    const text = strings.join('?');
    if (text.includes('CREATE TABLE')) return [];
    if (text.includes('SELECT u.id')) return linked && values[0] === 'a@b.uz' ? [{ id: 'u1' }] : [];
    if (text.includes('SELECT chat_id')) return [{ chat_id: 7, language: 'uz' }];
    if (text.includes('INSERT INTO app_password_resets')) { state.row = { hash: values[1], attempts: 0 }; return []; }
    if (text.includes('UPDATE app_password_resets')) return state.row && values[0] === 'a@b.uz' && state.row.attempts < values[1] ? (state.row.attempts += 1, [{ user_id: 'u1' }]) : [];
    if (text.includes('DELETE FROM app_password_resets')) { if (state.row?.hash !== values[1]) return []; state.row = null; return [{ user_id: 'u1' }]; }
    throw new Error(text);
  };
  return { sql, state };
}

test('parolni tiklash: kod Telegramga boradi, bazada ochiq turmaydi va bir marta ishlaydi', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chat, text) => sent.push(text) });
  const { sql, state } = fakeDb();
  assert.equal(await sendResetCode(sql, 'a@b.uz'), true);
  const code = sent[0].match(/<b>(\d{6})<\/b>/)[1];
  assert.ok(!state.row.hash.includes(code));
  assert.equal(await consumeResetCode(sql, 'a@b.uz', code), 'u1');
  assert.equal(await consumeResetCode(sql, 'a@b.uz', code), null);
  useTelegramApi(null);
});

test('parolni tiklash: 5 ta xato urinishdan keyin to‘g‘ri kod ham o‘tmaydi', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chat, text) => sent.push(text) });
  const { sql } = fakeDb();
  await sendResetCode(sql, 'a@b.uz');
  const code = sent[0].match(/<b>(\d{6})<\/b>/)[1];
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i += 1) assert.equal(await consumeResetCode(sql, 'a@b.uz', wrong), null);
  assert.equal(await consumeResetCode(sql, 'a@b.uz', code), null);
  useTelegramApi(null);
});

test('parolni tiklash: Telegram ulanmagan akkauntga kod yaratilmaydi', async () => {
  const { sql, state } = fakeDb({ linked: false });
  assert.equal(await sendResetCode(sql, 'a@b.uz'), false);
  assert.equal(state.row, null);
});

test('xatolar daftari: o‘quvchi javobi har savol turida saqlanadi', () => {
  const single = { type: 'single', text: 'S', options: ['x', 'y'], selected: 1, answer: 0, correct: false };
  const matching = { type: 'matching', text: 'M', prompts: ['1', '2'], options: ['x', 'y'], selected: [1, null], answer: [0, 1], correct: false };
  const open = { type: 'open', text: 'O', selected: ['5', ''], answerParts: [['6'], ['7']], correct: false };
  assert.deepEqual([single, matching, open].map(selectedText), ['y', '1–B, 2–?', '5; —']);
  assert.equal(selectedText({ ...single, selected: null }), null);
  assert.equal(selectedText({ ...open, selected: ['', ''] }), null);
  assert.equal(attemptFromResult({ details: [open], percent: 0 }).errors[0].selectedText, '5; —');
});

test('daraja chegaralari 75 ballik shkalaga mos', () => {
  for (const [points, grade] of [[70, 'A+'], [65, 'A'], [60, 'B+'], [55, 'B'], [50, 'C+'], [46, 'C']]) {
    assert.equal(estimateGrade(Math.round(points / 75 * 100)), grade, `${points} ball`);
  }
});

test('shaxsiy reja: har fan va sinf uchun ochiladigan kurs va birinchi yakunlanmagan mavzu', () => {
  const focusSubjects = ['ona-tili-adabiyot', 'matematika', 'tarix', 'fizika', 'kimyo', 'biologiya'];
  for (const learnerStage of ['grade9', 'grade10', 'grade11', 'graduate', '']) {
    const plan = studyPlan({ learnerStage, focusSubjects }, {});
    assert.equal(plan.length, 6);
    for (const row of plan) assert.ok(row.topic?.title && row.total > 0 && row.to.includes(`/grade/${row.grade}`));
  }
  const [math] = studyPlan({ learnerStage: 'grade9', focusSubjects: ['matematika'] }, { 'algebra-9-konspekt:1': true });
  assert.match(math.to, /geometriya/);
  assert.deepEqual(studyPlan({ focusSubjects: ['boshqa'] }, {}), []);
});
