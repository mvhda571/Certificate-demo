// O'quvchining platformadan foydalanish huquqi: ro'yxatdan o'tgach TRIAL_DAYS kun bepul (sinov),
// keyin oylik obuna (kartaga to'lov → admin tasdiqlaydi → premium_until uzayadi). Admin doim kira oladi.

import { canOpenProTopic } from '../../src/config/planLimits.js';
import { emailEnabled } from './mailer.mjs';

export function trialDays() {
  const value = Number.parseInt(process.env.TRIAL_DAYS, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Email xizmati yoqilgan bo'lsa, yangi (onboarding'dan o'tmagan) lokal akkaunt avval emailini kod bilan tasdiqlaydi.
// Avvalgi o'quvchilarga ta'sir qilmaydi; Google akkauntlarining emaili tasdiqlangan holda yaratiladi.
export const needsEmailCode = (row) => emailEnabled() && row?.role !== 'admin' && row?.email_verified_at === null && row?.onboarding_completed === false;

// Ikki tarif: Standart (premium_until) va Pro (pro_until — Pro darsliklar va mashq rejimi). Pro to'lovi ikkalasini ham uzaytiradi.
// legacy: cheklovlardan oldin to'lagan (legacy_until, migratsiya 028) — joriy muddati tugaguncha eski imkoniyatlarida.
// status: 'admin' | 'paid' | 'trial' | 'expired'; endsAt — joriy huquq tugaydigan vaqt (admin uchun null).
export function accessState(row, now = Date.now()) {
  const startedAt = new Date(row?.trial_started_at || row?.created_at || now).getTime();
  const trialEndsAt = new Date(startedAt + trialDays() * DAY_MS);
  const proUntil = row?.pro_until ? new Date(row.pro_until) : null;
  const standardUntil = row?.premium_until ? new Date(row.premium_until) : null;
  const paidUntil = proUntil && (!standardUntil || proUntil > standardUntil) ? proUntil : standardUntil;
  const pro = Boolean(proUntil && proUntil.getTime() > now);
  const base = { trialEndsAt: trialEndsAt.toISOString(), paidUntil: paidUntil ? paidUntil.toISOString() : null, proUntil: proUntil ? proUntil.toISOString() : null, pro: false, legacy: false, trialDays: trialDays() };

  if (row?.role === 'admin') return { ...base, status: 'admin', pro: true, active: true, endsAt: null };
  if (needsEmailCode(row)) return { ...base, status: 'expired', active: false, endsAt: null };
  if (paidUntil && paidUntil.getTime() > now) return { ...base, status: 'paid', pro, legacy: Boolean(row.legacy_until) && new Date(row.legacy_until).getTime() > now, active: true, endsAt: paidUntil.toISOString() };
  if (trialEndsAt.getTime() > now) return { ...base, status: 'trial', active: true, endsAt: trialEndsAt.toISOString() };
  return { ...base, status: 'expired', active: false, endsAt: null };
}

// 402 kodi: muddat tugagan bo'lsa obuna, faol bo'lsa Pro tarif kerak.
export const lockedCode = (access) => (access.active ? 'pro_required' : 'subscription_required');

// Yopiq mavzulardan faqat nomi qoladi: matn, karta va savollar bu yerdan keyin hech qayerga (jumladan test variantlariga) o'tmaydi.
export function proCourseFor(access, courseKey, course) {
  return {
    ...course,
    topics: course.topics.map((topic) => (canOpenProTopic(access, courseKey, topic.id) ? topic
      : { id: topic.id, title: topic.title, section: topic.section, sections: [], flashcards: [], quiz: [], locked: true, ...(topic.translated && { translated: true }) })),
  };
}
