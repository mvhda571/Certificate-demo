// Savollar banki: mock variantlari, tekshiruv holati (needs_review) va mock formatlari.
// Holat manbasi: questionReview.json (audit skripti yozadi) + bazadagi admin qarorlari (question_reviews).
import mockQuestions from './mathMockQuestions.json' with { type: 'json' };
import review from './questionReview.json' with { type: 'json' };
import authored from './authoredQuestions.json' with { type: 'json' };
import { konspektCourses, courseSubject } from '../../src/data/konspekt/index.js';
import { loadCourse } from './lessons.mjs';
import certMath from './certMathVariants.json' with { type: 'json' };
import { DTM_FORMAT, MOCK_FORMATS } from './examFormats.mjs';

// Admin qarorlari bazadan yuklanadi va audit holatidan ustun turadi (approved / needs_review / rejected).
const adminDecisions = new Map();
export function setAdminDecisions(rows) {
  adminDecisions.clear();
  for (const row of rows) adminDecisions.set(row.question_id, row.status);
}

const authoredById = new Map(authored.questions.map((question) => [question.id, question]));

export function questionStatus(id) {
  return adminDecisions.get(id) || review.questions[id]?.status || authoredById.get(id)?.status || 'approved';
}
// O'quvchiga faqat tasdiqlangan (yoki auditdan muammosiz o'tgan) savollar ko'rinadi.
export const isVisible = (id) => questionStatus(id) === 'approved';

export { MOCK_FORMATS };

const mockToQuestion = (q) => ({
  id: q.id, type: 'single', text: q.question, options: q.options, answer: q.correctOption,
  explanation: q.explanation || '', topic: q.topic || null, image: q.questionImageUrl || null, imageAlt: q.questionImageAlt || null,
});

const mockPool = mockQuestions.filter((q) => !q.isSourceError && Number.isInteger(q.correctOption));
const baseVariant = (q) => String(q.examId || q.variantId).replace(/-MAJ$/, '');

const shuffle = (values) => {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const authoredVisible = (subject, type) => authored.questions.filter((q) => q.subject === subject && q.type === type && isVisible(q.id));

function tarixPool() {
  return Object.values(konspektCourses).filter((entry) => courseSubject(entry) === 'tarix').flatMap((entry) => {
    const course = loadCourse(entry);
    return course.topics.flatMap((topic) => topic.quiz.map((question, index) => ({
      id: `${entry.key}:q${topic.id}:${index}`, type: 'single', text: question.text, options: question.options,
      answer: question.answer, explanation: question.explanation, topic: `${entry.title}: ${topic.title}`,
    })));
  }).filter((question) => isVisible(question.id));
}

// Variantlar: matematika — rasmiy spetsifikatsiya bo'yicha tuzilgan original variantlar (scripts/build-cert-math.mjs),
// matematika-dtm — eski DTM variantlari (asosiy + majburiy qism birga), tarix — tasodifiy variant.
export function listMockVariants(subject = 'matematika') {
  if (subject === 'tarix') return [{ id: 'random', label: 'Tasodifiy variant', count: MOCK_FORMATS.tarix.total }];
  if (subject === 'matematika') return certMath.variants.map((v) => ({ id: v.id, label: `${v.id}-variant`, count: v.questions.filter((q) => isVisible(q.id)).length }));
  const variants = new Map();
  for (const q of mockPool) {
    if (!isVisible(q.id)) continue;
    const id = baseVariant(q);
    const entry = variants.get(id) || { id, label: `Variant ${id}`, count: 0 };
    entry.count += 1;
    variants.set(id, entry);
  }
  return [...variants.values()];
}

export const mockFormat = (subject) => (subject === 'matematika-dtm' ? DTM_FORMAT : Object.hasOwn(MOCK_FORMATS, subject) ? MOCK_FORMATS[subject] : null);

// Tarix tartibi: yopiq savollar, so'ng moslashtirish, so'ng ochiq savollar (faqat tasdiqlanganlari), jami ≤ formatdagi son.
export function mockVariantQuestions(variant, subject = 'matematika') {
  if (!mockFormat(subject) || !/^[\w-]{1,40}$/.test(String(variant || ''))) return [];
  if (subject === 'matematika') return (certMath.variants.find((v) => v.id === String(variant))?.questions || []).filter((q) => isVisible(q.id));
  if (subject === 'matematika-dtm') return mockPool.filter((q) => baseVariant(q) === variant && isVisible(q.id)).map(mockToQuestion);
  const format = MOCK_FORMATS.tarix;
  const matching = shuffle(authoredVisible(subject, 'matching'));
  const open = shuffle(authoredVisible(subject, 'open'));
  const closed = shuffle(tarixPool()).slice(0, Math.max(0, format.total - matching.length - open.length));
  const room = Math.max(0, format.total - closed.length);
  return [...closed, ...[...matching.slice(0, Math.ceil(room / 2)), ...open].slice(0, room)];
}

export const authoredQuestions = () => authored.questions;

// Admin uchun: tasdiqlanmagan savollar to'liq (javob, izoh, manba, sabablar bilan).
export function reviewQueue() {
  const fromAudit = Object.entries(review.questions).map(([id, item]) => ({ id, origin: 'audit', ...item, status: questionStatus(id) }));
  const fromAuthored = authored.questions.map((question) => ({ ...question, origin: 'new', status: questionStatus(question.id) }));
  return [...fromAuthored, ...fromAudit].filter((item) => item.status !== 'approved').slice(0, 2000);
}
