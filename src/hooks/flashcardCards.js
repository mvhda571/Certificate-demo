// Flesh-kartalar to'plami. Matnlar serverdan faqat yakunlangan kurslar uchun olinadi (cardSources);
// matn berilmasa, kartalar soni manifestdan olinadi — Sidebar belgisiga shuning o'zi yetarli.
import i18n from 'i18next'
import { curriculum } from '../data/curriculum'
import { historyGrades } from '../data/historyCurriculum'
import { curriculumInfo, hasTranslation, isPro, konspektCourses, localize } from '../data/konspekt'
import { curriculumUrl, konspektUrl } from './useContent'

const blank = count => Array.from({ length: count || 0 }, () => '')
const factsOf = lesson => lesson.facts || lesson.formulas || lesson.points || lesson.rules || blank(lesson.cards)
const cardsOf = topic => topic.flashcards || blank(topic.cards)
const konspektLabel = { uz: (title, grade, id) => `${title} ${grade} · ${id}-mavzu`, ru: (title, grade, id) => `${title}, ${grade} класс · тема ${id}`, en: (title, grade, id) => `${title}, grade ${grade} · topic ${id}` }

/** Yakunlangan mavzusi bor kurslar: `[{ key, url }]`. */
export function cardSources(completed, lang) {
  const keys = new Set(Object.keys(completed).filter(id => completed[id]).map(id => id.split(':')[0]))
  const konspekt = Object.values(konspektCourses).map(entry => ({ key: entry.key, url: konspektUrl(entry.key, hasTranslation(entry, lang) ? lang : 'uz') }))
  const lessons = Object.entries(curriculumInfo).flatMap(([subject, grades]) => Object.keys(grades).map(grade => ({ key: `${subject}-${grade}`, url: curriculumUrl(subject, grade) })))
  return [...konspekt, ...lessons].filter(source => keys.has(source.key))
}

function curriculumCards(completed, loaded, lang, history) {
  const cards = []
  const label = konspektLabel[lang] || konspektLabel.uz
  Object.entries(curriculum).forEach(([subject, lessons]) => lessons.forEach(lesson => { if (completed[`${subject}:${lesson.id}`]) factsOf(lesson).slice(0, 2).forEach((fact, index) => cards.push({ id: `${subject}-${lesson.id}-${index}`, subject, front: lesson.title, back: fact, source: i18n.t('ui.cards.lessonSource') })) }))
  // Mavzu kartalari faqat o'quvchi shu mavzuni yakunlagandan keyin qo'shiladi; matni — joriy tildagi kursdan.
  Object.values(konspektCourses).forEach(entry => { const { key, grade, title, course } = localize(entry, lang); (loaded[key] || course).topics.forEach(topic => { if (completed[`${key}:${topic.id}`]) cardsOf(topic).forEach((card, index) => cards.push({ id: `${key}-konspekt-${topic.id}-${index}`, subject: isPro(entry) ? `${title} · ${topic.id}` : label(title, grade, topic.id), front: card.front, back: card.back, source: topic.title })) }) })
  Object.entries(history).forEach(([grade, data]) => data.lessons.forEach(lesson => { if (completed[`tarix-${grade}:${lesson.id}`]) factsOf(lesson).slice(0, 2).forEach((fact, index) => cards.push({ id: `tarix-${grade}-${lesson.id}-${index}`, subject: label(i18n.t('mock.subjects.tarix'), grade, lesson.id), front: lesson.title, back: fact, source: i18n.t('ui.cards.pdfSource') })) }))
  ;Object.entries(curriculumInfo).forEach(([subject, grades]) => Object.entries(grades).forEach(([grade, info]) => (loaded[`${subject}-${grade}`] || info).lessons.forEach(lesson => { if (completed[`${subject}-${grade}:${lesson.id}`]) factsOf(lesson).slice(0, 2).forEach((fact, index) => cards.push({ id: `${subject}-${grade}-${lesson.id}-${index}`, subject: `${subject} ${grade}`, front: lesson.title, back: fact, source: i18n.t('ui.cards.pdfSource') })) })))
  return cards
}

export function buildAllCards({ completed, errorLog, loaded = {}, lang = 'uz', history = historyGrades }) {
  const mistakes = errorLog.map((item, i) => ({ id: `mistake-${item.id || i}`, subject: item.topic || i18n.t('ui.cards.mistakeSubject'), front: item.front || item.text, back: item.back || item.explanation || item.options?.[item.answer] || i18n.t('ui.cards.mistakeBack'), source: i18n.t('ui.cards.reviewSource') }))
  const unique = new Map([...mistakes, ...curriculumCards(completed, loaded, lang, history)].map(card => [card.id, card]))
  return [...unique.values()]
}
