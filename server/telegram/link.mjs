import { DatabaseUnavailableError, getDatabase } from '../platform/db.mjs';
import { findSessionUser } from '../platform/session.mjs';
import { isSameOrigin } from '../tutor/http.mjs';
import { createLinkCode, unlinkUser } from './store.mjs';
import { botUsername, redact } from './util.mjs';
import { referralInfo } from '../platform/referral.mjs';

// Saytdagi Profil → "Telegram botni ulash": GET holat, POST bir martalik havola, DELETE uzish.
function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function handle(request) {
  const method = request.method.toUpperCase();
  if (!['GET', 'POST', 'DELETE'].includes(method)) return json(405, { error: 'method_not_allowed' });
  if (method !== 'GET' && !isSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });

  const sql = getDatabase();
  const user = await findSessionUser(sql, request);
  if (!user) return json(401, { error: 'unauthenticated' });

  if (method === 'GET') {
    const [row] = await sql`SELECT linked_at, blocked FROM telegram_accounts WHERE user_id = ${user.id}`;
    return json(200, { linked: Boolean(row), linkedAt: row?.linked_at || null, blocked: Boolean(row?.blocked), botUsername: botUsername() || null, referral: await referralInfo(sql, user.id) });
  }
  if (method === 'DELETE') {
    await unlinkUser(sql, user.id);
    return json(200, { linked: false });
  }
  if (!botUsername()) return json(503, { error: 'telegram_not_configured' });
  const { code, expiresAt } = await createLinkCode(sql, user.id);
  return json(201, { url: `https://t.me/${botUsername()}?start=${code}`, expiresAt });
}

export async function handleTelegramLinkRequest(request) {
  try {
    return await handle(request);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[telegram-link] Request failed:', redact(error?.message || error));
    return json(500, { error: 'internal_error' });
  }
}
