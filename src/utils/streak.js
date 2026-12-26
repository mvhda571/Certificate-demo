const TIME_ZONE = 'Asia/Tashkent'
// Streak kuni shuncha to'g'ri javobdan keyin hisoblanadi (server ham shu qiymatni ishlatadi).
export const STREAK_GOAL = 10

export function tashkentDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

// Sana ustuni realtime yoki API'dan 'YYYY-MM-DD', Date yoki to'liq vaqt ('2026-12-24T19:00:00Z') bo'lib kelishi mumkin.
// To'liq vaqt Toshkent kuniga o'giriladi, aks holda kun bittaga orqada qolib, streak 0 ko'rinardi.
export function toDateKey(value) {
  if (!value) return null
  if (!(value instanceof Date) && !/T|\d \d/.test(value)) return String(value).slice(0, 10)
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value).slice(0, 10) : tashkentDateKey(date)
}

export function addDaysToDateKey(value, amount) {
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + amount))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

export function getStreakWeek(streakValue, lastStudyDate, today = tashkentDateKey()) {
  const yesterday = addDaysToDateKey(today, -1)
  const active = lastStudyDate === today || lastStudyDate === yesterday
  const streak = active ? Math.max(0, Number(streakValue) || 0) : 0
  const todayDate = new Date(`${today}T00:00:00Z`)
  const mondayOffset = (todayDate.getUTCDay() + 6) % 7
  const weekStart = addDaysToDateKey(today, -mondayOffset)
  const streakStart = streak ? addDaysToDateKey(lastStudyDate, -(streak - 1)) : ''
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDaysToDateKey(weekStart, index)
    return {
      date,
      today: date === today,
      completed: Boolean(streak && date >= streakStart && date <= lastStudyDate),
    }
  })

  return { streak, studiedToday: lastStudyDate === today, days }
}
