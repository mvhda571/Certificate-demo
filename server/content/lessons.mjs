import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { buildCourse } from '../../src/data/konspekt/buildCourse.js';
import { notesRoot } from '../tutor/knowledge.mjs';

// Konspekt kurslarini .md va .json fayllardan yig'adi. Matn, karta va javoblar brauzer bundle'iga kirmaydi:
// sayt ularni /api/content/* orqali, obuna tekshirilgandan keyin oladi.

const NO_EXAMS = { midterm: [], final: [] };

export function readCourse(dir, midtermLastTopic, lang = 'uz') {
  const folder = lang === 'uz' ? path.join(notesRoot, dir) : path.join(notesRoot, dir, lang);
  const names = readdirSync(folder).sort();
  const text = (name) => readFileSync(path.join(folder, name), 'utf8');
  const json = (name, fallback) => (names.includes(name) ? JSON.parse(text(name)) : fallback);
  return buildCourse({
    files: Object.fromEntries(names.filter((name) => name.endsWith('.md')).map((name) => [name, text(name)])),
    quiz: json('quiz.json', { topics: {} }),
    exams: json('exams.json', NO_EXAMS),
    flashcards: Object.assign({}, ...names.filter((name) => /^flashcards.*\.json$/.test(name)).map((name) => json(name))),
    midtermLastTopic,
    lang,
  });
}

// Tarjimasi hali yo'q mavzu, karta yoki test o'zbekcha qoladi — kurs tuzilishi va progress kalitlari o'zgarmaydi.
function merge(base, translated) {
  const byId = new Map(translated.topics.map((topic) => [topic.id, topic]));
  const topics = base.topics.map((topic) => {
    const other = byId.get(topic.id);
    // Rasmiy qonun matni tarjima qilinmaydi: tarjima faylida faqat mavzu va bo'lim nomi bor.
    if (!other?.sections.length) return other?.title ? { ...topic, title: other.title, section: other.section || topic.section } : topic;
    return {
      ...topic, translated: true,
      title: other.title || topic.title, section: other.section || topic.section, sections: other.sections,
      flashcards: other.flashcards.length ? other.flashcards : topic.flashcards,
      quiz: other.quiz.length ? other.quiz : topic.quiz,
    };
  });
  const exam = (kind) => ({ ...translated[kind], questions: translated[kind].questions.length ? translated[kind].questions : base[kind].questions });
  return { topics, midterm: exam('midterm'), final: exam('final') };
}

const cache = new Map();

export function loadCourse(entry, lang = 'uz') {
  const key = `${entry.key}:${lang}`;
  if (!cache.has(key)) {
    const last = entry.course.midterm.lastTopic;
    cache.set(key, lang === 'uz' ? readCourse(entry.dir, last) : merge(loadCourse(entry), readCourse(entry.dir, last, lang)));
  }
  return cache.get(key);
}
