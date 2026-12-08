import assert from 'node:assert/strict';
import test from 'node:test';
import { awardXp, parseXpReward } from '../server/platform/leaderboard.mjs';

test('lesson XP rewards use a fixed server-side amount and require a unique event id', () => {
  assert.deepEqual(parseXpReward({ type: 'lesson', eventId: 'math:lesson:1' }), {
    type: 'lesson',
    eventId: 'math:lesson:1',
    xp: 100,
  });
  assert.equal(parseXpReward({ type: 'lesson', eventId: 'lesson with spaces' }), null);
});

test('lesson completion metadata is validated and tied to the XP event id', () => {
  assert.deepEqual(parseXpReward({
    type: 'lesson',
    eventId: 'lesson:history-9:1',
    subjectId: 'history-9',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  }), {
    type: 'lesson',
    eventId: 'lesson:history-9:1',
    xp: 100,
    subjectId: 'history-9',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  });
  assert.equal(parseXpReward({
    type: 'lesson',
    eventId: 'lesson:history-9:1',
    subjectId: 'other-subject',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  }), null);
  assert.equal(parseXpReward({
    type: 'lesson',
    eventId: 'lesson:history-9:1',
    subjectId: 'history-9',
    lessonId: '1',
    lessonTitle: 'x'.repeat(161),
  }), null);
});

test('test XP rewards accept only integer percentages from 0 to 100', () => {
  assert.equal(parseXpReward({ type: 'test', eventId: 'mock:test:1', percent: 86 }).xp, 860);
  assert.equal(parseXpReward({ type: 'test', eventId: 'mock:test:2', percent: 101 }), null);
  assert.equal(parseXpReward({ type: 'test', eventId: 'mock:test:3', percent: 42.5 }), null);
  assert.equal(parseXpReward({ type: 'test', eventId: 'mock:test:4', xp: 100000 }), null);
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
