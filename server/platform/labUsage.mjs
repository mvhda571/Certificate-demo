import { hasUnlimitedLabs, PLAN_LIMITS } from '../../src/config/planLimits.js';
import { premiumDays } from './payments.mjs';

// Laboratoriyaga kirishlar hisobi (app_lab_usage, migratsiya 028): har o'quvchi va laboratoriya uchun bitta qator.
// Yangi obuna davri boshlansa yoki sinovdan obunaga o'tilsa, hisob noldan boshlanadi.

const DAY_MS = 24 * 60 * 60 * 1000;
export const labLimit = (free) => (free ? PLAN_LIMITS.freeLabOpens : PLAN_LIMITS.labOpens);

// Bir necha oy oldindan to'langan bo'lsa ham davr — 30 kun: tugash sanasidan orqaga sanab, eng yaqin chegara olinadi.
export function periodEnd(access, now = Date.now()) {
  const end = new Date(access.endsAt).getTime();
  if (access.status === 'trial') return new Date(end);
  const length = premiumDays() * DAY_MS;
  return new Date(end - Math.floor((end - now - 1) / length) * length);
}

// Migratsiya hali qo'llanmagan bo'lsa, laboratoriya to'xtab qolmaydi: cheklovsiz ishlaydi va logga yoziladi.
function withoutTable(error) {
  if (error?.code !== '42P01') throw error;
  console.error('[lab-usage] app_lab_usage is missing: run migration 028');
}

/** `(labId, free) => { left, limit, open }`; cheklovsiz bo'lsa null. */
export async function labQuotas(sql, user, access) {
  if (hasUnlimitedLabs(access)) return () => null;
  let rows;
  try {
    rows = await sql`
      SELECT lab_id, used, counted_at > now() - (${PLAN_LIMITS.reentryMinutes} * interval '1 minute') AS recent
      FROM app_lab_usage WHERE user_id = ${user.id} AND kind = ${access.status} AND period_end > now()
    `;
  } catch (error) { withoutTable(error); return () => null; }
  const usage = new Map(rows.map((row) => [row.lab_id, row]));
  return (labId, free) => {
    const limit = labLimit(free);
    const row = usage.get(labId);
    const left = Math.max(0, limit - (row?.used || 0));
    return { left, limit, open: left > 0 || Boolean(row?.recent) };
  };
}

/** Kirishni bitta so'rovda (parallel bosishda ham) hisoblaydi. Limit tugagan bo'lsa false. */
export async function openLab(sql, user, access, labId, free) {
  if (hasUnlimitedLabs(access)) return true;
  const limit = labLimit(free);
  try {
    const rows = await sql`
      INSERT INTO app_lab_usage AS u (user_id, lab_id, kind, used, period_end, counted_at)
      VALUES (${user.id}, ${labId}, ${access.status}, 1, ${periodEnd(access).toISOString()}, now())
      ON CONFLICT (user_id, lab_id) DO UPDATE SET
        used = CASE WHEN u.kind <> EXCLUDED.kind OR u.period_end <= now() THEN 1
          WHEN u.counted_at > now() - (${PLAN_LIMITS.reentryMinutes} * interval '1 minute') THEN u.used ELSE u.used + 1 END,
        counted_at = CASE WHEN u.kind = EXCLUDED.kind AND u.period_end > now()
          AND u.counted_at > now() - (${PLAN_LIMITS.reentryMinutes} * interval '1 minute') THEN u.counted_at ELSE now() END,
        period_end = CASE WHEN u.kind <> EXCLUDED.kind OR u.period_end <= now() THEN EXCLUDED.period_end ELSE u.period_end END,
        kind = EXCLUDED.kind
      WHERE u.kind <> EXCLUDED.kind OR u.period_end <= now() OR u.used < ${limit}
        OR u.counted_at > now() - (${PLAN_LIMITS.reentryMinutes} * interval '1 minute')
      RETURNING used
    `;
    return rows.length > 0;
  } catch (error) { withoutTable(error); return true; }
}

/** Natija faqat ochilgan laboratoriya uchun qabul qilinadi (aks holda limitni aylanib o'tib XP olish mumkin edi). */
export async function wasOpened(sql, user, access, labId) {
  if (hasUnlimitedLabs(access)) return true;
  try {
    return (await sql`SELECT 1 FROM app_lab_usage WHERE user_id = ${user.id} AND lab_id = ${labId}`).length > 0;
  } catch (error) { withoutTable(error); return true; }
}
