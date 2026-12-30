import { examSubjects } from '../data/examSubjects.js'
import { subjectOf } from './testSubject.js'

export const LETTERS = 'ABCDEFGHIJ'

// Rasmiy daraja chegaralari (75 ballik shkala, UZBMB: https://gov.uz/en/uzbmb/news/view/141243). AI Tutor ham shu yerdan oladi.
export const GRADE_THRESHOLDS = [['A+', 70], ['A', 65], ['B+', 60], ['B', 55], ['C+', 50], ['C', 46]]

// Taxminiy daraja: yuqoridagi chegaralar foizga o'tkazilgan.
// Haqiqiy imtihonda ball Rasch modeli bilan hisoblanadi, shuning uchun bu taxmin xolos.
export function estimateGrade(percent) {
  if (percent >= 93) return 'A+'
  if (percent >= 86) return 'A'
  if (percent >= 78) return 'B+'
  if (percent >= 70) return 'B'
  if (percent >= 62) return 'C+'
  if (percent >= 55) return 'C'
  return null
}

// Har fan bo'yicha prognoz: faqat milliy sertifikat formatidagi mock'lar (testId `mock-<fan>-<variant>`), oxirgi 3 tasining o'rtachasi.
// attempts yangidan eskiga tartiblangan.
export function forecastBySubject(attempts) {
  const groups = new Map()
  for (const attempt of attempts) {
    if (!String(attempt.testId || '').startsWith('mock-')) continue
    const subject = subjectOf(attempt.testId)
    if (!groups.has(subject)) groups.set(subject, [])
    if (groups.get(subject).length < 3) groups.get(subject).push(attempt.percent || 0)
  }
  return [...groups].map(([subject, list]) => {
    const percent = Math.round(list.reduce((sum, value) => sum + value, 0) / list.length)
    return { subject, percent, count: list.length, grade: estimateGrade(percent) }
  })
}

// Natijalar tarixi: to'liq mock (testId `mock-…`) va daraja aniqlash testi (testId faqat fan nomi, kind 'mock') bitta bo'limda.
export const isLevelTest = attempt => !String(attempt.testId || '').startsWith('mock-') && (attempt.type === 'mock' || examSubjects.some(({ id }) => id === attempt.testId))
// Mock va daraja testining sarlavhasi serverda o'zbekcha saqlanadi, shuning uchun testId bo'yicha interfeys tilida tuziladi.
export const testTitle = (t, { testId, title, kind, type = kind }) => {
  const [, subject, variant] = /^mock-(.+)-(\d{1,3})$/.exec(testId) || []
  if (subject) return `${t(`mock.subjects.${subject}`)} · ${t('mock.format')} · ${variant}`
  if (isLevelTest({ testId, type })) return t('ui.trial.title', { subject: t(`mistakes.subjects.${subjectOf(testId)}`) })
  return title || testId
}
export const splitAttempts = attempts => {
  const exams = attempts.filter(item => String(item.testId || '').startsWith('mock-') || isLevelTest(item))
  return { topics: attempts.filter(item => !exams.includes(item)), exams }
}

export function answerText(detail) {
  if (detail.type === 'single') return `${LETTERS[detail.answer]}. ${detail.options[detail.answer]}`
  if (detail.type === 'matching') return detail.prompts.map((_, i) => `${i + 1}–${LETTERS[detail.answer[i]]}`).join(', ')
  const parts = detail.answerParts || [detail.answer]
  return parts.map(value => (Array.isArray(value) ? value[0] : value)).join('; ')
}

// O'quvchi javobi matn ko'rinishida; javob berilmagan bo'lsa null.
export function selectedText(detail) {
  if (detail.type === 'single') return detail.selected == null ? null : detail.options[detail.selected] ?? null
  if (!Array.isArray(detail.selected)) return null
  if (detail.type === 'matching') return detail.selected.every(value => value == null) ? null : detail.selected.map((value, i) => `${i + 1}–${value == null ? '?' : LETTERS[value]}`).join(', ')
  return detail.selected.some(value => String(value ?? '').trim()) ? detail.selected.map(value => String(value ?? '').trim() || '—').join('; ') : null
}

// Server natijasidan xatolar daftari va urinishlar tarixi uchun yozuv.
export function attemptFromResult(result, extra = {}) {
  const errors = result.details.filter(d => !d.correct).map((d, i) => ({
    id: `${result.sessionId}-${i}`, text: d.text, options: d.options || [], answer: d.answer, selectedOption: typeof d.selected === 'number' ? d.selected : null, selectedText: selectedText(d),
    skipped: selectedText(d) === null, explanation: d.explanation, topic: d.topic, topicId: d.topicId, front: d.text, back: answerText(d),
  }))
  return {
    id: result.sessionId, testId: result.testId, type: result.kind, topicId: result.topicId ?? undefined, title: result.title,
    score: result.earned, total: result.max, percent: result.percent, certificateLevel: estimateGrade(result.percent) || '—',
    questions: result.details.map(d => ({ text: d.text, options: d.options || [], answer: d.answer })), errors, server: result, ...extra,
  }
}
