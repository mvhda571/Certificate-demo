import mathQuestions from '../content/mathMockQuestions.json' with { type: 'json' };
import adabiyot_10 from '../../src/data/konspekt/adabiyot-10/quiz.json' with { type: 'json' };
import adabiyot_11 from '../../src/data/konspekt/adabiyot-11/quiz.json' with { type: 'json' };
import adabiyot_5 from '../../src/data/konspekt/adabiyot-5/quiz.json' with { type: 'json' };
import adabiyot_6 from '../../src/data/konspekt/adabiyot-6/quiz.json' with { type: 'json' };
import adabiyot_7 from '../../src/data/konspekt/adabiyot-7/quiz.json' with { type: 'json' };
import adabiyot_8 from '../../src/data/konspekt/adabiyot-8/quiz.json' with { type: 'json' };
import adabiyot_9 from '../../src/data/konspekt/adabiyot-9/quiz.json' with { type: 'json' };
import biologiya_6 from '../../src/data/konspekt/biologiya-6/quiz.json' with { type: 'json' };
import biologiya_7 from '../../src/data/konspekt/biologiya-7/quiz.json' with { type: 'json' };
import biologiya_8 from '../../src/data/konspekt/biologiya-8/quiz.json' with { type: 'json' };
import biologiya_9 from '../../src/data/konspekt/biologiya-9/quiz.json' with { type: 'json' };
import biologiya_10 from '../../src/data/konspekt/biologiya-10/quiz.json' with { type: 'json' };
import biologiya_11 from '../../src/data/konspekt/biologiya-11/quiz.json' with { type: 'json' };
import fizika_10 from '../../src/data/konspekt/fizika-10/quiz.json' with { type: 'json' };
import fizika_11 from '../../src/data/konspekt/fizika-11/quiz.json' with { type: 'json' };
import fizika_6 from '../../src/data/konspekt/fizika-6/quiz.json' with { type: 'json' };
import fizika_7 from '../../src/data/konspekt/fizika-7/quiz.json' with { type: 'json' };
import fizika_8 from '../../src/data/konspekt/fizika-8/quiz.json' with { type: 'json' };
import fizika_9 from '../../src/data/konspekt/fizika-9/quiz.json' with { type: 'json' };
import matematika_6 from '../../src/data/konspekt/matematika-6/quiz.json' with { type: 'json' };
import algebra_7 from '../../src/data/konspekt/algebra-7/quiz.json' with { type: 'json' };
import algebra_8 from '../../src/data/konspekt/algebra-8/quiz.json' with { type: 'json' };
import geometriya_7 from '../../src/data/konspekt/geometriya-7/quiz.json' with { type: 'json' };
import algebra_9 from '../../src/data/konspekt/algebra-9/quiz.json' with { type: 'json' };
import geometriya_8 from '../../src/data/konspekt/geometriya-8/quiz.json' with { type: 'json' };
import algebra_10 from '../../src/data/konspekt/algebra-10/quiz.json' with { type: 'json' };
import algebra_11 from '../../src/data/konspekt/algebra-11/quiz.json' with { type: 'json' };
import geometriya_9 from '../../src/data/konspekt/geometriya-9/quiz.json' with { type: 'json' };
import geometriya_10 from '../../src/data/konspekt/geometriya-10/quiz.json' with { type: 'json' };
import geometriya_11 from '../../src/data/konspekt/geometriya-11/quiz.json' with { type: 'json' };
import jahon_10 from '../../src/data/konspekt/jahon-10/quiz.json' with { type: 'json' };
import jahon_11 from '../../src/data/konspekt/jahon-11/quiz.json' with { type: 'json' };
import jahon_7 from '../../src/data/konspekt/jahon-7/quiz.json' with { type: 'json' };
import jahon_8 from '../../src/data/konspekt/jahon-8/quiz.json' with { type: 'json' };
import jahon_9 from '../../src/data/konspekt/jahon-9/quiz.json' with { type: 'json' };
import ona_tili_10 from '../../src/data/konspekt/ona-tili-10/quiz.json' with { type: 'json' };
import ona_tili_11 from '../../src/data/konspekt/ona-tili-11/quiz.json' with { type: 'json' };
import ona_tili_5 from '../../src/data/konspekt/ona-tili-5/quiz.json' with { type: 'json' };
import ona_tili_6 from '../../src/data/konspekt/ona-tili-6/quiz.json' with { type: 'json' };
import ona_tili_7 from '../../src/data/konspekt/ona-tili-7/quiz.json' with { type: 'json' };
import ona_tili_8 from '../../src/data/konspekt/ona-tili-8/quiz.json' with { type: 'json' };
import ona_tili_9 from '../../src/data/konspekt/ona-tili-9/quiz.json' with { type: 'json' };
import ozbekiston_10 from '../../src/data/konspekt/ozbekiston-10/quiz.json' with { type: 'json' };
import ozbekiston_11 from '../../src/data/konspekt/ozbekiston-11/quiz.json' with { type: 'json' };
import ozbekiston_7 from '../../src/data/konspekt/ozbekiston-7/quiz.json' with { type: 'json' };
import ozbekiston_8 from '../../src/data/konspekt/ozbekiston-8/quiz.json' with { type: 'json' };
import ozbekiston_9 from '../../src/data/konspekt/ozbekiston-9/quiz.json' with { type: 'json' };
import tarix_6 from '../../src/data/konspekt/tarix-6/quiz.json' with { type: 'json' };
import manifest from '../../src/data/konspekt/manifest.json' with { type: 'json' };
import { konspektCourses } from '../../src/data/konspekt/index.js';
import { isVisible } from '../content/questionBank.mjs';

