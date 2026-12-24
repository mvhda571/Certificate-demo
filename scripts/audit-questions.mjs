// Barcha savollarni tekshiradi va shubhalilarini server/content/questionReview.json ga `needs_review` qilib yozadi.
// Savollar o'chirilmaydi: needs_review savol o'quvchiga ko'rsatilmaydi, admin "Savollar tekshiruvi"da ko'rib chiqadi.
// Ishga tushirish: npm run audit:questions   (natija: hisobot konsolda + JSON fayl)
import { readFileSync, writeFileSync } from 'node:fs';
import { konspektCourses } from '../src/data/konspekt/index.js';
import { loadCourse } from '../server/content/lessons.mjs';

const mock = JSON.parse(readFileSync(new URL('../server/content/mathMockQuestions.json', import.meta.url), 'utf8'));
const mockChecks = JSON.parse(readFileSync(new URL('../test/fixtures/mock-checks.json', import.meta.url), 'utf8'));
const OUT = new URL('../server/content/questionReview.json', import.meta.url);

const norm = (text) => String(text ?? '').toLowerCase().replace(/[«»"“”'‘’`ʻʼ.,;:!?()\-–—\s]+/g, ' ').trim();

// Buzuq matn belgilari: kodlash xatosi, shablon qoldiqlari, juftlanmagan formula belgilari.
export function brokenReasons(text) {
  const value = String(text ?? '');
  const reasons = [];
  if (!value.trim()) reasons.push('bo‘sh matn');
  if (/\uFFFD|Ã.|Ð.|â€/.test(value)) reasons.push('kodlash xatosi (mojibake)');
  if (/\bundefined\b|\bNaN\b|\[object |\{\{|\}\}|\bTODO\b|\blorem ipsum\b/.test(value)) reasons.push('shablon qoldig‘i');
  if ((value.match(/(?<!\\)\$/g) || []).length % 2 === 1) reasons.push('juftlanmagan $ (formula)');
  if (/(\b\S+\b)( \1\b){2,}/i.test(value)) reasons.push('so‘z takrori');
  return reasons;
}

function checkQuestion({ text, options, answer, explanation }) {
  const reasons = brokenReasons(text).map((r) => `savol: ${r}`);
  if (!Array.isArray(options) || options.length < 2) reasons.push('variantlar yetarli emas');
  else {
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) reasons.push('to‘g‘ri javob indeksi noto‘g‘ri');
    const seen = new Set();
    options.forEach((option, i) => {
      for (const r of brokenReasons(option)) reasons.push(`variant ${i + 1}: ${r}`);
      // Imlo savollarida tirnoq, defis va bosh harf farqi — savolning o'zi, shuning uchun faqat aynan bir xil variant takror.
      const key = String(option ?? '').trim();
      if (seen.has(key)) reasons.push('takror variantlar');
      seen.add(key);
    });
  }
  const why = String(explanation ?? '').trim();
  if (why.length < 3) reasons.push('izoh yo‘q');
  // «Q-M-M» kabi faqat bosh harflardan iborat eslatma "nega"ni tushuntirmaydi.
  else if (/^[«"“]?[\p{L}\d]{1,3}([-–][\p{L}\d]{1,3})+[»"”]?\.?$/u.test(why)) reasons.push('izoh faqat eslatma (nega tushuntirilmagan)');
  return reasons;
}

const results = {};
const stats = { total: 0, flagged: 0, byReason: {}, bySource: {} };
const dupIndex = new Map();
function record(id, source, question, extra = []) {
  stats.total += 1;
  stats.bySource[source] ??= { total: 0, flagged: 0 };
  stats.bySource[source].total += 1;
  // Takror: bitta ro'yxat (mavzu testi yoki oraliq/yakuniy) ichida aynan bir xil savol. Kurslar orasidagi
  // va imtihonning mavzu testidan olingan savollari ataylab takrorlanadi.
  const key = `${question.list}|${norm(question.text)}|${norm(question.options?.[question.answer])}`;
  const reasons = [...checkQuestion(question), ...extra];
  if (dupIndex.has(key)) reasons.push(`takror savol (${dupIndex.get(key)} bilan bir xil)`);
  else dupIndex.set(key, id);
  if (!reasons.length) return;
  stats.flagged += 1;
  stats.bySource[source].flagged += 1;
  for (const r of reasons) {
    const k = r.replace(/\s*\(.*$/, '').replace(/variant \d+/, 'variant').replace(/: .*$/, (m) => (m.length > 40 ? '' : m)).trim();
    stats.byReason[k] = (stats.byReason[k] || 0) + 1;
  }
  results[id] = { status: 'needs_review', source, reasons, text: question.text, options: question.options, answer: question.answer, explanation: question.explanation || '' };
}

for (const entry of Object.values(konspektCourses)) {
  const course = loadCourse(entry);
  for (const topic of course.topics) topic.quiz.forEach((q, i) => record(`${entry.key}:q${topic.id}:${i}`, entry.key, { ...q, list: `${entry.key}:q${topic.id}` }));
  for (const part of ['midterm', 'final']) course[part].questions.forEach((q, i) => record(`${entry.key}:${part}:${i}`, entry.key, { ...q, list: `${entry.key}:${part}` }));
}

// Matematika mock: har savol mustaqil qayta yechilgan (test/fixtures/mock-checks.json); natija mos kelmasa,
// shubha bo'lsa yoki yechim yozilmagan bo'lsa — needs_review.
for (const q of mock) {
  const extra = [];
  if (q.isSourceError) extra.push('manbada xato deb belgilangan');
  const check = mockChecks[q.id];
  if (!check) extra.push('mustaqil yechim hali yozilmagan');
  else if (check.answer == null) extra.push(`mustaqil tekshirib bo'lmadi: ${check.doubt || ''}`.trim());
  else if (check.answer !== q.correctOption) extra.push(`mustaqil yechim boshqa javob berdi (${'ABCD'[check.answer] ?? '?'}): ${check.note || ''}`.trim());
  else if (check.doubt) extra.push(`shubha: ${check.doubt}`);
  record(q.id, 'math-mock', { text: q.question, options: q.options, answer: q.correctOption, explanation: q.explanation, list: `math-mock:${q.examId || q.variantId}` }, extra);
}

writeFileSync(OUT, `${JSON.stringify({ generatedAt: new Date().toISOString(), stats, questions: results }, null, 1)}\n`);
console.log(JSON.stringify(stats, null, 1));
