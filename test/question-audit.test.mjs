import test from 'node:test';
import assert from 'node:assert/strict';

test('the Telegram bot does not serve questions that are hidden on the site', async () => {
  const { questionById } = await import('../server/telegram/questions.mjs');
  assert.equal(questionById('ozbekiston-9:22:0'), null); // tarix-9:q22:0 — izoh faqat eslatma
  assert.ok(questionById('ozbekiston-9:22:1'));
});
