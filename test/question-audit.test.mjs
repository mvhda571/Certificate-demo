import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isVisible } from '../server/content/questionBank.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const mock = read('../server/content/mathMockQuestions.json');
const checks = read('./fixtures/mock-checks.json');
const review = read('../server/content/questionReview.json');

test('every math mock question has an independent solution record', () => {
  for (const q of mock) assert.ok(checks[q.id], `${q.id} has no check`);
});

test('mock questions whose independent solution disagrees or is missing are hidden from students', () => {
  for (const q of mock) {
    const c = checks[q.id];
    const suspicious = q.isSourceError || c.answer == null || c.answer !== q.correctOption || c.doubt;
    if (!suspicious) continue;
    assert.equal(isVisible(q.id), false, q.id);
    assert.equal(review.questions[q.id]?.status, 'needs_review', `${q.id} not in review file — run npm run audit:questions`);
  }
});
