// O'quvchining platformadan foydalanish huquqi: ro'yxatdan o'tgach TRIAL_DAYS kun bepul (sinov),
// keyin oylik obuna (kartaga to'lov → admin tasdiqlaydi → premium_until uzayadi). Admin doim kira oladi.

export function trialDays() {
  const value = Number.parseInt(process.env.TRIAL_DAYS, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// status: 'admin' | 'paid' | 'trial' | 'expired'; endsAt — joriy huquq tugaydigan vaqt (admin uchun null).
export function accessState(row, now = Date.now()) {
  const startedAt = new Date(row?.trial_started_at || row?.created_at || now).getTime();
  // Taklif bonusi (referrals.mjs) sinov muddatini uzaytiradi: kechroq tugaydigani olinadi.
  const baseTrialEnd = startedAt + trialDays() * DAY_MS;
  const bonusUntil = row?.bonus_access_until ? new Date(row.bonus_access_until).getTime() : 0;
  const trialEndsAt = new Date(Math.max(baseTrialEnd, Number.isFinite(bonusUntil) ? bonusUntil : 0));
  const paidUntil = row?.premium_until ? new Date(row.premium_until) : null;
  const base = { trialEndsAt: trialEndsAt.toISOString(), paidUntil: paidUntil ? paidUntil.toISOString() : null, trialDays: trialDays() };

  if (row?.role === 'admin') return { ...base, status: 'admin', active: true, endsAt: null };
  if (paidUntil && paidUntil.getTime() > now) return { ...base, status: 'paid', active: true, endsAt: paidUntil.toISOString() };
  if (trialEndsAt.getTime() > now) return { ...base, status: 'trial', active: true, endsAt: trialEndsAt.toISOString() };
  return { ...base, status: 'expired', active: false, endsAt: null };
}
