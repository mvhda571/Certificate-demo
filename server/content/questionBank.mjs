// Savollar banki: mock variantlari, tekshiruv holati (needs_review) va mock formatlari.
// Holat manbasi: questionReview.json (audit skripti yozadi) + bazadagi admin qarorlari (question_reviews).
import review from './questionReview.json' with { type: 'json' };
import matematika from './cert/matematika.json' with { type: 'json' };
import fizika from './cert/fizika.json' with { type: 'json' };
import kimyo from './cert/kimyo.json' with { type: 'json' };
import biologiya from './cert/biologiya.json' with { type: 'json' };
import tarix from './cert/tarix.json' with { type: 'json' };
import onaTili from './cert/ona-tili.json' with { type: 'json' };
import { MOCK_FORMATS } from './examFormats.mjs';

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

// Savollar scripts/cert da quriladi; `date` — sanali (o'tgan imtihon) varianti.
export function listMockVariants(subject = 'matematika') {
  if (!Object.hasOwn(CERT, subject)) return [];
  return CERT[subject].variants.map((v) => ({ id: v.id, label: `${v.id}-variant${v.date ? ` · ${v.date}` : ''}`, count: v.questions.filter((q) => isVisible(q.id)).length }));
}

export const mockFormat = (subject) => (Object.hasOwn(MOCK_FORMATS, subject) ? MOCK_FORMATS[subject] : null);

export function mockVariantQuestions(variant, subject = 'matematika') {
  if (!Object.hasOwn(CERT, subject)) return [];
  return (CERT[subject].variants.find((v) => v.id === String(variant))?.questions || []).filter((q) => isVisible(q.id));
}

// Admin uchun: tasdiqlanmagan savollar to'liq (javob, izoh, manba, sabablar bilan).
export function reviewQueue() {
  const fromAudit = Object.entries(review.questions).map(([id, item]) => ({ id, origin: 'audit', ...item, status: questionStatus(id) }));
  return fromAudit.filter((item) => item.status !== 'approved').slice(0, 2000);
}