// Bot testlari uchun savollar banki: sayt ma'lumotlaridan olinadi va bitta formatga keltiriladi.
// { id, subject, topic, question, options[], correct (0-based), explanation, image? }. Yangi savol yaratilmaydi.

export const SUBJECTS = ['math', 'ona-tili', 'adabiyot', 'tarix', 'fizika', 'biologiya'];

// Konspekt kurslari (faqat o'zbekcha asl fayllar) qaysi fanga tegishli.
const KONSPEKT = [
  ['adabiyot-10', adabiyot_10], ['adabiyot-11', adabiyot_11], ['adabiyot-5', adabiyot_5], ['adabiyot-6', adabiyot_6],
  ['adabiyot-7', adabiyot_7], ['adabiyot-8', adabiyot_8], ['adabiyot-9', adabiyot_9],
  ['fizika-10', fizika_10], ['fizika-11', fizika_11], ['fizika-6', fizika_6], ['fizika-7', fizika_7], ['fizika-8', fizika_8], ['fizika-9', fizika_9],
  ['jahon-10', jahon_10], ['jahon-11', jahon_11], ['jahon-7', jahon_7], ['jahon-8', jahon_8], ['jahon-9', jahon_9],
  ['ona-tili-10', ona_tili_10], ['ona-tili-11', ona_tili_11], ['ona-tili-5', ona_tili_5], ['ona-tili-6', ona_tili_6],
  ['ona-tili-7', ona_tili_7], ['ona-tili-8', ona_tili_8], ['ona-tili-9', ona_tili_9],
  ['ozbekiston-10', ozbekiston_10], ['ozbekiston-11', ozbekiston_11], ['ozbekiston-7', ozbekiston_7],
  ['ozbekiston-8', ozbekiston_8], ['ozbekiston-9', ozbekiston_9], ['tarix-6', tarix_6],
  ['biologiya-6', biologiya_6],
  ['biologiya-7', biologiya_7],
  ['biologiya-8', biologiya_8],
  ['biologiya-9', biologiya_9],
  ['biologiya-10', biologiya_10],
  ['biologiya-11', biologiya_11],
  ['matematika-6', matematika_6],
  ['algebra-7', algebra_7],
  ['algebra-8', algebra_8],
  ['geometriya-7', geometriya_7],
  ['algebra-9', algebra_9],
  ['geometriya-8', geometriya_8],
  ['algebra-10', algebra_10],
  ['algebra-11', algebra_11],
  ['geometriya-9', geometriya_9],
  ['geometriya-10', geometriya_10],
  ['geometriya-11', geometriya_11],
];

const MATH_COURSE = /^(matematika|algebra|geometriya)-/;
export const courseSubject = (course) => (MATH_COURSE.test(course) ? 'math' : course.startsWith('ona-tili') ? 'ona-tili' : course.startsWith('adabiyot') ? 'adabiyot' : course.startsWith('fizika') ? 'fizika' : course.startsWith('biologiya') ? 'biologiya' : course.startsWith('kimyo') ? 'kimyo' : 'tarix');

const valid = (q) => q.question.trim() && q.options.length >= 2 && q.options.length <= 6
  && q.options.every((option) => String(option).trim()) && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length;

