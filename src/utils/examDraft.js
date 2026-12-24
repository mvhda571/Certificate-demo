// Yakunlanmagan test qoralamasi: sahifa yangilansa yoki brauzer yopilsa, savollar va javoblar shu qurilmada qoladi.
// Vaqtni server hisoblaydi (deadline o'zgarmaydi), to'g'ri javoblar bu yerda yo'q.
const KEY = 'ca:exam-drafts'

function readAll() {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}')
    return Object.fromEntries(Object.entries(all).filter(([, draft]) => draft?.session?.deadlineMs > Date.now()))
  } catch { return {} }
}
function writeAll(all) {
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* xotira to'la yoki yopiq: test baribir ishlayveradi */ }
}
const idOf = (userId, startKey) => `${userId}|${startKey}`

export const readDraft = (userId, startKey) => readAll()[idOf(userId, startKey)] || null
export const listDrafts = userId => Object.values(readAll()).filter(draft => draft.userId === userId)
export function saveDraft(userId, startKey, session, answers) {
  writeAll({ ...readAll(), [idOf(userId, startKey)]: { userId, start: JSON.parse(startKey), session, answers } })
}
export function clearDraft(userId, startKey) {
  const all = readAll()
  delete all[idOf(userId, startKey)]
  writeAll(all)
}
