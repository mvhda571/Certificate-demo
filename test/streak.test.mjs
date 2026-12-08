import assert from 'node:assert/strict'
import test from 'node:test'
import { addDaysToDateKey, getStreakWeek, tashkentDateKey } from '../src/utils/streak.js'

test('Tashkent date keys change at local midnight, not UTC midnight', () => {
  assert.equal(tashkentDateKey(new Date('2026-02-01T18:59:00Z')), '2026-02-01')
  assert.equal(tashkentDateKey(new Date('2026-02-01T19:00:00Z')), '2026-02-02')
})

test('streak week continues from yesterday and marks the active days', () => {
  const week = getStreakWeek(3, '2026-02-02', '2026-02-03')
  assert.equal(week.streak, 3)
  assert.equal(week.studiedToday, false)
  assert.deepEqual(week.days.map(({ completed }) => completed), [true, false, false, false, false, false, false])
})

test('stale and missing study dates do not preserve a streak', () => {
  assert.equal(getStreakWeek(12, '2026-01-30', '2026-02-02').streak, 0)
  assert.equal(getStreakWeek(12, null, '2026-02-02').streak, 0)
})

test('date arithmetic crosses month and year boundaries', () => {
  assert.equal(addDaysToDateKey('2026-01-01', -1), '2025-12-31')
  assert.equal(addDaysToDateKey('2026-12-31', 1), '2027-01-01')
})
