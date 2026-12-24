import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isVisible, setAdminDecisions, mockVariantQuestions } from '../server/content/questionBank.mjs';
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

test('authored questions grade correctly and appear in the mock only after admin approval', () => {
  const m1 = byId['NEW-TARIX-M1'];
  assert.equal(gradeQuestion(m1, m1.answer).earned, m1.answer.length);
  assert.equal(gradeQuestion(byId['NEW-TARIX-O3'], ['1865', ' alimqul ']).earned, 2);
  assert.ok(!mockVariantQuestions('random', 'tarix').some((q) => q.id.startsWith('NEW-')));
  setAdminDecisions([{ question_id: 'NEW-TARIX-M1', status: 'approved' }, { question_id: 'NEW-TARIX-O1', status: 'approved' }]);
  try {
    const ids = mockVariantQuestions('random', 'tarix').map((q) => q.id);
    assert.equal(ids.length, 45);
    assert.ok(ids.includes('NEW-TARIX-M1') && ids.includes('NEW-TARIX-O1'));
  } finally {
    setAdminDecisions([]);
  }
});
