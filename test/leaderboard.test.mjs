import assert from 'node:assert/strict';
import test from 'node:test';
import { awardXp, DAILY_TEST_XP_LIMIT, parseXpReward } from '../server/platform/leaderboard.mjs';

test('lesson XP rewards use a fixed server-side amount and a server-built event id', () => {
  assert.deepEqual(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '1', eventId: 'ignored' }), {
    type: 'lesson',
    eventId: 'lesson:tarix-6:1',
    xp: 0,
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
    xp: 0,
    subjectId: 'tarix-9-jahon',
    lessonId: '1',
    lessonTitle: 'Jahon tarixi',
  });
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'fake-course', lessonId: '1' }), null);
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '999' }), null);
  assert.equal(parseXpReward({ type: 'lesson', subjectId: 'tarix-6', lessonId: '1', lessonTitle: 'x'.repeat(161) }), null);
});

test('the browser cannot claim test XP: only server test sessions award it', () => {
  for (const body of [
    { type: 'test', testId: 'tarix', kind: 'mock', percent: 86 },
    { type: 'test', testId: 'tarix-6', kind: 'topic', topicId: '3', percent: 100 },
    { type: 'test', eventId: 'anything:goes:123', percent: 100 },
  ]) assert.equal(parseXpReward(body), null);
});

test('test XP is capped per Tashkent day inside the award query', async () => {
  let query = '';
  const sql = async (strings) => {
    query ||= strings.join('?');
    return [{ xp: 1200, streak: 1, last_study_date: '2026-02-02', awarded: 200 }];
  };
  const result = await awardXp(sql, 'user-1', { type: 'test', eventId: 'session:x', xp: 500, subjectId: 'tarix', lessonId: null, lessonTitle: 'x' });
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

test('public leaderboards show a default nickname, never the real name or photo', async () => {
  const { publicNickname, PUBLIC_NICKNAME_SQL } = await import('../server/platform/leaderboard.mjs')
  const { readFileSync } = await import('node:fs')
  const id = '3f2504e0-4f89-11d3-9a0c-0305e82c3301'
  assert.equal(publicNickname(id), publicNickname(id))
  assert.match(publicNickname(id), /^O‘quvchi-[0-9A-F]{5}$/)
  // md5('3f25…3301') = 'a7a1…' — Postgres md5() bilan bir xil hex.
  const { createHash } = await import('node:crypto')
  assert.equal(publicNickname(id).slice(-5), createHash('md5').update(id).digest('hex').slice(0, 5).toUpperCase())
  assert.match(PUBLIC_NICKNAME_SQL, /md5\(id::text\)/)
  const live = readFileSync(new URL('../server/platform/realtime.mjs', import.meta.url), 'utf8')
  const query = live.slice(live.indexOf('export function sealLeaderboardQuery'))
  assert.doesNotMatch(query, /display_name|photo_url|first_name|email/)
  const bot = readFileSync(new URL('../server/telegram/bot.mjs', import.meta.url), 'utf8')
  const rating = bot.slice(bot.indexOf('async function rating'), bot.indexOf('async function rating') + 900)
  assert.doesNotMatch(rating, /display_name/)
})
