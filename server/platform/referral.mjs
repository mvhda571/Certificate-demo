import { botUsername, siteUrl } from '../telegram/util.mjs';

// Do'stlarni taklif qilish. Taklif qilingan YANGI odam ro'yxatdan o'tib Telegramini ulagach, taklif qilgan
// o'quvchiga +7 kun obuna (bir odam uchun bir marta, o'zini taklif qilib bo'lmaydi, eski akkauntlar hisoblanmaydi).
export const REFERRAL_DAYS = 7;
const ID_PATTERN = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export const validReferralId = (value) => (ID_PATTERN.test(String(value || '')) ? String(value).toLowerCase() : null);

export function referralFromCookie(request) {
  const match = String(request.headers.get('cookie') || '').match(/(?:^|;\s*)cert_ref=([^;]+)/);
  return validReferralId(match?.[1]);
}

// Sayt orqali: akkaunt shu so'rovda (oxirgi 10 daqiqada) yaratilgan bo'lsagina taklif yoziladi.
export async function applySignupReferral(sql, request, userId) {
  const ref = referralFromCookie(request);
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
  const [invited] = await sql`
    UPDATE app_users SET referral_rewarded_at = now()
    WHERE id = ${userId} AND referred_by IS NOT NULL AND referred_by <> id AND referral_rewarded_at IS NULL
    RETURNING referred_by
  `;
  if (!invited) return null;
  const [referrer] = await sql`
    UPDATE app_users
    SET premium_until = GREATEST(COALESCE(premium_until, now()), now()) + (${REFERRAL_DAYS} * interval '1 day'), updated_at = now()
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
  return {
    siteLink: `${siteUrl()}/?ref=${userId}`,
    botLink: botUsername() ? `https://t.me/${botUsername()}?start=ref_${userId}` : null,
    invited: row?.invited || 0,
    rewarded: row?.rewarded || 0,
  };
}
