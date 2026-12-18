import { createHash, randomBytes } from 'node:crypto';

// Telegram bot bazasi: update'lar, suhbat holati, ulash kodlari, ulangan akkauntlar, chat limiti.

const LINK_CODE_MINUTES = 10;
const CHAT_LIMIT = 30;
const CHAT_WINDOW_SECONDS = 60;

const hashCode = (code) => createHash('sha256').update(String(code)).digest('hex');

// true — update birinchi marta keldi; false — Telegram uni qayta yubordi (ishlatilmaydi).
export async function markUpdateSeen(sql, updateId) {
  const rows = await sql`
    INSERT INTO telegram_updates (update_id) VALUES (${updateId})
    ON CONFLICT (update_id) DO NOTHING
    RETURNING update_id
  `;
  // Jadval o'smasin: har 50-update'da 3 kundan eskilari o'chiriladi.
  if (rows.length && updateId % 50 === 0) {
    await sql`DELETE FROM telegram_updates WHERE received_at < now() - interval '3 days'`;
  }
  return rows.length > 0;
}

// Har bir chat uchun daqiqasiga CHAT_LIMIT ta update (auth_rate_limits jadvali qayta ishlatiladi).
export async function hitChatLimit(sql, chatId) {
  const [bucket] = await sql`
    INSERT INTO auth_rate_limits (bucket_key, window_started_at, hit_count)
    VALUES (${`tg:chat:${chatId}`}, now(), 1)
    ON CONFLICT (bucket_key) DO UPDATE SET
      window_started_at = CASE
        WHEN auth_rate_limits.window_started_at <= now() - (${CHAT_WINDOW_SECONDS} * interval '1 second') THEN now()
        ELSE auth_rate_limits.window_started_at
      END,
      hit_count = CASE
        WHEN auth_rate_limits.window_started_at <= now() - (${CHAT_WINDOW_SECONDS} * interval '1 second') THEN 1
        ELSE auth_rate_limits.hit_count + 1
      END
    RETURNING hit_count
  `;
  return Number(bucket?.hit_count || 0) > CHAT_LIMIT;
}

export async function getSession(sql, chatId) {
  const [row] = await sql`SELECT state, data FROM telegram_sessions WHERE chat_id = ${chatId}`;
  return row ? { state: row.state, data: row.data || {} } : { state: 'idle', data: {} };
}

export async function setSession(sql, chatId, state, data = {}) {
  await sql`
    INSERT INTO telegram_sessions (chat_id, state, data, updated_at)
    VALUES (${chatId}, ${state}, ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (chat_id) DO UPDATE SET state = EXCLUDED.state, data = EXCLUDED.data, updated_at = now()
  `;
}

// Chatda tanlangan til (birinchi /start'da so'raladi); setSession bu ustunga tegmaydi.
export async function getChatLanguage(sql, chatId) {
  const [row] = await sql`SELECT language FROM telegram_sessions WHERE chat_id = ${chatId}`;
  return row?.language || null;
}

export async function setChatLanguage(sql, chatId, language) {
  await sql`
    INSERT INTO telegram_sessions (chat_id, language) VALUES (${chatId}, ${language})
    ON CONFLICT (chat_id) DO UPDATE SET language = EXCLUDED.language
  `;
}

// Test javobi: holat faqat kutilgan savolda turgan bo'lsa yangilanadi, shuning uchun bitta savolga
// ikki marta bosish (yoki ikki parallel so'rov) bir martadan ortiq hisoblanmaydi.
export async function advanceSession(sql, chatId, { state, nonce, index }, data) {
  const rows = await sql`
    UPDATE telegram_sessions
    SET data = ${JSON.stringify(data)}::jsonb, updated_at = now()
    WHERE chat_id = ${chatId} AND state = ${state}
      AND data->>'nonce' = ${String(nonce)} AND (data->>'index')::int = ${index}
    RETURNING chat_id
  `;
  return rows.length > 0;
}

