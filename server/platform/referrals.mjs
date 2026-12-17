import { randomInt } from 'node:crypto';
import { trialDays } from './access.mjs';

// "Do'stingni taklif qil": har bir o'quvchining 8 belgili shaxsiy kodi bor (?ref=KOD havolasi).
// Do'sti shu havola orqali YANGI akkaunt ochib, birinchi darsini yoki testini tugatsa,
// ikkalasiga ham REFERRAL_BONUS_DAYS kun qo'shiladi. Taklif qiluvchi ko'pi bilan
// MAX_REWARDED_REFERRALS ta do'sti uchun bonus oladi (soxta akkauntlar bilan cheksiz kun yig'ib bo'lmasin).
export const REFERRAL_BONUS_DAYS = 3;
export const MAX_REWARDED_REFERRALS = 10;

// O va 0, I va 1 kabi chalkashadigan belgilar yo'q — kodni qo'lda yozish ham oson.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/;

export function normalizeReferralCode(value) {
  const code = String(value ?? '').trim().toUpperCase();
  return CODE_PATTERN.test(code) ? code : '';
}

export function generateReferralCode() {
  let code = '';
  for (let index = 0; index < 8; index += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

// 013-migratsiya hali qo'llanmagan bo'lsa (ustun yoki jadval yo'q) taklif funksiyasi jim o'chadi:
// ro'yxatdan o'tish va XP olish shu sababli buzilmasligi kerak.
function isMissingSchema(error) {
  return error?.code === '42P01' || error?.code === '42703';
}

export async function ensureReferralCode(sql, user) {
  if (normalizeReferralCode(user.referral_code)) return user.referral_code;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const [row] = await sql`
        UPDATE app_users
        SET referral_code = ${generateReferralCode()}
        WHERE id = ${user.id} AND referral_code IS NULL
        RETURNING referral_code
      `;
      if (row) return row.referral_code;
      // Boshqa so'rov bir vaqtda kod yozib ulgurgan.
      const [current] = await sql`SELECT referral_code FROM app_users WHERE id = ${user.id}`;
      if (current?.referral_code) return current.referral_code;
    } catch (error) {
      if (error?.code !== '23505') throw error;
    }
  }
  throw new Error('Could not allocate a referral code');
}

// Yangi akkaunt ochilganda chaqiriladi. O'zini o'zi taklif qilish va noto'g'ri kod e'tiborsiz qoldiriladi.
export async function linkReferral(sql, referredId, rawCode) {
  const code = normalizeReferralCode(rawCode);
  if (!code) return false;
  try {
    const [row] = await sql`
      INSERT INTO app_referrals (referred_id, referrer_id)
      SELECT ${referredId}, id
      FROM app_users
      WHERE referral_code = ${code} AND id <> ${referredId} AND status = 'active'
      ON CONFLICT (referred_id) DO NOTHING
      RETURNING referrer_id
    `;
    return Boolean(row);
  } catch (error) {
    if (isMissingSchema(error)) return false;
    console.error('[referrals] link failed:', error?.message || error);
    return false;
  }
}

// O'quvchi XP olgan har darsdan keyin chaqiriladi; bonus faqat bir marta beriladi (rewarded_at IS NULL).
// Obunasi faol bo'lsa premium_until uzayadi, aks holda bonus_access_until (sinov tugashidan yoki hozirdan keyin).
// Qaytaradi: shu o'quvchiga hozir bonus berilgan bo'lsa kunlar soni, aks holda 0.
export async function rewardReferral(sql, referredId) {
  try {
    const [result] = await sql`
      WITH claimed AS (
        -- Bitta UPDATE: bir so'rovda bir qatorni ikki marta o'zgartirib bo'lmaydi.
        UPDATE app_referrals AS r
        SET rewarded_at = now(),
            referrer_rewarded = (
              SELECT count(*) FROM app_referrals x
              WHERE x.referrer_id = r.referrer_id AND x.referrer_rewarded
            ) < ${MAX_REWARDED_REFERRALS}
        WHERE r.referred_id = ${referredId} AND r.rewarded_at IS NULL
        RETURNING r.referred_id, r.referrer_id, r.referrer_rewarded
      ),
      extended AS (
        UPDATE app_users AS u
        SET premium_until = CASE
              WHEN u.premium_until > now() THEN u.premium_until + (${REFERRAL_BONUS_DAYS} * interval '1 day')
              ELSE u.premium_until
            END,
            bonus_access_until = CASE
              WHEN u.premium_until > now() THEN u.bonus_access_until
              ELSE GREATEST(
                COALESCE(u.bonus_access_until, now()),
                COALESCE(u.trial_started_at, u.created_at) + (${trialDays()} * interval '1 day'),
                now()
              ) + (${REFERRAL_BONUS_DAYS} * interval '1 day')
            END,
            updated_at = now()
        WHERE u.id IN (SELECT referred_id FROM claimed UNION SELECT referrer_id FROM claimed WHERE referrer_rewarded)
        RETURNING u.id
      )
      SELECT (SELECT count(*) FROM claimed)::int AS claimed,
             (SELECT count(*) FROM claimed WHERE referrer_rewarded)::int AS referrer_rewarded,
             (SELECT count(*) FROM extended)::int AS extended
    `;
    return result?.claimed > 0 ? REFERRAL_BONUS_DAYS : 0;
  } catch (error) {
    if (isMissingSchema(error)) return 0;
    console.error('[referrals] reward failed:', error?.message || error);
    return 0;
  }
}

export async function referralSummary(sql, user) {
  const code = await ensureReferralCode(sql, user);
  const [counts] = await sql`
    SELECT count(*)::int AS invited,
           count(*) FILTER (WHERE rewarded_at IS NOT NULL)::int AS active,
           count(*) FILTER (WHERE referrer_rewarded)::int AS rewarded
    FROM app_referrals
    WHERE referrer_id = ${user.id}
  `;
  const rewarded = counts?.rewarded || 0;
  return {
    code,
    invited: counts?.invited || 0,
    active: counts?.active || 0,
    rewarded,
    bonusDays: REFERRAL_BONUS_DAYS,
    earnedDays: rewarded * REFERRAL_BONUS_DAYS,
    maxRewarded: MAX_REWARDED_REFERRALS,
  };
}
