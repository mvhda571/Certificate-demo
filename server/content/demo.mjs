// Ro'yxatdan o'tmasdan yechib ko'riladigan 5 ta savol: har fanning oxirgi mock variantidan, faqat rasmsiz va matnsiz test savollari.
// Har doim shu 5 ta savol chiqadi, shuning uchun qolgan pullik savollar ochilib qolmaydi.
import { listMockVariants, mockVariantQuestions } from './questionBank.mjs';

export const DEMO_SUBJECTS = ['matematika', 'ona-tili', 'tarix', 'fizika', 'kimyo', 'biologiya', 'huquq'];
export const DEMO_COUNT = 5;

export function demoQuestions(subject) {
  if (!DEMO_SUBJECTS.includes(subject)) return [];
  const pool = mockVariantQuestions(listMockVariants(subject).at(-1).id, subject).filter((q) => (q.type || 'single') === 'single' && !q.stem && !q.image && q.number <= 32);
  return Array.from({ length: DEMO_COUNT }, (_, i) => pool[Math.floor(((i + 0.5) * pool.length) / DEMO_COUNT)]);
}
