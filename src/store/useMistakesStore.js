import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { registerCloudStore } from '../utils/cloudState'
import { subjectOf } from '../utils/testSubject'
import { isSkipped } from '../utils/skipped'
import { mergeMistakes } from '../utils/mergeState'

// testId turli joylarda turlicha tuziladi ("ona-tili-6", "tarix-7-...", "math-uzbmb-...") — fan va sinfni shundan ajratamiz.
const gradeOf = testId => String(testId || '').match(/-(\d{1,2})(?=-|$)/)?.[1] || ''
const questionText = item => item.front || item.question || item.text || ''
// Bir savol har xil testlarda turli id bilan kelishi mumkin, shuning uchun fan + matn bo'yicha aniqlaymiz.
const keyOf = (subject, text) => `${subject}:${String(text).trim().toLowerCase().replace(/\s+/g, ' ')}`

function toEntry(item, meta) {
  const options = item.options || []
  const correctIndex = item.correctOption ?? item.answer
  const text = questionText(item)
  return {
    key: keyOf(meta.subject, text),
    question: text,
    options,
    selected: item.selectedText ?? (item.selectedOption == null ? null : options[item.selectedOption] ?? null),
    correct: item.back || options[correctIndex] || '',
    explanation: item.explanation || '',
    imageUrl: item.questionImageUrl || '',
    subject: meta.subject,
    grade: meta.grade,
    topic: item.topic || meta.title || '',
    missedAt: meta.date,
    missCount: 1,
  }
}

// Bitta urinishni daftarga qo'llash: xatolar qo'shiladi/yangilanadi, to'g'ri yechilganlari olib tashlanadi.
function applyTest(byKey, { testId, title, errors = [], solvedTexts = [], date }) {
  const meta = { subject: subjectOf(testId), grade: gradeOf(testId), title, date }
  // Javobsiz savol daftarga tushmaydi, lekin yechilgan ham sanalmaydi (oldingi xato o'chib ketmaydi).
  const wrong = errors.filter(item => !isSkipped(item)).map(item => toEntry(item, meta)).filter(entry => entry.question)
  const wrongKeys = new Set(errors.map(item => keyOf(meta.subject, questionText(item))))
  solvedTexts.map(text => keyOf(meta.subject, text)).forEach(key => { if (!wrongKeys.has(key)) byKey.delete(key) })
  wrong.forEach(entry => {
    const previous = byKey.get(entry.key)
    byKey.set(entry.key, previous ? { ...previous, ...entry, missCount: previous.missCount + 1 } : entry)
  })
}
const sorted = byKey => [...byKey.values()].sort((a, b) => b.missedAt - a.missedAt)

// Bazaga yoziladigan ko'rinish: savol, o'quvchi javobi, to'g'ri javob (+ natijalar sahifasi uchun asl maydonlar).
export const mistakeEntries = attempt => (attempt.errors || []).map(item => {
  const entry = toEntry(item, { subject: subjectOf(attempt.testId), title: attempt.title, date: attempt.date })
  return { ...item, question: entry.question, selected: entry.selected, correct: entry.correct, topic: entry.topic }
})
export const answerRows = (questions, errors) => {
  const wrong = new Map(errors.map(item => [questionText(item), item]))
  return questions.map(item => {
    const options = item.options || []
    const miss = wrong.get(questionText(item))
    const correct = item.back || options[item.correctOption ?? item.answer] || ''
    return { question: questionText(item), selected: miss ? (miss.selectedOption == null ? null : options[miss.selectedOption] ?? null) : correct, correct, isCorrect: !miss }
  })
}

export const useMistakesStore = create(persist((set) => ({
  mistakes: [],
  // O'quvchi o'zi olib tashlagan xatolar (kalit -> vaqt): daftar bazadan qayta tuzilganda qaytib chiqmaydi.
  dismissed: {},
  recordTest: ({ testId, title, errors = [], questions = [] }) => set(state => {
    const byKey = new Map(state.mistakes.map(entry => [entry.key, entry]))
    applyTest(byKey, { testId, title, errors, solvedTexts: questions.map(questionText), date: Date.now() })
    return { mistakes: sorted(byKey) }
  }),
  // Kirganda bazadagi barcha urinishlardan (eskidan yangiga) daftar qayta tuziladi; shu brauzerdagi eski yozuvlar saqlanadi.
  rebuild: attempts => set(state => {
    const byKey = new Map()
    const solvedAt = {}
    const skipped = new Set()
    ;[...attempts].sort((a, b) => (a.date || Number(a.id) || 0) - (b.date || Number(b.id) || 0)).forEach(attempt => {
      const date = attempt.date || Number(attempt.id) || Date.now()
      const solvedTexts = (attempt.answers || []).filter(row => row.isCorrect).map(row => row.question)
      const subject = subjectOf(attempt.testId)
      solvedTexts.forEach(text => { solvedAt[keyOf(subject, text)] = date })
      ;(attempt.errors || []).filter(isSkipped).forEach(item => skipped.add(keyOf(subject, questionText(item))))
      applyTest(byKey, { testId: attempt.testId, title: attempt.title, errors: attempt.errors || [], solvedTexts, date })
    })
    // Eski versiya javobsiz savollarni ham xato deb yozgan — ular tushirib qoldiriladi.
    state.mistakes.forEach(entry => { if (!byKey.has(entry.key) && !(skipped.has(entry.key) && entry.selected == null) && !(solvedAt[entry.key] > entry.missedAt)) byKey.set(entry.key, entry) })
    for (const [key, entry] of byKey) if ((state.dismissed[key] || 0) >= entry.missedAt) byKey.delete(key)
    return { mistakes: sorted(byKey) }
  }),
  removeMistake: key => set(state => ({ mistakes: state.mistakes.filter(entry => entry.key !== key), dismissed: { ...state.dismissed, [key]: Date.now() } })),
  clearMistakes: () => set(state => ({ mistakes: [], dismissed: { ...state.dismissed, ...Object.fromEntries(state.mistakes.map(entry => [entry.key, Date.now()])) } })),
}), { name: 'ncp-mistakes' }))

// Imtihon komponentlari uchun: noto'g'ri javoblar o'quvchi tanlagan variant bilan birga.
export const wrongAnswers = (questions, answers) => questions.flatMap((question, index) => answers[index] === question.answer ? [] : [{ ...question, selectedOption: answers[index] }])

registerCloudStore('mistakes', useMistakesStore, {
  merge: mergeMistakes,
  pick: ({ mistakes, dismissed }) => ({ mistakes: mistakes.slice(0, 300), dismissed }),
  empty: { mistakes: [], dismissed: {} },
  isEmpty: ({ mistakes }) => !mistakes.length,
})
