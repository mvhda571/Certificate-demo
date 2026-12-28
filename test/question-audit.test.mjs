import test from 'node:test';
import assert from 'node:assert/strict';

test('the Telegram bot does not serve questions that are hidden on the site', async () => {
  const { setAdminDecisions } = await import('../server/content/questionBank.mjs');
  setAdminDecisions([{ question_id: 'tarix-9:q22:0', status: 'needs_review' }]);
  const { questionById } = await import('../server/telegram/questions.mjs');
  assert.equal(questionById('ozbekiston-9:22:0'), null); // tarix-9:q22:0
  assert.ok(questionById('ozbekiston-9:22:1'));
});

test('no question is left waiting for review because of a letters-only explanation', async () => {
  const { default: review } = await import('../server/content/questionReview.json', { with: { type: 'json' } });
  assert.deepEqual(Object.keys(review.questions), []);
});
