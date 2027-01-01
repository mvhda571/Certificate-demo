// Ikki qurilmadagi ro'yxatlarni id bo'yicha birlashtiradi (bir xil id — shu qurilmadagisi qoladi).
export function mergeById(local = [], remote = []) {
  const seen = new Set(local.map(item => String(item.id)))
  return [...local, ...remote.filter(item => !seen.has(String(item.id)))]
}

// Kartochkalar: har karta uchun oxirgi marta takrorlangan holat olinadi.
export function mergeCards(local, remote, dayMs = 24 * 60 * 60 * 1000) {
  const reviewedAt = item => (item ? item.dueAt - (item.intervalDays || 0) * dayMs : 0)
  const flashcardStatus = { ...remote.flashcardStatus, ...local.flashcardStatus }
  const cardSchedule = { ...remote.cardSchedule, ...local.cardSchedule }
  for (const [id, item] of Object.entries(remote.cardSchedule || {})) {
    if (reviewedAt(item) <= reviewedAt(local.cardSchedule?.[id])) continue
    cardSchedule[id] = item
    if (remote.flashcardStatus?.[id]) flashcardStatus[id] = remote.flashcardStatus[id]
  }
  return { ...remote, ...local, flashcardStatus, cardSchedule }
}

// Xatolar daftari: savol bo'yicha eng yangi yozuv; o'quvchi olib tashlaganlari qaytib chiqmaydi.
export function mergeMistakes(local, remote) {
  const dismissed = { ...remote.dismissed }
  for (const [key, at] of Object.entries(local.dismissed || {})) dismissed[key] = Math.max(at, dismissed[key] || 0)
  const byKey = new Map()
  for (const entry of [...(remote.mistakes || []), ...(local.mistakes || [])]) if (!(byKey.get(entry.key)?.missedAt > entry.missedAt)) byKey.set(entry.key, entry)
  return { dismissed, mistakes: [...byKey.values()].filter(entry => !((dismissed[entry.key] || 0) >= entry.missedAt)).sort((a, b) => b.missedAt - a.missedAt) }
}

// Ingliz tili: bajarilgan bo'lim va bilgan so'zlar qo'shiladi, testning eng yaxshi foizi, yozma ishning uzunrog'i qoladi.
export function mergeEnglish(local, remote) {
  const units = { ...remote.units }
  for (const [key, mine] of Object.entries(local.units || {})) {
    const other = units[key]
    if (!other) { units[key] = mine; continue }
    units[key] = { ...other, ...mine, test: Math.max(mine.test || 0, other.test || 0), text: (mine.text || '').length >= (other.text || '').length ? mine.text || '' : other.text }
    for (const part of ['done', 'known', 'g', 'l', 'sp']) units[key][part] = { ...other[part], ...mine[part] }
    units[key].xp = { ...other.xp }
    for (const [ex, xp] of Object.entries(mine.xp || {})) units[key].xp[ex] = Math.max(xp, units[key].xp[ex] || 0)
  }
  return { units }
}
