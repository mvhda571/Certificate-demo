import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isVisible, setAdminDecisions, mockVariantQuestions, listMockVariants } from '../server/content/questionBank.mjs';
import { gradeQuestion } from '../server/platform/testSessions.mjs';

const { questions } = JSON.parse(readFileSync(new URL('../server/content/authoredQuestions.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(questions.map((q) => [q.id, q]));

test('every authored question has the required fields and starts as needs_review', () => {
  for (const q of questions) {
    for (const key of ['id', 'subject', 'grade', 'topic', 'type', 'text', 'explanation', 'status', 'source_note']) assert.ok(q[key], `${q.id}.${key}`);
    assert.ok('source_url' in q, `${q.id}.source_url`);
    assert.equal(q.status, 'needs_review', q.id);
    assert.equal(isVisible(q.id), false, q.id);
    if (q.type === 'matching') {
      assert.equal(q.answer.length, q.prompts.length, q.id);
      assert.equal(new Set(q.answer).size, q.answer.length, `${q.id} duplicate pair`);
      assert.ok(q.answer.every((i) => Number.isInteger(i) && i >= 0 && i < q.options.length), q.id);
      assert.ok(q.options.length > q.prompts.length || q.subject === 'tarix', `${q.id} needs a distractor`);
    } else {
      assert.equal(q.type, 'open', q.id);
      assert.ok(q.parts?.every((p) => p.answer?.length) || q.answer?.length, q.id);
    }
  }
});

// Ikkinchi, mustaqil yechim: matematika javoblari kod bilan qayta hisoblanadi.
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const computed = {
  'NEW-MATH-M1': [(11 - 5) / 2, (8 + 7) / 3, 2 * 4, 5 - 9],
  'NEW-MATH-M2': [Math.log2(32), Math.log(81) / Math.log(3), Math.log10(0.001), Math.log(Math.sqrt(5)) / Math.log(5)],
  'NEW-MATH-M3': [36, 28, 25, 9 * Math.PI],
  'NEW-MATH-M4': [3 + 4 * 4, 2 * 3 ** 3, (10 * 11) / 2, 10 + 5 * -3],
  'NEW-MATH-O1': [(5 - Math.sqrt(25 - 24)) / 2, (5 + Math.sqrt(25 - 24)) / 2],
  'NEW-MATH-O2': [(19 - 7) / 4, 7 - 2 * 3 + 9 * 3],
  'NEW-MATH-O3': [Math.sin(Math.PI / 12) ** 2 + Math.cos(Math.PI / 12) ** 2 + Math.tan(Math.PI / 4)],
  'NEW-MATH-O4': [Math.hypot(6, 8)],
  'NEW-MATH-O5': [Math.log2(32) - 1],
  'NEW-MATH-O6': [fact(5), fact(4) * fact(2)],
};
const value = (text) => (text.includes('π') ? Number(text.replace('π', '') || 1) * Math.PI : Number(text.replace('−', '-').replace(',', '.').replace(/^(-?\d+)\/(\d+)$/, (_, a, b) => a / b)));

test('math answers match an independent computation', () => {
  for (const [id, expected] of Object.entries(computed)) {
    const q = byId[id];
    const given = q.type === 'matching' ? q.answer.map((i) => q.options[i]) : (q.parts ? q.parts.map((p) => p.answer[0]) : q.answer.slice(0, 1));
    assert.equal(given.length, expected.length, id);
    given.forEach((g, i) => assert.ok(Math.abs(value(g) - expected[i]) < 1e-9, `${id}[${i}] ${g} != ${expected[i]}`));
  }
  assert.deepEqual(Object.keys(computed).sort(), questions.filter((q) => q.subject === 'matematika').map((q) => q.id).sort());
});

test('authored questions grade correctly and appear in the mock only after admin approval', () => {
  const m1 = byId['NEW-MATH-M1'];
  assert.equal(gradeQuestion(m1, m1.answer).earned, 4);
  assert.equal(gradeQuestion(byId['NEW-TARIX-O3'], ['1865', ' alimqul ']).earned, 2);
  const variant = listMockVariants('matematika')[0].id;
  assert.ok(!mockVariantQuestions(variant, 'matematika').some((q) => q.id.startsWith('NEW-')));
  setAdminDecisions([{ question_id: 'NEW-MATH-M1', status: 'approved' }, { question_id: 'NEW-MATH-O1', status: 'approved' }]);
  try {
    const ids = mockVariantQuestions(variant, 'matematika').map((q) => q.id);
    assert.ok(ids.length <= 45);
    if (ids.length < 45) assert.ok(ids.includes('NEW-MATH-M1') && ids.includes('NEW-MATH-O1'));
  } finally {
    setAdminDecisions([]);
  }
});
