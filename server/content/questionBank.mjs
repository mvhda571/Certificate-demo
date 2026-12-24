// Savollar banki: mock variantlari, tekshiruv holati (needs_review) va mock formatlari.
// Holat manbasi: questionReview.json (audit skripti yozadi) + bazadagi admin qarorlari (question_reviews).
import mockQuestions from './mathMockQuestions.json' with { type: 'json' };
import review from './questionReview.json' with { type: 'json' };
import matematika from './cert/matematika.json' with { type: 'json' };
import fizika from './cert/fizika.json' with { type: 'json' };
import kimyo from './cert/kimyo.json' with { type: 'json' };
import biologiya from './cert/biologiya.json' with { type: 'json' };
import tarix from './cert/tarix.json' with { type: 'json' };
import onaTili from './cert/ona-tili.json' with { type: 'json' };
import { DTM_FORMAT, MOCK_FORMATS } from './examFormats.mjs';

// Admin qarorlari bazadan yuklanadi va audit holatidan ustun turadi (approved / needs_review / rejected).
const adminDecisions = new Map();
export function setAdminDecisions(rows) {
  adminDecisions.clear();
  for (const row of rows) adminDecisions.set(row.question_id, row.status);
}

// Milliy sertifikat variantlari (scripts/build-cert.mjs quradi).
const CERT = { matematika, fizika, kimyo, biologiya, tarix, 'ona-tili': onaTili };

export function questionStatus(id) {
  return adminDecisions.get(id) || review.questions[id]?.status || 'approved';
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

// Variantlar: milliy sertifikat fanlari — original variantlar; matematika-dtm — eski DTM variantlari (asosiy + majburiy qism birga).
export function listMockVariants(subject = 'matematika') {
  if (Object.hasOwn(CERT, subject)) return CERT[subject].variants.map((v) => ({ id: v.id, label: `${v.id}-variant`, count: v.questions.filter((q) => isVisible(q.id)).length }));
  if (subject !== 'matematika-dtm') return [];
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

export function mockVariantQuestions(variant, subject = 'matematika') {
  if (!mockFormat(subject)) return [];
  if (Object.hasOwn(CERT, subject)) return (CERT[subject].variants.find((v) => v.id === String(variant))?.questions || []).filter((q) => isVisible(q.id));
  return mockPool.filter((q) => baseVariant(q) === variant && isVisible(q.id)).map(mockToQuestion);
}

// Admin uchun: tasdiqlanmagan savollar to'liq (javob, izoh, manba, sabablar bilan).
export function reviewQueue() {
  const fromAudit = Object.entries(review.questions).map(([id, item]) => ({ id, origin: 'audit', ...item, status: questionStatus(id) }));
  return fromAudit.filter((item) => item.status !== 'approved').slice(0, 2000);
}
