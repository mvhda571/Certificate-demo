// O'quvchining platformadan foydalanish huquqi: ro'yxatdan o'tgach TRIAL_DAYS kun bepul (sinov),
// keyin oylik obuna (kartaga to'lov → admin tasdiqlaydi → premium_until uzayadi). Admin doim kira oladi.

import { emailEnabled } from './mailer.mjs';

export function trialDays() {
  const value = Number.parseInt(process.env.TRIAL_DAYS, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Email xizmati yoqilgan bo'lsa, yangi (onboarding'dan o'tmagan) lokal akkaunt avval emailini kod bilan tasdiqlaydi.
// Avvalgi o'quvchilarga ta'sir qilmaydi; Google akkauntlarining emaili tasdiqlangan holda yaratiladi.
export const needsEmailCode = (row) => emailEnabled() && row?.role !== 'admin' && row?.email_verified_at === null && row?.onboarding_completed === false;

// status: 'admin' | 'paid' | 'trial' | 'expired'; endsAt — joriy huquq tugaydigan vaqt (admin uchun null).
export function accessState(row, now = Date.now()) {
  const startedAt = new Date(row?.trial_started_at || row?.created_at || now).getTime();
  const trialEndsAt = new Date(startedAt + trialDays() * DAY_MS);
  const paidUntil = row?.premium_until ? new Date(row.premium_until) : null;
  const base = { trialEndsAt: trialEndsAt.toISOString(), paidUntil: paidUntil ? paidUntil.toISOString() : null, trialDays: trialDays() };

  if (row?.role === 'admin') return { ...base, status: 'admin', active: true, endsAt: null };
  if (needsEmailCode(row)) return { ...base, status: 'expired', active: false, endsAt: null };
  if (paidUntil && paidUntil.getTime() > now) return { ...base, status: 'paid', active: true, endsAt: paidUntil.toISOString() };
  if (trialEndsAt.getTime() > now) return { ...base, status: 'trial', active: true, endsAt: trialEndsAt.toISOString() };
  return { ...base, status: 'expired', active: false, endsAt: null };
}

// Pro darsliklar: admin va obunachi hammasini, sinovdagi va muddati tugagan o'quvchi har kursning faqat 1-mavzusini ochadi.
export const canOpenProTopic = (access, topicId) => access.status === 'admin' || access.status === 'paid' || Number(topicId) === 1;

// Yopiq mavzulardan faqat nomi qoladi: matn, karta va savollar bu yerdan keyin hech qayerga (jumladan test variantlariga) o'tmaydi.
export function proCourseFor(access, course) {
  return {
    ...course,
    topics: course.topics.map((topic) => (canOpenProTopic(access, topic.id) ? topic
      : { id: topic.id, title: topic.title, section: topic.section, sections: [], flashcards: [], quiz: [], locked: true, ...(topic.translated && { translated: true }) })),
  };
}
