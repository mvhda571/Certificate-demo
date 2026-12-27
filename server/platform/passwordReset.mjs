// Parolni tiklash: 6 xonali bir martalik kod akkauntga ulangan Telegram chatiga va (email xizmati yoqilgan bo'lsa) emailga boradi.
// Akkaunt bor-yo'qligi javobda aytilmaydi. Bazada faqat kodning hash'i turadi.
import { createHash, randomInt } from 'node:crypto';
import { notifyUser } from '../telegram/notify.mjs';
import { emailEnabled, sendCodeEmail } from './mailer.mjs';
import { t } from '../telegram/texts.mjs';

export const RESET_TTL_MINUTES = 10;
export const RESET_MAX_ATTEMPTS = 5;
const hashCode = (userId, code) => createHash('sha256').update(`${userId}:${code}`).digest('hex');

let tableReady = null;
function ensureTable(sql) {
  tableReady ??= sql`
    CREATE TABLE IF NOT EXISTS app_password_resets (
      user_id text PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
      code_hash char(64) NOT NULL,
      attempts integer NOT NULL DEFAULT 0,
      expires_at timestamptz NOT NULL
    )
  `.catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

export async function sendResetCode(sql, email, lang) {
  await ensureTable(sql);
  const [user] = await sql`
    SELECT u.id, (ta.user_id IS NOT NULL) AS linked
    FROM app_users u LEFT JOIN telegram_accounts ta ON ta.user_id = u.id AND NOT ta.blocked
    WHERE u.email = ${email} AND u.status = 'active'
  `;
  if (!user || (!user.linked && !emailEnabled())) return false;
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await sql`
    INSERT INTO app_password_resets (user_id, code_hash, attempts, expires_at)
    VALUES (${user.id}, ${hashCode(user.id, code)}, 0, now() + (${RESET_TTL_MINUTES} * interval '1 minute'))
    ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, attempts = 0, expires_at = EXCLUDED.expires_at
  `;
  const results = await Promise.all([
    user.linked && notifyUser(sql, user.id, (chatLang) => ({ text: t(chatLang, 'passwordResetCode', { code, minutes: RESET_TTL_MINUTES }) })),
    emailEnabled() && sendCodeEmail({ to: email, code, minutes: RESET_TTL_MINUTES, lang }).then((status) => status === 'sent'),
  ]);
  return results.some(Boolean);
}

export async function clearResetCode(sql, userId) {
  await ensureTable(sql);
  await sql`DELETE FROM app_password_resets WHERE user_id = ${userId}`;
}

// Kod to'g'ri bo'lsa foydalanuvchi id'si va kod bir martada sarflanadi; aks holda null.
// Urinish tekshirishdan OLDIN sanaladi: parallel so'rovlar bilan ham 5 tadan ortiq taxmin qilib bo'lmaydi.
export async function consumeResetCode(sql, email, code) {
  await ensureTable(sql);
  const [row] = await sql`
    UPDATE app_password_resets r SET attempts = r.attempts + 1
    FROM app_users u
    WHERE u.id = r.user_id AND u.email = ${email} AND u.status = 'active' AND r.expires_at > now() AND r.attempts < ${RESET_MAX_ATTEMPTS}
    RETURNING r.user_id
  `;
  if (!row) return null;
  const [used] = await sql`
    DELETE FROM app_password_resets WHERE user_id = ${row.user_id} AND code_hash = ${hashCode(row.user_id, code)} RETURNING user_id
  `;
  return used?.user_id || null;
}
