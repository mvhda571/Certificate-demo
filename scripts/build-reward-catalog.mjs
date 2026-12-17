// Leaderboard XP uchun haqiqiy dars va test id'lari katalogini yaratadi:
// server/platform/rewardCatalog.json. Server brauzer yuborgan id'larni shu ro'yxat bilan tekshiradi.
// Shuningdek server/platform/examBank.json (test savollari + to'g'ri javoblar, FAQAT serverda ishlatiladi)
// va src/data/mathMockVariants.json (UZBMB variantlari ro'yxati, javobsiz — brauzer uchun) yaratiladi.
// Frontend ma'lumotlari (import.meta.glob, ?raw) Vite orqali yuklanadi. `npm run build` dan oldin avtomatik ishlaydi.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = fileURLToPath(new URL('../server/platform/rewardCatalog.json', import.meta.url));
const examBankOutput = fileURLToPath(new URL('../server/platform/examBank.json', import.meta.url));
const mockVariantsOutput = fileURLToPath(new URL('../src/data/mathMockVariants.json', import.meta.url));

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
  const [{ konspektCourses, courseSubject }, { curriculum }, { historyGrades }, { examSubjects }] = await Promise.all([
    load('/src/data/konspekt/index.js'),
    load('/src/data/curriculum.js'),
    load('/src/data/historyCurriculum.js'),
    load('/src/utils/examSubjects.js'),
  ]);
  const [math, uzbek, literature, mathMock] = await Promise.all([
    load('/src/data/mathCurriculum.json'),
    load('/src/data/uzbekCurriculum.json'),
    load('/src/data/literatureCurriculum.json'),
    load('/src/data/mathMockQuestions.json'),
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
  const catalog = { lessons: sorted, tests: [...tests].sort() };
  await writeFile(output, `${JSON.stringify(catalog, null, 1)}\n`);
  console.log(`[reward-catalog] ${Object.keys(sorted).length} ta kurs, ${catalog.tests.length} ta test → server/platform/rewardCatalog.json`);

  // --- Server tomonda tekshiriladigan testlar banki ---
  // Platforma testi (TestDetailPage) va UZBMB mock savollari endi serverda tuziladi va baholanadi.
  // To'g'ri javoblar faqat shu faylda: brauzer bundle'iga kirmaydi.
  const lessonFact = (lesson) => lesson.facts?.[0] || lesson.formulas?.[0] || lesson.points?.[0] || lesson.rules?.[0] || lesson.summary;
  const factPool = (data) => Object.entries(data).flatMap(([grade, value]) => (value.lessons || [])
    .map((lesson) => ({ title: String(lesson.title || ''), grade: String(grade), fact: lessonFact(lesson) }))
    .filter((lesson) => lesson.title && typeof lesson.fact === 'string' && lesson.fact.trim()));
  const historyQuestions = Object.values(konspektCourses)
    .filter((entry) => courseSubject(entry) === 'tarix')
    .flatMap(({ grade, title, course }) => course.topics.flatMap((topic) => (topic.quiz || []).map((question) => ({
      text: question.text,
      options: question.options,
      answer: question.answer,
      explanation: question.explanation || '',
      topic: `${title}: ${topic.title}`,
      grade: String(grade),
    }))))
    .filter((question) => question.text && Array.isArray(question.options) && Number.isInteger(question.answer) && question.options[question.answer] !== undefined);
  const verifiedMock = mathMock.filter((question) => !question.isSourceError && Number.isInteger(question.correctOption));
  const examBank = {
    subjects: examSubjects.map(({ id, title }) => ({ id, title })),
    history: historyQuestions,
    pools: { matematika: factPool(math), 'ona-tili': factPool(uzbek), adabiyot: factPool(literature) },
    uzbmb: verifiedMock.map((question) => ({
      id: String(question.id),
      variant: String(question.examId || question.variantId),
      examLabel: question.examLabel || '',
      question: question.question,
      options: question.options,
      correctOption: question.correctOption,
      explanation: question.explanation || '',
      topic: question.topic || '',
      questionImageUrl: question.questionImageUrl || '',
      questionImageAlt: question.questionImageAlt || '',
    })),
  };
  await writeFile(examBankOutput, `${JSON.stringify(examBank)}\n`);

  const variants = new Map();
  for (const question of verifiedMock) {
    const variant = String(question.examId || question.variantId);
    const entry = variants.get(variant) || { id: variant, label: question.examLabel || `Variant ${variant}`, count: 0 };
    entry.count += 1;
    variants.set(variant, entry);
  }
  await writeFile(mockVariantsOutput, `${JSON.stringify([...variants.values()], null, 1)}\n`);
  console.log(`[exam-bank] tarix ${historyQuestions.length} savol, UZBMB ${verifiedMock.length} savol (${variants.size} variant) → server/platform/examBank.json`);
} finally {
  await server.close();
}
