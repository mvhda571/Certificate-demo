import { randomInt } from 'node:crypto';
import { trialDays } from './access.mjs';
import { ensureUserColumns } from './userColumns.mjs';
import { botUsername, siteUrl } from '../telegram/util.mjs';

// Do'stlarni taklif qilish. Taklif qilingan YANGI odam ro'yxatdan o'tib Telegramini ulagach, taklif qilgan
// o'quvchiga 7 kun Pro (bir odam uchun bir marta, o'zini taklif qilib bo'lmaydi, eski akkauntlar hisoblanmaydi).
export const REFERRAL_DAYS = 7;
const ID_PATTERN = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export const validReferralId = (value) => (ID_PATTERN.test(String(value || '')) ? String(value).toLowerCase() : null);

// Shaxsiy promokod: 6 belgi, chalkash belgilarsiz (0/O, 1/I yo'q). Kiritishda katta-kichik harf, bo'shliq va "-" farqi yo'q.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /^[A-Z0-9]{4,12}$/;
export const normalizeReferralCode = (value) => {
  const code = String(value || '').toUpperCase().replace(/[\s-]/g, '');
  return CODE_PATTERN.test(code) ? code : null;
};
export const newReferralCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

// Kod birinchi so'ralganda yaratiladi; to'qnashuv (unique) bo'lsa boshqasi tanlanadi.
export async function ensureReferralCode(sql, userId) {
  const [existing] = await sql`SELECT referral_code FROM app_users WHERE id = ${userId}`;
  if (existing?.referral_code) return existing.referral_code;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const [row] = await sql`
        UPDATE app_users SET referral_code = COALESCE(referral_code, ${newReferralCode()})
        WHERE id = ${userId} RETURNING referral_code
      `;
      return row?.referral_code || null;
    } catch (error) {
      if (error?.code !== '23505') throw error;
    }
  }
  throw new Error('referral_code_unavailable');
}

export async function referrerByCode(sql, rawCode) {
  const code = normalizeReferralCode(rawCode);
  if (!code) return null;
  const [row] = await sql`SELECT id FROM app_users WHERE referral_code = ${code} AND status = 'active'`;
  return row?.id || null;
}

// Promokod orqali aniq taklif: qo'lda kiritilgan kod havola/cookie'dan ustun. Faqat yangi akkaunt (7 kun)
// va bonus hali berilmagan bo'lsa. 'ok' | 'invalid' (kod topilmadi yoki o'ziniki) | 'not_allowed'.
export async function applyReferralCode(sql, userId, rawCode) {
  const referrerId = await referrerByCode(sql, rawCode);
  if (!referrerId || referrerId === userId) return 'invalid';
  const rows = await sql`
    UPDATE app_users SET referred_by = ${referrerId}
    WHERE id = ${userId} AND referral_rewarded_at IS NULL AND created_at > now() - interval '7 days'
    RETURNING id
  `;
  // +7 kun darhol emas: do'st Telegram'ini ulaganda (rewardReferral) — soxta email akkauntlar bonus yig'olmaydi.
  return rows.length ? 'ok' : 'not_allowed';
}

const cookieRef = (request) => String(request.headers.get('cookie') || '').match(/(?:^|;\s*)cert_ref=([^;]+)/)?.[1];

export function referralFromCookie(request) {
  return validReferralId(cookieRef(request));
}

// Sayt orqali: akkaunt shu so'rovda (oxirgi 10 daqiqada) yaratilgan bo'lsagina taklif yoziladi.
// Havola eski (?ref=ID) yoki yangi (?ref=KOD) ko'rinishda bo'lishi mumkin.
export async function applySignupReferral(sql, request, userId) {
  const raw = cookieRef(request);
  const ref = validReferralId(raw) || (normalizeReferralCode(raw) ? await referrerByCode(sql, raw) : null);
  if (!ref || ref === userId) return;
  await sql`
    UPDATE app_users SET referred_by = ${ref}
    WHERE id = ${userId} AND referred_by IS NULL AND created_at > now() - interval '10 minutes'
      AND EXISTS (SELECT 1 FROM app_users WHERE id = ${ref})
  `;
}

// Telegram ulanganda: bot orqali kelgan taklif (akkaunt havola bosilgandan keyin yaratilgan bo'lsa) yoziladi,
// keyin bonus bir marta beriladi. { referrerChatId } yoki null.
export async function rewardReferral(sql, userId, chatId) {
  await sql`
    UPDATE app_users u SET referred_by = tc.referred_by FROM telegram_chats tc
    WHERE u.id = ${userId} AND tc.chat_id = ${chatId} AND u.referred_by IS NULL
      AND tc.referred_by IS NOT NULL AND tc.referred_by <> u.id AND u.created_at > tc.referred_at
  `;
  return grantReferralReward(sql, userId);
}

async function grantReferralReward(sql, userId) {
  await ensureUserColumns(sql);
  const [invited] = await sql`
    UPDATE app_users SET referral_rewarded_at = now()
    WHERE id = ${userId} AND referred_by IS NOT NULL AND referred_by <> id AND referral_rewarded_at IS NULL
    RETURNING referred_by
  `;
  if (!invited) return null;
  // Pro 7 kunga ochiladi (bor bo'lsa uzayadi), umumiy muddatga ham 7 kun qo'shiladi: bepul sinov kunlari yonib ketmaydi.
  const [referrer] = await sql`
    UPDATE app_users
    SET pro_until = GREATEST(COALESCE(pro_until, now()), now()) + (${REFERRAL_DAYS} * interval '1 day'),
        premium_until = GREATEST(COALESCE(premium_until, now()), now(), COALESCE(trial_started_at, created_at) + (${trialDays()} * interval '1 day'))
          + (${REFERRAL_DAYS} * interval '1 day'),
        updated_at = now()
    WHERE id = ${invited.referred_by} AND status = 'active' AND role = 'student'
    RETURNING id
  `;
  if (!referrer) return null;
  const [chat] = await sql`SELECT chat_id FROM telegram_accounts WHERE user_id = ${referrer.id}`;
  return { referrerChatId: chat?.chat_id || null };
}

export async function referralInfo(sql, userId) {
  const [row] = await sql`
    SELECT count(*)::int AS invited, (count(*) FILTER (WHERE referral_rewarded_at IS NOT NULL))::int AS rewarded
    FROM app_users WHERE referred_by = ${userId}
  `;
  const code = await ensureReferralCode(sql, userId);
  return {
    code,
    siteLink: `${siteUrl()}/?ref=${code || userId}`,
    botLink: botUsername() ? `https://t.me/${botUsername()}?start=ref_${userId}` : null,
    invited: row?.invited || 0,
    rewarded: row?.rewarded || 0,
  };
}
