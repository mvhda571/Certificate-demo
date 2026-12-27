import assert from 'node:assert/strict';
import test from 'node:test';
import { call, courses, expired, full, isOpenCourse, legacy, limited, mockSql, post, secretsOf } from './pro-helpers.mjs';

test('test API: Standart va sinov faqat ochiq darslik testlarini, legacy yopiqlarning 1-mavzusini boshlaydi', async () => {
  for (const [entry, lang] of courses.flatMap((item) => [[item, 'uz'], [item, 'ru']])) {
    const start = (account, extra) => call(post('/api/tests/start', { source: 'konspekt', key: entry.key, lang, ...extra }), mockSql(account));
    const secrets = secretsOf(entry, lang, 1);
    const parts = [{ part: 'topic', topicId: 2 }, { part: 'midterm' }, { part: 'final' }];
    assert.equal((await start(expired, { part: 'topic', topicId: 1 })).status, 402);
    if (isOpenCourse(entry)) {
      for (const account of Object.values(limited)) for (const extra of parts) assert.equal((await start(account, extra)).status, 200, entry.key);
      continue;
    }
    for (const account of [...Object.values(limited), legacy]) {
      for (const extra of [...parts, { part: 'topic', topicId: '2' }, { part: 'topic' }, { part: 'midterm', topicId: 1 }]) {
        const { status, body } = await start(account, extra);
        assert.deepEqual([status, body], [402, { error: 'pro_required' }], `${entry.key} ${JSON.stringify(extra)}`);
      }
      const open = await start(account, { part: 'topic', topicId: 1 });
      if (account !== legacy) { assert.equal(open.status, 402); continue; }
      assert.equal(open.status, 200);
      assert.equal(open.body.questions.length, 15);
      const text = JSON.stringify(open.body);
      assert.equal(secrets.find((secret) => text.includes(secret)), undefined, entry.key);
    }
    for (const account of Object.values(full)) for (const extra of parts) assert.equal((await start(account, extra)).status, 200, entry.key);
  }
  // Boshqa kurslarda expired avvalgidek yopiq.
  assert.equal((await call(post('/api/tests/start', { source: 'konspekt', key: 'fizika-7', part: 'topic', topicId: 1 }), mockSql(expired))).status, 402);
});