// Bot ID'si (papka:mavzu:indeks) -> saytdagi audit ID'si (kurs:q<mavzu>:indeks): needs_review savollar botda ham chiqmaydi.
const DIR_TO_KEY = Object.fromEntries(Object.values(konspektCourses).filter((entry) => entry.dir).map((entry) => [entry.dir, entry.key]));
const siteId = (id) => {
  const [dir, topic, index] = id.split(':');
  return index === undefined ? id : `${DIR_TO_KEY[dir] || dir}:q${topic}:${index}`;
};

function buildBank() {
  const bank = [];
  for (const q of mathQuestions) {
    if (q.isSourceError) continue;
    bank.push({
      id: String(q.id),
      subject: 'math',
      topic: q.topic ? `math:${q.topic}` : null,
      question: String(q.question || ''),
      options: (q.options || []).map(String),
      correct: q.correctOption,
      explanation: String(q.explanation || ''),
      image: q.questionImageUrl || null,
    });
  }
  for (const [course, data] of KONSPEKT) {
    for (const [topic, list] of Object.entries(data.topics || {})) {
      list.forEach((q, index) => bank.push({
        id: `${course}:${topic}:${index}`,
        subject: courseSubject(course),
        topic: `${course}:${topic}`,
        question: String(q.q || ''),
        options: (q.o || []).map(String),
        correct: q.a,
        explanation: String(q.e || ''),
        image: null,
      }));
    }
  }
  return bank.filter((q) => valid(q) && isVisible(siteId(q.id)));
}

export const BANK = buildBank();
const BY_ID = new Map(BANK.map((q) => [q.id, q]));
const BY_SUBJECT = Object.fromEntries(SUBJECTS.map((subject) => [subject, BANK.filter((q) => q.subject === subject)]));

export const questionById = (id) => BY_ID.get(String(id)) || null;

// Mavzu nomi: matematikada savolning o'zidagi mavzu, konspektda manifest.json dagi sarlavha (sinf bilan).
export function topicTitle(topic) {
  const [course, ...rest] = String(topic || '').split(':');
  const id = rest.join(':');
  if (course === 'math') return id;
  const found = manifest.courses[course]?.topics.find((item) => String(item.id) === id);
  const grade = course.match(/(\d+)$/)?.[1];
  return found ? `${found.title}${grade ? ` (${grade}-sinf)` : ''}` : topic;
}

const BY_TOPIC = new Map();
for (const q of BANK) if (q.topic) BY_TOPIC.set(q.topic, [...(BY_TOPIC.get(q.topic) || []), q]);

// Javoblar ({ question_id, is_correct }) bo'yicha mavzular aniqligi; kamida `min` ta javob bo'lgan, eng past foizlilar oldin.
export function topicAccuracy(answers, min = 2) {
  const stats = new Map();
  for (const row of answers) {
    const topic = questionById(row.question_id)?.topic;
    if (!topic) continue;
    const item = stats.get(topic) || { topic, total: 0, correct: 0 };
    item.total += 1;
    if (row.is_correct) item.correct += 1;
    stats.set(topic, item);
  }
  return [...stats.values()].filter((item) => item.total >= min)
    .map((item) => ({ ...item, percent: Math.round((item.correct / item.total) * 100) }))
    .sort((a, b) => a.percent - b.percent || b.total - a.total);
}

// Zaif mavzular mashqi: 70% dan past mavzulardan (ko'pi bilan 3 ta) jami `count` ta savol, aralashtirilgan.
export function weakTopics(answers) {
  return topicAccuracy(answers).filter((item) => item.percent < 70).slice(0, 3);
}

export function drillQuestions(topics, count = 10, random = Math.random) {
  const per = Math.ceil(count / Math.max(1, topics.length));
  const picked = topics.flatMap((item) => shuffle(BY_TOPIC.get(item.topic) || [], random).slice(0, per));
  return shuffle(picked, random).slice(0, count);
}

function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickQuestions(subject, count, random = Math.random) {
  return shuffle(BY_SUBJECT[subject] || [], random).slice(0, count);
}

// Sanadan hosil bo'ladigan tasodifiy sonlar: bir kunda hamma uchun bir xil to'plam.
function seeded(text) {
  let seed = 2166136261;
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Kunlik test: har fandan bittadan (rasmsiz savollar), jami 5 ta.
export function dailyQuestions(day) {
  const random = seeded(`daily:${day}`);
  const textOnly = (subject) => (BY_SUBJECT[subject] || []).filter((q) => !q.image);
  return SUBJECTS.map((subject) => shuffle(textOnly(subject), random)[0]).filter(Boolean);
}
