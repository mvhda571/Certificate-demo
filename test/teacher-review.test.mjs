import assert from 'node:assert/strict';
import test from 'node:test';
import { isSkipped } from '../src/utils/skipped.js';
import { attemptFromResult, forecastBySubject, isLevelTest, splitAttempts } from '../src/utils/examResult.js';
import { mergeById, mergeCards, mergeMistakes } from '../src/utils/mergeState.js';
import { stripInternalLabels } from '../src/utils/tutorMarkdown.js';
import { parseUserStateBody, writeUserState } from '../server/platform/userState.mjs';
import { verifiedExamFacts } from '../server/tutor/prompt.mjs';
import { MOCK_FORMATS } from '../server/content/examFormats.mjs';
import { gradeSession } from '../server/platform/testSessions.mjs';
import { examPages, legalPages, questionPages, sitemap } from '../scripts/build-static.mjs';
import { CASES } from '../scripts/tutor-eval.mjs';

test('prognoz fanlarni aralashtirmaydi va faqat mock imtihonlardan hisoblanadi', () => {
  const rows = forecastBySubject([
    { testId: 'mock-matematika-1', percent: 20 }, { testId: 'mock-tarix-1', percent: 90 }, { testId: 'algebra-7', percent: 100 },
    { testId: 'mock-matematika-2', percent: 40 }, { testId: 'mock-ona-tili-1', percent: 70 },
  ]);
  assert.deepEqual(rows.map(({ subject, percent, count, grade }) => [subject, percent, count, grade]), [['matematika', 30, 2, null], ['tarix', 90, 1, 'A'], ['ona-tili', 70, 1, 'B']]);
});

test('natijalar tarixi: mavzu testlari va mock imtihonlar ajraladi, hech bir urinish yo‘qolmaydi', () => {
  const attempts = [
    { testId: 'mock-huquq-1', type: 'mock' }, { testId: 'huquq', type: 'mock' }, { testId: 'tarix', type: 'test' }, { testId: 'huquq-8', type: 'topic' },
    { testId: 'algebra-7-final', type: 'final' }, { testId: 'pro-oila', type: 'topic' }, { testId: 'mock-tarix-random' }, { testId: 'unknown' }, {},
  ];
  const { topics, exams } = splitAttempts(attempts);
  assert.deepEqual(exams.map((item) => item.testId), ['mock-huquq-1', 'huquq', 'tarix', 'mock-tarix-random']);
  assert.deepEqual(exams.filter(isLevelTest).map((item) => item.testId), ['huquq', 'tarix']);
  assert.equal(topics.length + exams.length, attempts.length);
});

test('javobsiz savol xato sanalmaydi', () => {
  const questions = [
    { text: 'a', options: ['1', '2'], answer: 0 }, { text: 'b', options: ['1', '2'], answer: 0 },
    { type: 'open', text: 'c', answer: '5' }, { type: 'open', text: 'd', answer: '5' },
    { type: 'matching', text: 'e', options: ['1', '2'], prompts: ['x'], answer: [1] },
  ];
  const graded = gradeSession(questions, { 0: 1, 2: '4' });
  const { errors } = attemptFromResult({ sessionId: 's', testId: 'mock-tarix-1', ...graded });
  assert.deepEqual(errors.map(isSkipped), [false, true, false, true, true]);
  assert.equal(isSkipped({ text: 'eski yozuv', options: [], back: 'x' }), false);
});

test('ikki qurilmadagi holat birlashadi', () => {
  assert.deepEqual(mergeById([{ id: 1, a: 1 }], [{ id: 1, a: 2 }, { id: 2 }]), [{ id: 1, a: 1 }, { id: 2 }]);
  const cards = mergeCards({ flashcardStatus: { x: 'known' }, cardSchedule: { x: { dueAt: 10, intervalDays: 0 } } }, { flashcardStatus: { x: 'unknown', y: 'known' }, cardSchedule: { x: { dueAt: 20, intervalDays: 0 }, y: { dueAt: 5 } } }, 1);
  assert.deepEqual(cards.flashcardStatus, { x: 'unknown', y: 'known' });
  const merged = mergeMistakes({ mistakes: [{ key: 'a', missedAt: 5 }], dismissed: { b: 9 } }, { mistakes: [{ key: 'b', missedAt: 3 }, { key: 'c', missedAt: 7 }], dismissed: {} });
  assert.deepEqual(merged.mistakes.map((item) => item.key), ['c', 'a']);
});

test('eskirgan versiya bilan yozish rad etiladi', async () => {
  const sql = async (strings) => (strings.join('?').includes('SELECT key, data') ? [{ key: 'tests', data: { attempts: [1] }, version: '42' }] : []);
  const parsed = parseUserStateBody({ key: 'tests', data: {}, base: '7' });
  assert.equal(parsed.base, '7');
  assert.deepEqual(await writeUserState(sql, 'u', parsed), { conflict: true, data: { attempts: [1] }, version: '42' });
  assert.equal((await writeUserState(sql, 'u', parseUserStateBody({ key: 'tests', data: {} }))).ok, true);
});

test('tutor: daraja chegaralari bor, ichki belgi ko\'rinmaydi', () => {
  assert.match(verifiedExamFacts(MOCK_FORMATS), /A\+ = 70 and above, A = 65-69\.9, .*C = 46-49\.9/);
  assert.equal(stripInternalLabels('Matematikada 45 ta savol bor [Verified Exam Facts].'), 'Matematikada 45 ta savol bor.');
  assert.equal(stripInternalLabels('45 ta **[VERIFIED EXAM FACTS block]**'), '45 ta');
  assert.equal(stripInternalLabels('[0; 5] oraliq'), '[0; 5] oraliq');
  assert.ok(CASES.length >= 50);
});

test('ochiq sahifalar: har birining nomi alohida, Pro matn yo\'q', () => {
  const pages = { ...legalPages(), ...questionPages(), ...examPages() };
  const titles = Object.values(pages).map((html) => html.match(/<title>(.*?)<\/title>/)[1]);
  assert.equal(new Set(titles).size, titles.length);
  for (const path of ['/privacy', '/terms', '/oferta', '/savollar', '/savollar/matematika']) assert.ok(pages[path], path);
  assert.ok(!Object.keys(pages).some((path) => path.includes('pro-')));
  for (const [path, html] of Object.entries(pages)) assert.doesNotMatch(html.replace(/<script type="application\/ld\+json">.*?<\/script>/, ''), /undefined|NaN|katex-error|<script/, path);
  assert.match(sitemap(Object.keys(pages).map((path) => [path, '2026-12-31'])), /savollar\/matematika/);
});