// Ulangan akkaunt + app_users dagi rol, holat, obuna va o'qish ma'lumotlari (har update'da bazadan yangidan).
export async function loadAccount(sql, chatId) {
  const [row] = await sql`
    SELECT ta.chat_id, ta.language, ta.reminder_hour, ta.reminder_enabled, ta.blocked,
           u.id, u.email, u.email_verified_at, u.first_name, u.display_name, u.role, u.status,
           u.premium_until, u.trial_started_at, u.created_at, u.xp, u.streak, u.last_study_date, u.exam_date
    FROM telegram_accounts ta
    JOIN app_users u ON u.id = ta.user_id
    WHERE ta.chat_id = ${chatId}
  `;
  return row || null;
}

export async function createLinkCode(sql, userId) {
  const code = randomBytes(18).toString('base64url');
  await sql`DELETE FROM telegram_link_codes WHERE user_id = ${userId} AND used_at IS NULL`;
  const [row] = await sql`
    INSERT INTO telegram_link_codes (code_hash, user_id, expires_at)
    VALUES (${hashCode(code)}, ${userId}, now() + (${LINK_CODE_MINUTES} * interval '1 minute'))
    RETURNING expires_at
  `;
  return { code, expiresAt: row.expires_at };
}

// { userId } yoki { error: 'invalid' | 'expired' | 'used' }. Oxirgi UPDATE sharti kodni faqat bir marta ishlatadi.
export async function consumeLinkCode(sql, code, now = Date.now()) {
  if (!/^[\w-]{10,64}$/.test(String(code || ''))) return { error: 'invalid' };
  const codeHash = hashCode(code);
  const [row] = await sql`SELECT user_id, expires_at, used_at FROM telegram_link_codes WHERE code_hash = ${codeHash}`;
  if (!row) return { error: 'invalid' };
  if (row.used_at) return { error: 'used' };
  if (new Date(row.expires_at).getTime() <= now) return { error: 'expired' };
  const [used] = await sql`
    UPDATE telegram_link_codes SET used_at = now()
    WHERE code_hash = ${codeHash} AND used_at IS NULL AND expires_at > now()
    RETURNING user_id
  `;
  return used ? { userId: used.user_id } : { error: 'used' };
}

// Saytdagi profildagi Telegram (@username) bilan avtomatik ulash. Faqat bitta akkaunt mos kelsa, u faol o'quvchi
// bo'lsa va hali hech qaysi chatga ulanmagan bo'lsa. Adminlar faqat saytdagi bir martalik havola bilan ulanadi.
export async function autoLinkByUsername(sql, chatId, username, language) {
  if (!/^[a-zA-Z0-9_]{5,32}$/.test(String(username || ''))) return false;
  const matches = await sql`
    SELECT u.id, u.role, u.status, EXISTS (SELECT 1 FROM telegram_accounts ta WHERE ta.user_id = u.id) AS linked
    FROM app_users u WHERE lower(u.telegram) = lower(${`@${username}`}) LIMIT 2
  `;
  const [user] = matches;
  if (matches.length !== 1 || user.role !== 'student' || user.status !== 'active' || user.linked) return false;
  const rows = await sql`
    INSERT INTO telegram_accounts (chat_id, user_id, language) VALUES (${chatId}, ${user.id}, ${language})
    ON CONFLICT DO NOTHING RETURNING chat_id
  `;
  return rows.length > 0;
}

// Bitta akkaunt — bitta chat: akkaunt boshqa chatga ulangan bo'lsa, eski ulanish olib tashlanadi.
export async function linkChat(sql, chatId, userId, language) {
  await sql`DELETE FROM telegram_accounts WHERE user_id = ${userId} AND chat_id <> ${chatId}`;
  await sql`
    INSERT INTO telegram_accounts (chat_id, user_id, language)
    VALUES (${chatId}, ${userId}, ${language})
    ON CONFLICT (chat_id) DO UPDATE SET user_id = EXCLUDED.user_id, blocked = false, linked_at = now()
  `;
}

export async function unlinkUser(sql, userId) {
  const rows = await sql`DELETE FROM telegram_accounts WHERE user_id = ${userId} RETURNING chat_id`;
  for (const row of rows) await sql`DELETE FROM telegram_sessions WHERE chat_id = ${row.chat_id}`;
  return rows.length > 0;
}
