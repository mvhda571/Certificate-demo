// Flesh-kartalar uchun og'ir ma'lumotlar (barcha kurslar) shu faylda.
// Sidebar va BottomNav uni import() orqali fon rejimida yuklaydi, shunda sayt ochilishi kutib qolmaydi.
import { curriculum } from '../data/curriculum'
import { historyGrades } from '../data/historyCurriculum'
import math from '../data/mathCurriculum.json'
import uzbek from '../data/uzbekCurriculum.json'
import literature from '../data/literatureCurriculum.json'
import { konspektCourses, localize } from '../data/konspekt'

const factsOf = lesson => lesson.facts || lesson.formulas || lesson.points || lesson.rules || []
const konspektLabel = { uz: (title, grade, id) => `${title} ${grade} · ${id}-mavzu`, ru: (title, grade, id) => `${title}, ${grade} класс · тема ${id}` }

export function curriculumCards(completed, courses, lang) {
  const cards = []
  const label = konspektLabel[lang] || konspektLabel.uz
  Object.entries(curriculum).forEach(([subject, lessons]) => lessons.forEach(lesson => { if (completed[`${subject}:${lesson.id}`]) factsOf(lesson).slice(0, 2).forEach((fact, index) => cards.push({ id: `${subject}-${lesson.id}-${index}`, subject, front: lesson.title, back: fact, source: 'Dars mavzusi' })) }))
  // Mavzu kartalari faqat o'quvchi shu mavzuni yakunlagandan keyin qo'shiladi; matni — joriy tildagi kursdan.
  Object.values(konspektCourses).forEach(entry => { const { key, grade, title } = localize(entry, lang); courses[key].topics.forEach(topic => { if (completed[`${key}:${topic.id}`]) topic.flashcards.forEach((card, index) => cards.push({ id: `${key}-konspekt-${topic.id}-${index}`, subject: label(title, grade, topic.id), front: card.front, back: card.back, source: topic.title })) }) })
  Object.entries(historyGrades).forEach(([grade, data]) => data.lessons.forEach(lesson => { if (completed[`tarix-${grade}:${lesson.id}`]) factsOf(lesson).slice(0, 2).forEach((fact, index) => cards.push({ id: `tarix-${grade}-${lesson.id}-${index}`, subject: `Tarix ${grade}`, front: lesson.title, back: fact, source: 'PDF mavzusi' })) }))
  ;[[math, 'matematika'], [uzbek, 'ona-tili'], [literature, 'adabiyot']].forEach(([grades, subject]) => Object.entries(grades).forEach(([grade, data]) => (data.lessons || []).forEach(lesson => { if (completed[`${subject}-${grade}:${lesson.id}`]) factsOf(lesson).slice(0, 2).forEach((fact, index) => cards.push({ id: `${subject}-${grade}-${lesson.id}-${index}`, subject: `${subject} ${grade}`, front: lesson.title, back: fact, source: 'PDF mavzusi' })) })))
  return cards
}


/** Uzbekcha (asl) kurslar: `{ [key]: course }`. Karta id'lari tilga bog'liq emas, shuning uchun sanash uchun shu yetarli. */
export const baseCourses = () => Object.fromEntries(Object.values(konspektCourses).map(entry => [entry.key, entry.course]))

export function buildAllCards({ completed, errorLog, courses = baseCourses(), lang = 'uz' }) {
  const mistakes = errorLog.map((item, i) => ({ id: `mistake-${item.id || i}`, subject: item.topic || 'Test xatosi', front: item.front || item.text, back: item.back || item.explanation || item.options?.[item.answer] || 'To‘g‘ri javobni qayta tekshiring.', source: 'Takrorlash uchun' }))
  const unique = new Map([...mistakes, ...curriculumCards(completed, courses, lang)].map(card => [card.id, card]))
  return [...unique.values()]
}
