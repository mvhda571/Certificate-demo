import test from 'node:test';
import assert from 'node:assert/strict';
import { bestTopicPercent, insertAttempt, listAttempts, parseAttemptBody } from '../server/platform/attempts.mjs';

const body = (extra) => ({ clientId: '1766400000000', testId: 'fizika-7', kind: 'topic', topicId: 1, title: 'T', score: 3, total: 10, percent: 30, answers: [], mistakes: [{ question: 'q', selected: 'a', correct: 'b' }], ...extra });

test('attempts: validatsiya', () => {
  assert.equal(parseAttemptBody(body()).topicId, '1');
  assert.equal(parseAttemptBody(body({ percent: 101 })), null);
  assert.equal(parseAttemptBody(body({ clientId: 'bad id' })), null);
  assert.equal(parseAttemptBody(body({ mistakes: [{ x: 'a'.repeat(250_000) }] })), null);
  assert.equal(parseAttemptBody(body({ createdAt: Date.now() + 86_400_000 })).createdAt, null);
});

test('attempts: faqat qo\'shiladi, eng yaxshi natija olinadi', async () => {
  const rows = [];
  const sql = async (strings, ...values) => {
    const q = strings.join('?');
    if (q.includes('INSERT INTO app_test_attempts')) {
      if (!rows.some((row) => row.client_id === values[1])) rows.push({ client_id: values[1], test_id: values[2], kind: values[3], topic_id: values[4], percent: values[8], created_at: new Date() });
    }
    if (q.includes('max(percent)')) return [{ best: Math.max(0, ...rows.filter((row) => row.test_id === values[1] && row.topic_id === values[2]).map((row) => row.percent)) }];
    if (q.includes('FROM app_test_attempts WHERE')) return rows;
    return [];
  };
  await insertAttempt(sql, 'u1', parseAttemptBody(body({ clientId: 'a1', percent: 69 })));
  assert.equal(await bestTopicPercent(sql, 'u1', 'fizika-7', 1), 69);
  await insertAttempt(sql, 'u1', parseAttemptBody(body({ clientId: 'a2', percent: 70 })));
  await insertAttempt(sql, 'u1', parseAttemptBody(body({ clientId: 'a3', percent: 0 })));
  await insertAttempt(sql, 'u1', parseAttemptBody(body({ clientId: 'a3', percent: 100 }))); // takror yuborish ustidan yozmaydi
  assert.equal(await bestTopicPercent(sql, 'u1', 'fizika-7', 1), 70);
  assert.equal((await listAttempts(sql, 'u1')).attempts.length, 3);
});
