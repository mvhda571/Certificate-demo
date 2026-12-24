// src/data/konspekt/manifest.json: brauzerga kerak bo'lgan yagona konspekt ma'lumoti — mavzular ro'yxati va kartalar soni.
// Matn, karta va testlar /api/content/* da qoladi. `npm run build` dan oldin avtomatik ishlaydi.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readCourse } from '../server/content/lessons.mjs';

const data = fileURLToPath(new URL('../src/data/', import.meta.url));
const factsOf = (lesson) => lesson.facts || lesson.formulas || lesson.points || lesson.rules || [];

export function buildManifest() {
  const courses = {};
  for (const item of readdirSync(`${data}konspekt`, { withFileTypes: true })) {
    if (!item.isDirectory()) continue;
    const langs = ['ru', 'en'].filter((lang) => existsSync(`${data}konspekt/${item.name}/${lang}`));
    // Pro mashq sahifasi mavzu nomini kurs matnisiz ko'rsatadi, shuning uchun nomning tarjimasi ham shu yerda.
    const names = item.name.startsWith('pro-') ? langs.map((lang) => [lang, new Map(readCourse(item.name, 1, lang).topics.map(({ id, title }) => [id, { title }]))]) : [];
    courses[item.name] = {
      langs,
      topics: readCourse(item.name, 1).topics.map(({ id, title, section, flashcards }) => ({ id, title, section, cards: flashcards.length, ...Object.fromEntries(names.map(([lang, byId]) => [lang, byId.get(id)])) })),
    };
  }
  const curriculum = {};
  for (const [subject, file] of [['matematika', 'math'], ['ona-tili', 'uzbek'], ['adabiyot', 'literature']]) {
    const grades = JSON.parse(readFileSync(`${data}${file}Curriculum.json`, 'utf8'));
    curriculum[subject] = Object.fromEntries(Object.entries(grades).map(([grade, { available, note, lessons = [] }]) => [
      grade, { available, note, lessons: lessons.map((lesson) => ({ id: lesson.id, cards: Math.min(2, factsOf(lesson).length) })) },
    ]));
  }
  return { courses, curriculum };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(`${data}konspekt/manifest.json`, `${JSON.stringify(buildManifest(), null, 1)}\n`);
  console.log('[konspekt-manifest] src/data/konspekt/manifest.json yangilandi');
}
