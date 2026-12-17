const DAY_MS = 24 * 60 * 60 * 1000

// Karta hali ko'rib chiqilmagan bo'lsa (schedule yo'q) — darhol navbatda.
// Ko'rib chiqilgan bo'lsa — faqat rejalashtirilgan sana (dueAt) kelganda qaytadi.
export const isCardDue = (schedule, now = Date.now()) => !schedule || schedule.dueAt <= now

// Hammasi hozircha "due" bo'lmasa, eng yaqin karta necha kundan keyin
// qaytishini hisoblaydi (sidebar/empty-state hintlari uchun).
export const daysUntilNextDue = (cards, schedule, now = Date.now()) => {
  const future = cards.map(card => schedule[card.id]?.dueAt).filter(time => time > now)
  if (!future.length) return null
  return Math.max(1, Math.ceil((Math.min(...future) - now) / DAY_MS))
}
