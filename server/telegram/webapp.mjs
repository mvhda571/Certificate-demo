import { createHmac, timingSafeEqual } from 'node:crypto';
import { DatabaseUnavailableError, getDatabase } from '../platform/db.mjs';
import { createSession } from '../platform/session.mjs';
import { autoLinkByUsername } from './store.mjs';
import { normalizeLanguage } from './texts.mjs';
import { botToken, redact } from './util.mjs';

// Sayt bot ichida (Telegram Mini App) ochilganda parolsiz kirish: Telegram imzolagan initData bot tokeni bilan
// tekshiriladi, chat ulangan (yoki profildagi @username bilan hozir ulangan) akkauntga sessiya ochiladi.
const MAX_AGE_SECONDS = 24 * 60 * 60;
const MAX_BODY_CHARS = 8192;

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
});

// core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export function verifyInitData(initData, token = botToken(), now = Date.now()) {
  if (!token || typeof initData !== 'string' || !initData || initData.length > MAX_BODY_CHARS) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash') || '';
  params.delete('hash');
  const checkString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const expected = createHmac('sha256', secret).update(checkString).digest('hex');
  if (!/^[a-f0-9]{64}$/.test(hash) || !timingSafeEqual(Buffer.from(hash), Buffer.from(expected))) return null;
  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate) || now / 1000 - authDate > MAX_AGE_SECONDS) return null;
  try {
    const user = JSON.parse(params.get('user') || '');
    return Number.isSafeInteger(user?.id) ? user : null;
  } catch {
    return null;
  }
}

// POST /api/auth/telegram { initData }
export async function handleTelegramLogin(request, deps = {}) {
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) return json(413, { error: 'request_too_large' });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  const tgUser = verifyInitData(body?.initData);
  if (!tgUser) return json(401, { error: 'invalid_init_data' });

  try {
    const sql = deps.sql || getDatabase();
    // Shaxsiy chat id = Telegram foydalanuvchi id.
    await autoLinkByUsername(sql, tgUser.id, tgUser.username, normalizeLanguage(tgUser.language_code));
    const [user] = await sql`
      SELECT u.id FROM telegram_accounts ta JOIN app_users u ON u.id = ta.user_id
      WHERE ta.chat_id = ${tgUser.id} AND u.status = 'active'
    `;
    if (!user) return json(404, { error: 'not_linked' });
    const cookie = await createSession(sql, user.id, request);
    return json(200, { ok: true }, { 'Set-Cookie': cookie });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[telegram] webapp login failed:', redact(error?.message || error));
    return json(500, { error: 'server_error' });
  }
}
