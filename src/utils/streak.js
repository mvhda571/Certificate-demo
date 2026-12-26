const TIME_ZONE = 'Asia/Tashkent'
// Streak kuni shuncha to'g'ri javobdan keyin hisoblanadi (server ham shu qiymatni ishlatadi).
export const STREAK_GOAL = 10
// Bitta o'tkazib yuborilgan kun streak'ni uzmaydi: shuncha kunda bir marta o'zi muzlaydi.
export const FREEZE_EVERY_DAYS = 7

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

// Kalendar kunlari: streak son bo'lib saqlanadi, uning kunlari oxirgi kundan orqaga sanab tiklanadi.
// Muzlatilgan kun streak'ni uzmaydi, lekin unga qo'shilmaydi ham. saved — bazadagi { day, frozen } qatorlari.
export function streakDays({ streak, lastStudyDate, saved = [] }) {
  const frozen = new Set(saved.filter((row) => row.frozen).map((row) => row.day))
  const done = new Set(saved.filter((row) => !row.frozen).map((row) => row.day))
  let day = lastStudyDate
  for (let left = Math.min(Number(streak) || 0, 3660); day && left > 0; day = addDaysToDateKey(day, -1)) {
    if (frozen.has(day)) continue
    done.add(day)
    left -= 1
  }
  return { done: [...done].sort(), frozen: [...frozen].sort() }
}

export function longestStreak(done, frozen = []) {
  const studied = new Set(done)
  const kept = [...new Set([...done, ...frozen])].sort()
  let best = 0
  let run = 0
  kept.forEach((day, index) => {
    if (index && addDaysToDateKey(kept[index - 1], 1) !== day) run = 0
    if (studied.has(day)) run += 1
    best = Math.max(best, run)
  })
  return best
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
