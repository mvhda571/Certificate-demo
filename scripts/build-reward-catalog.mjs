// Leaderboard XP uchun haqiqiy dars va test id'lari katalogini yaratadi:
// server/platform/rewardCatalog.json. Server brauzer yuborgan id'larni shu ro'yxat bilan tekshiradi.
// Frontend ma'lumotlari (import.meta.glob, ?raw) Vite orqali yuklanadi. `npm run build` dan oldin avtomatik ishlaydi.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = fileURLToPath(new URL('../server/platform/rewardCatalog.json', import.meta.url));

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
});

try {
  const load = (path) => server.ssrLoadModule(path);
  const [{ konspektCourses }, { curriculum }, { historyGrades }, { examSubjects }] = await Promise.all([
    load('/src/data/konspekt/index.js'),
    load('/src/data/curriculum.js'),
    load('/src/data/historyCurriculum.js'),
    load('/src/data/examSubjects.js'),
  ]);
  const [math, uzbek, literature, mathMock] = await Promise.all([
    load('/src/data/mathCurriculum.json'),
    load('/src/data/uzbekCurriculum.json'),
    load('/src/data/literatureCurriculum.json'),
    load('/server/content/mathMockQuestions.json'),
  ]).then((modules) => modules.map((module) => module.default));

  const lessons = {};
  const addCourse = (key, items) => {
    const ids = (items || []).map((item) => String(item.id)).filter(Boolean);
    if (ids.length) lessons[key] = [...new Set([...(lessons[key] || []), ...ids])];
  };

  for (const [subject, items] of Object.entries(curriculum)) addCourse(subject, items);
  for (const [grade, data] of Object.entries(math)) addCourse(`matematika-${grade}`, data.lessons);
  for (const [grade, data] of Object.entries(uzbek)) addCourse(`ona-tili-${grade}`, data.lessons);
  for (const [grade, data] of Object.entries(literature)) addCourse(`adabiyot-${grade}`, data.lessons);
  for (const [grade, data] of Object.entries(historyGrades)) addCourse(`tarix-${grade}`, data.lessons);
  for (const entry of Object.values(konspektCourses)) addCourse(entry.key, entry.course.topics);

  const tests = new Set(Object.keys(lessons));
  for (const entry of Object.values(konspektCourses)) {
    tests.add(`${entry.key}-midterm`);
    tests.add(`${entry.key}-final`);
  }
  for (const subject of examSubjects) tests.add(subject.id);
  for (const question of mathMock) {
    const variant = question.examId || question.variantId;
    if (variant) tests.add(`math-uzbmb-${variant}`);
  }

  const sorted = Object.fromEntries(Object.entries(lessons).sort(([a], [b]) => a.localeCompare(b)));
  const gated = Object.values(konspektCourses).map((entry) => entry.key).sort();
  const catalog = { lessons: sorted, tests: [...tests].sort(), gated };
  await writeFile(output, `${JSON.stringify(catalog, null, 1)}\n`);
  console.log(`[reward-catalog] ${Object.keys(sorted).length} ta kurs, ${catalog.tests.length} ta test → server/platform/rewardCatalog.json`);
} finally {
  await server.close();
}
