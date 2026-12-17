import assert from 'node:assert/strict';
import test from 'node:test';
import { awardXp, DAILY_TEST_XP_LIMIT, parseXpReward } from '../server/platform/leaderboard.mjs';

test('lesson XP rewards use a fixed server-side amount and a server-built event id', () => {
  assert.deepEqual(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '1', eventId: 'ignored' }), {
    type: 'lesson',
    eventId: 'lesson:tarix-6:1',
    xp: 100,
    subjectId: 'tarix-6',
    lessonId: '1',
    lessonTitle: null,
  });
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: 'lesson with spaces' }), null);
});

test('lesson rewards require a course and lesson that exist in the catalog', () => {
  assert.deepEqual(parseXpReward({
    type: 'lesson',
    subjectId: 'tarix-9-jahon',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  }), {
    type: 'lesson',
    eventId: 'lesson:tarix-9-jahon:1',
    xp: 100,
    subjectId: 'tarix-9-jahon',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  });
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'fake-course', lessonId: '1' }), null);
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '999' }), null);
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '1', lessonTitle: 'x'.repeat(161) }), null);
});

test('test XP rewards accept only integer percentages from 0 to 100', () => {
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', percent: 86 }).xp, 860);
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', percent: 101 }), null);
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', percent: 42.5 }), null);
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', xp: 100000 }), null);
});

test('server-scored exams cannot be rewarded with a browser-sent percentage', () => {
  for (const kind of ['mock', 'test', 'final']) {
    assert.equal(parseXpReward({ type: 'test', testId: 'tarix', kind, percent: 100 }), null);
    assert.equal(parseXpReward({ type: 'test', testId: 'matematika', kind, percent: 100 }), null);
    assert.equal(parseXpReward({ type: 'test', testId: 'math-uzbmb-8001710', kind, percent: 100 }), null);
  }
});

test('test rewards reject unknown test ids and give one stable event id per test', () => {
  assert.equal(parseXpReward({ type: 'test', testId: 'made-up-test', percent: 100 }), null);
  assert.equal(parseXpReward({ type: 'test', eventId: 'anything:goes:123', percent: 100 }), null);
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6', kind: 'hacker', percent: 100 }), null);
  const first = parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', percent: 70, id: 1 });
  const retake = parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', percent: 100, id: 2 });
  assert.equal(first.eventId, retake.eventId);
  assert.equal(first.eventId, 'test:tarix-6-final:final');
});

test('topic and progress tests must name a real topic of that course', () => {
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6', kind: 'topic', topicId: '3', percent: 80 }).eventId, 'test:tarix-6:topic:3');
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6', kind: 'topic', topicId: '999', percent: 80 }), null);
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6', kind: 'topic', percent: 80 }), null);
  assert.equal(parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', topicId: '1', percent: 80 }), null);
});

test('test XP is capped per Tashkent day inside the award query', async () => {
  let query = '';
  const sql = async (strings) => {
    query ||= strings.join('?');
    return [{ xp: 1200, streak: 1, last_study_date: '2026-02-02', awarded: 200 }];
  };
  const reward = parseXpReward({ type: 'test', testId: 'tarix-6-final', kind: 'final', percent: 50 });
  const result = await awardXp(sql, 'user-1', reward);
  assert.equal(result.awarded, 200);
  assert.match(query, /test_today/);
  assert.match(query, /LEAST/);
  assert.equal(DAILY_TEST_XP_LIMIT, 1000);
});

test('study rewards do not award XP and update streak using the server calendar', async () => {
  const reward = parseXpReward({ type: 'study' });
  assert.deepEqual(reward, { type: 'study', xp: 0 });
  let query = '';
  const sql = async (strings) => {
    query = strings.join('');
    return [{ xp: 250, streak: 4, last_study_date: '2026-02-02' }];
  };

  assert.deepEqual(await awardXp(sql, 'user-1', reward), {
    xp: 250,
    streak: 4,
    lastStudyDate: '2026-02-02',
    awarded: 0,
  });
  assert.match(query, /Asia\/Tashkent/);
  assert.match(query, /last_study_date/);
});
