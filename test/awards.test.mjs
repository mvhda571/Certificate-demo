import assert from 'node:assert/strict'
import test from 'node:test'
import { calendarView, cupProgress, earnedSkins, handleAwardsRequest, nextCup, recordStudy } from '../server/platform/awards.mjs'
import rewardCatalog from '../server/platform/rewardCatalog.json' with { type: 'json' }
import { addDaysToDateKey, STREAK_GOAL, streakDays } from '../src/utils/streak.js'

const THIS_WEEK = '2027-03-01' // dushanba
const daysFrom = (start, end) => { const list = []; for (let day = start; day < end; day = addDaysToDateKey(day, 1)) list.push(day); return list }
const weeks = (...places) => places.map((place, index) => ({ week: addDaysToDateKey(THIS_WEEK, -7 * (places.length - index)), place }))
const run = (places, { skip = [], today = THIS_WEEK } = {}) => cupProgress({
  weeks: weeks(...places).filter(item => item.place), thisWeek: THIS_WEEK, today,
  days: daysFrom(addDaysToDateKey(THIS_WEEK, -70), today).filter(day => !skip.includes(day)),
})

test('cups need consecutive weeks in the top 3 or in first place', () => {
  assert.deepEqual(run([3]).earned, [])
  assert.deepEqual(run([3, 2]).earned, ['bronza'])
  assert.deepEqual(run([3, 2, 1, 3]).earned, ['bronza', 'kumush'])
  assert.deepEqual(run([1, 1]).earned, ['bronza', 'zumrad'])
  assert.deepEqual(run([1, 1, 1, 1, 1, 1, 1, 1]).earned, ['bronza', 'kumush', 'oltin', 'zumrad', 'yoqut', 'olmos'])
  // Orada top 3 dan chiqib ketgan hafta ketma-ketlikni uzadi.
  assert.deepEqual(run([3, null, 2]).earned, [])
})

test('a missed streak day breaks the run, also in the current week', () => {
  assert.deepEqual(run([2, 2], { skip: [addDaysToDateKey(THIS_WEEK, -3)] }).earned, [])
  assert.deepEqual(run([2, 2], { today: '2027-03-04' }).run, { 1: 0, 3: 2 })
  assert.deepEqual(run([2, 2], { today: '2027-03-04', skip: ['2027-03-02'] }).run, { 1: 0, 3: 0 })
})

test('the next cup is the closest one in the student’s line', () => {
  assert.deepEqual(nextCup([], { 1: 0, 3: 1 }), { id: 'bronza', place: 3, weeksLeft: 1 })
  assert.deepEqual(nextCup(['bronza'], { 1: 0, 3: 2 }), { id: 'kumush', place: 3, weeksLeft: 2 })
  assert.equal(nextCup(['bronza'], { 1: 1, 3: 2 }, true).id, 'zumrad')
  assert.equal(nextCup(['bronza', 'kumush', 'oltin'], { 1: 0, 3: 8 }).id, 'zumrad')
  assert.equal(nextCup(['bronza', 'kumush', 'oltin', 'zumrad', 'yoqut', 'olmos'], { 1: 8, 3: 8 }), null)
})

test('silver needs a 30-day streak or a finished course, gold needs both and an 80% final', () => {
  const course = 'fizika-8'
  const lessons = rewardCatalog.lessons[course].map(id => ({ subject_id: course, lesson_id: String(id) }))
  assert.deepEqual(earnedSkins({ streak30: false, lessons: lessons.slice(1), finals: [] }), [])
  assert.deepEqual(earnedSkins({ streak30: true, lessons: [], finals: [] }), ['kumush'])
  assert.deepEqual(earnedSkins({ streak30: false, lessons, finals: [`${course}-final`] }), ['kumush'])
  assert.deepEqual(earnedSkins({ streak30: true, lessons, finals: ['fizika-9-final'] }), ['kumush'])
  assert.deepEqual(earnedSkins({ streak30: true, lessons, finals: [`${course}-final`] }), ['kumush', 'oltin'])
})

test('the streak goal is checked in the database and bad amounts are ignored', async () => {
  const seen = []
  const sql = async (strings, ...values) => {
    if (/CREATE|ALTER|SET last_study_date = frozen/.test(strings.join(''))) return []
    seen.push(values)
    return [{ correct: 4, streak: 2, last_study_date: '2027-03-01' }]
  }
  assert.deepEqual(await recordStudy(sql, 'u1', -5), { todayCorrect: 4, streak: 2, lastStudyDate: '2027-03-01' })
  assert.equal(seen[0][1], 0)
  assert.ok(seen[0].includes(STREAK_GOAL))
})

test('a frozen day keeps the run but is not counted, and the next freeze comes a week later', () => {
  const saved = [{ day: '2027-02-27', frozen: true }, { day: '2027-02-28', frozen: false }]
  assert.deepEqual(streakDays({ streak: 3, lastStudyDate: '2027-02-28', saved }), { done: ['2027-02-25', '2027-02-26', '2027-02-28'], frozen: ['2027-02-27'] })
  const view = today => calendarView({ streak: 3, lastStudyDate: '2027-02-28', saved, today })
  assert.deepEqual([view('2027-03-05').freezeReady, view('2027-03-06').freezeReady, view('2027-03-05').freezeReadyOn], [false, true, '2027-03-06'])
  assert.equal(calendarView({ streak: 0, lastStudyDate: null, saved: [], today: '2027-03-01' }).freezeReady, true)
})

test('awards API is closed for guests', async () => {
  const response = await handleAwardsRequest(new Request('http://localhost/api/awards'), async () => [])
  assert.equal(response.status, 401)
})
