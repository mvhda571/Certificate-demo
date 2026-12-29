import assert from 'node:assert/strict';
import test from 'node:test';
import { call, courses, expired, full, isOpenCourse, legacy, limited, mockSql, post, secretsOf } from './pro-helpers.mjs';

test('test API: Standart va sinov faqat ochiq darslik testlarini, 1-mavzu testini esa hamma boshlaydi', async () => {
  for (const [entry, lang] of courses.flatMap((item) => [[item, 'uz'], [item, 'ru']])) {
    const start = (account, extra) => call(post('/api/tests/start', { source: 'konspekt', key: entry.key, lang, ...extra }), mockSql(account));
    const secrets = secretsOf(entry, lang, 1);
    const parts = [{ part: 'topic', topicId: 2 }, { part: 'midterm' }, { part: 'final' }];
    if (isOpenCourse(entry)) {
      for (const account of Object.values(limited)) for (const extra of parts) assert.equal((await start(account, extra)).status, 200, entry.key);
    }
    for (const account of isOpenCourse(entry) ? [expired] : [...Object.values(limited), legacy, expired]) {
      for (const extra of [...parts, { part: 'topic', topicId: '2' }, { part: 'topic' }, { part: 'midterm', topicId: 1 }]) {
        const { status, body } = await start(account, extra);
        assert.deepEqual([status, body], [402, { error: account === expired ? 'subscription_required' : 'pro_required' }], `${entry.key} ${JSON.stringify(extra)}`);
      }
      const open = await start(account, { part: 'topic', topicId: 1 });
      assert.equal(open.status, 200);
      // Qonun kitobida har modda bir marta so'raladi, shuning uchun 1-mavzu testi qisqaroq bo'lishi mumkin.
      if (entry.official) assert.ok(open.body.questions.length >= 5, entry.key);
      else assert.equal(open.body.questions.length, 15);
      const text = JSON.stringify(open.body);
      assert.equal(secrets.find((secret) => text.includes(secret)), undefined, entry.key);
    }
    for (const account of Object.values(full)) for (const extra of parts) assert.equal((await start(account, extra)).status, 200, entry.key);
  }
  // Boshqa kurslarda expired avvalgidek yopiq.
  assert.equal((await call(post('/api/tests/start', { source: 'konspekt', key: 'fizika-7', part: 'topic', topicId: 1 }), mockSql(expired))).status, 402);
});
