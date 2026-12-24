// Ro'yxatdan o'tgan email'ni 6 xonali kod bilan tasdiqlash. Bazada faqat kodning hash'i turadi.
import { createHash, randomInt } from 'node:crypto';
import { sendCodeEmail } from './mailer.mjs';

export const EMAIL_CODE_MINUTES = 15;
export const EMAIL_CODE_ATTEMPTS = 5;
export const RESEND_SECONDS = 60;
const hashCode = (userId, code) => createHash('sha256').update(`email:${userId}:${code}`).digest('hex');

let tableReady = null;
function ensureTable(sql) {
  tableReady ??= sql`
    CREATE TABLE IF NOT EXISTS app_email_codes (
      user_id text PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
      code_hash char(64) NOT NULL,
      attempts integer NOT NULL DEFAULT 0,
      sent_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL,
      skipped boolean NOT NULL DEFAULT false
    )
  `.catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

// Email xizmati ishlamasa (masalan, kunlik limit tugasa), o'quvchi eshik oldida qolib ketmaydi: tasdiqsiz davom etadi.
export async function sendEmailCode(sql, user, lang) {
  await ensureTable(sql);
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const [row] = await sql`
    INSERT INTO app_email_codes (user_id, code_hash, attempts, sent_at, expires_at)
    VALUES (${user.id}, ${hashCode(user.id, code)}, 0, now(), now() + (${EMAIL_CODE_MINUTES} * interval '1 minute'))
    ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, attempts = 0, sent_at = now(), expires_at = EXCLUDED.expires_at
    WHERE app_email_codes.sent_at <= now() - (${RESEND_SECONDS} * interval '1 second')
    RETURNING user_id
  `;
  if (!row) return (await isEmailCodeSkipped(sql, user.id)) ? 'skipped' : 'sent'; // hozirgina yuborilgan kod hali amalda
  const status = await sendCodeEmail({ to: user.email, code, minutes: EMAIL_CODE_MINUTES, lang });
  if (status === 'sent') return 'sent';
  if (status === 'invalid') {
    await sql`DELETE FROM app_email_codes WHERE user_id = ${user.id}`;
    return 'invalid';
  }
  await sql`UPDATE app_email_codes SET skipped = true WHERE user_id = ${user.id}`;
  return 'skipped';
}

export async function isEmailCodeSkipped(sql, userId) {
  await ensureTable(sql);
  const [row] = await sql`SELECT skipped FROM app_email_codes WHERE user_id = ${userId}`;
  return Boolean(row?.skipped);
}

// Urinish tekshirishdan OLDIN sanaladi: parallel so'rovlar bilan ham 5 tadan ortiq taxmin qilib bo'lmaydi.
export async function confirmEmailCode(sql, userId, code) {
  await ensureTable(sql);
  const [open] = await sql`
    UPDATE app_email_codes SET attempts = attempts + 1
    WHERE user_id = ${userId} AND expires_at > now() AND attempts < ${EMAIL_CODE_ATTEMPTS}
    RETURNING user_id
  `;
  if (!open) return null;
  const [used] = await sql`DELETE FROM app_email_codes WHERE user_id = ${userId} AND code_hash = ${hashCode(userId, code)} RETURNING user_id`;
  if (!used) return null;
  const [user] = await sql`UPDATE app_users SET email_verified_at = now(), updated_at = now() WHERE id = ${userId} AND status = 'active' RETURNING *`;
  return user || null;
}
