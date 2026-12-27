import { readFileSync } from 'node:fs';
import path from 'node:path';
import manifest from '../../src/data/konspekt/manifest.json' with { type: 'json' };
import { konspektCourses } from '../../src/data/konspekt/index.js';
import { isVisible } from '../content/questionBank.mjs';
import { notesRoot } from '../tutor/knowledge.mjs';

// Bot testlari uchun savollar banki: sayt ma'lumotlaridan olinadi va bitta formatga keltiriladi.
// { id, subject, topic, question, options[], correct (0-based), explanation, image? }. Yangi savol yaratilmaydi.

export const SUBJECTS = ['math', 'ona-tili', 'adabiyot', 'tarix', 'fizika', 'biologiya'];

// Konspekt kurslari (faqat o'zbekcha asl fayllar) qaysi fanga tegishli.
const KONSPEKT = [
  'adabiyot-10', 'adabiyot-11', 'adabiyot-5', 'adabiyot-6', 'adabiyot-7', 'adabiyot-8', 'adabiyot-9', 'fizika-10',
  'fizika-11', 'fizika-6', 'fizika-7', 'fizika-8', 'fizika-9', 'jahon-10', 'jahon-11', 'jahon-7',
  'jahon-8', 'jahon-9', 'ona-tili-10', 'ona-tili-11', 'ona-tili-5', 'ona-tili-6', 'ona-tili-7', 'ona-tili-8',
  'ona-tili-9', 'ozbekiston-10', 'ozbekiston-11', 'ozbekiston-7', 'ozbekiston-8', 'ozbekiston-9', 'tarix-6', 'biologiya-6',
  'biologiya-7', 'biologiya-8', 'biologiya-9', 'biologiya-10', 'biologiya-11', 'matematika-6', 'algebra-7', 'algebra-8',
  'geometriya-7', 'algebra-9', 'geometriya-8', 'algebra-10', 'algebra-11', 'geometriya-9', 'geometriya-10', 'geometriya-11',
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
  for (const course of KONSPEKT) {
    const data = JSON.parse(readFileSync(path.join(notesRoot, course, 'quiz.json'), 'utf8'));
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

let cache = null;

// Bank birinchi savol kerak bo'lganda o'qiladi va xotirada qoladi: /start yoki menyu uni kutmaydi.
function indexes() {
  if (cache) return cache;
  const bank = buildBank();
  const byTopic = new Map();
  for (const q of bank) {
    if (byTopic.has(q.topic)) byTopic.get(q.topic).push(q);
    else byTopic.set(q.topic, [q]);
  }
  cache = {
    bank,
    byTopic,
    byId: new Map(bank.map((q) => [q.id, q])),
    bySubject: Object.fromEntries(SUBJECTS.map((subject) => [subject, bank.filter((q) => q.subject === subject)])),
  };
  return cache;
}

export const questionBank = () => indexes().bank;
export const questionById = (id) => indexes().byId.get(String(id)) || null;

// Mavzu nomi: manifest.json dagi sarlavha (sinf bilan).
export function topicTitle(topic) {
  const [course, ...rest] = String(topic || '').split(':');
  const id = rest.join(':');
  const found = manifest.courses[course]?.topics.find((item) => String(item.id) === id);
  const grade = course.match(/(\d+)$/)?.[1];
  return found ? `${found.title}${grade ? ` (${grade}-sinf)` : ''}` : topic;
}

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
  const picked = topics.flatMap((item) => shuffle(indexes().byTopic.get(item.topic) || [], random).slice(0, per));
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
  return shuffle(indexes().bySubject[subject] || [], random).slice(0, count);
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
  const textOnly = (subject) => (indexes().bySubject[subject] || []).filter((q) => !q.image);
  return SUBJECTS.map((subject) => shuffle(textOnly(subject), random)[0]).filter(Boolean);
}
