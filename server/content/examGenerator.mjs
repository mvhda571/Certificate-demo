import math from '../../src/data/mathCurriculum.json' with { type: 'json' };
import uzbek from '../../src/data/uzbekCurriculum.json' with { type: 'json' };
import literature from '../../src/data/literatureCurriculum.json' with { type: 'json' };
import { courseSubject, konspektCourses } from '../../src/data/konspekt/index.js';
import { loadCourse } from './lessons.mjs';

// Platforma mock testi: savollar serverda tuziladi, o'quv dasturi matni brauzerga to'liq yuborilmaydi.
export const curricula = { matematika: math, 'ona-tili': uzbek, adabiyot: literature };

const shuffle = values => {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

const jsonLessons = data => Object.entries(data).flatMap(([grade, value]) => (value.lessons || []).map(lesson => ({ ...lesson, grade })))

// Tarix va fizika testi 6–11-sinf konspekt kurslaridagi tayyor savollardan tuziladi.
const konspektQuestions = subject => Object.values(konspektCourses).filter(entry => courseSubject(entry) === subject).flatMap((entry) =>
  loadCourse(entry).topics.flatMap(topic => topic.quiz.map(question => ({ ...question, grade: entry.grade, topic: `${entry.title}: ${topic.title}` }))))

const pools = {
  matematika: jsonLessons(math),
  'ona-tili': jsonLessons(uzbek),
  adabiyot: jsonLessons(literature),
}

const lessonFact = lesson => lesson.facts?.[0] || lesson.formulas?.[0] || lesson.points?.[0] || lesson.rules?.[0] || lesson.summary
const distractorFacts = (lessons, lesson) => shuffle(lessons.filter(item => item !== lesson).map(lessonFact).filter(Boolean)).slice(0, 3)

function createQuestion(subject, lessons, lesson, difficulty, index) {
  const answerText = lessonFact(lesson)
  const variants = shuffle([answerText, ...distractorFacts(lessons, lesson)])
  const prompts = {
    easy: `${lesson.grade}-sinf, “${lesson.title}” mavzusiga tegishli asosiy qoida yoki faktni toping.`,
    medium: `“${lesson.title}” mavzusini amalda to‘g‘ri qo‘llaydigan xulosani belgilang.`,
    hard: `${lesson.grade}-sinfdagi “${lesson.title}” mavzusini boshqa o‘tilgan mavzular bilan bog‘lab, eng asosli javobni aniqlang.`,
  }
  return {
    id: `${subject}-${Date.now()}-${index}`,
    text: prompts[difficulty], options: variants, answer: variants.indexOf(answerText),
    difficulty, topic: lesson.title, grade: lesson.grade,
    explanation: `${answerText} Bu javob darsdagi asosiy qoida yoki faktga bevosita mos keladi.`,
  }
}

function authoredQuestion(subject, question, difficulty, index) {
  const options = shuffle(question.options)
  return {
    id: `${subject}-${Date.now()}-${index}`,
    text: question.text, options, answer: options.indexOf(question.options[question.answer]),
    difficulty, topic: question.topic, grade: question.grade, explanation: question.explanation,
  }
}

export function generateExam(subject, total = 20) {
  const counts = { easy: Math.round(total * .2), medium: Math.round(total * .5) }
  counts.hard = total - counts.easy - counts.medium
  const difficulties = shuffle([
    ...Array(counts.easy).fill('easy'),
    ...Array(counts.medium).fill('medium'),
    ...Array(counts.hard).fill('hard'),
  ])
  if (subject === 'tarix' || subject === 'fizika') return shuffle(konspektQuestions(subject)).slice(0, total).map((question, index) => authoredQuestion(subject, question, difficulties[index], index))
  const lessons = pools[subject] || []
  const selected = shuffle(lessons).slice(0, total)
  return selected.map((lesson, index) => createQuestion(subject, lessons, lesson, difficulties[index], index))
}
