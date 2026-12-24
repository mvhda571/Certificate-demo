export const LETTERS = 'ABCDEFGHIJ'

// Taxminiy daraja: haqiqiy imtihonda ball Rasch modeli bilan hisoblanadi, bu foiz bo'yicha taxmin xolos.
export function estimateGrade(percent) {
  if (percent >= 93) return 'A+'
  if (percent >= 86) return 'A'
  if (percent >= 78) return 'B+'
  if (percent >= 70) return 'B'
  if (percent >= 62) return 'C+'
  if (percent >= 55) return 'C'
  return null
}

export function answerText(detail) {
  if (detail.type === 'single') return `${LETTERS[detail.answer]}. ${detail.options[detail.answer]}`
  if (detail.type === 'matching') return detail.prompts.map((_, i) => `${i + 1}–${LETTERS[detail.answer[i]]}`).join(', ')
  const parts = detail.answerParts || [detail.answer]
  return parts.map(value => (Array.isArray(value) ? value[0] : value)).join('; ')
}

// Server natijasidan xatolar daftari va urinishlar tarixi uchun yozuv.
export function attemptFromResult(result, extra = {}) {
  const errors = result.details.filter(d => !d.correct).map((d, i) => ({
    id: `${result.sessionId}-${i}`, text: d.text, options: d.options || [], answer: d.answer, selectedOption: typeof d.selected === 'number' ? d.selected : null,
    explanation: d.explanation, topic: d.topic, topicId: d.topicId, front: d.text, back: answerText(d),
  }))
  return {
    id: result.sessionId, testId: result.testId, type: result.kind, topicId: result.topicId ?? undefined, title: result.title,
    score: result.earned, total: result.max, percent: result.percent, certificateLevel: estimateGrade(result.percent) || '—',
    questions: result.details.map(d => ({ text: d.text, options: d.options || [], answer: d.answer })), errors, server: result, ...extra,
  }
}
