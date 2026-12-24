import math from '../../src/data/mathCurriculum.json' with { type: 'json' };
import uzbek from '../../src/data/uzbekCurriculum.json' with { type: 'json' };
import literature from '../../src/data/literatureCurriculum.json' with { type: 'json' };
import { courseSubject, isPro, konspektCourses } from '../../src/data/konspekt/index.js';
import { loadCourse } from './lessons.mjs';
import { isVisible } from './questionBank.mjs';

// Eski darslik dasturi (faqat /api/content/curriculum uchun).
export const curricula = { matematika: math, 'ona-tili': uzbek, adabiyot: literature };

const shuffle = values => {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

// 20 talik sinov testi: hamma fanda konspekt kurslaridagi qo'lda yozilgan savollar (darslik matnidan avtomatik savol yasalmaydi).
// Matematikada 8–11-sinf: milliy sertifikat darajasidan ancha oson 6–7-sinf savollari kirmaydi.
const MIN_GRADE = { matematika: 8 }
const pool = subject => Object.values(konspektCourses)
  .filter(entry => !isPro(entry) && courseSubject(entry) === subject && Number(entry.grade) >= (MIN_GRADE[subject] || 0))
  .flatMap(entry => loadCourse(entry).topics.flatMap(topic => topic.quiz.map((question, index) => ({
    id: `${entry.key}:q${topic.id}:${index}`, text: question.text, options: question.options, answer: question.answer, explanation: question.explanation,
    grade: entry.grade, topic: `${entry.title}: ${topic.title}`,
  })))).filter(question => isVisible(question.id))

export function generateExam(subject, total = 20) {
  return shuffle(pool(subject)).slice(0, total).map(question => {
    const options = shuffle(question.options)
    return { ...question, options, answer: options.indexOf(question.options[question.answer]) }
  })
}
