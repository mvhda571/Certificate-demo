import { createHash, randomBytes } from 'node:crypto';

const SESSION_DAYS = 14;

export function hashSessionToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function sessionCookieName(request) {
  return process.env.NODE_ENV === 'production' || new URL(request.url).protocol === 'https:'
    ? '__Host-certificate_session'
    : 'certificate_session';
}

export function sessionCookie(request, token, maxAge) {
  const name = sessionCookieName(request);
  const secure = name.startsWith('__Host-') ? '; Secure' : '';
  return `${name}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function hasSessionCookie(request) {
  const name = sessionCookieName(request);
  return (request.headers.get('cookie') || '').split(';').some(part => part.trim().startsWith(`${name}=`));
}

export function readSessionToken(request) {
  const name = sessionCookieName(request);
  const value = (request.headers.get('cookie') || '')
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(`${name}=`));
  return value ? value.slice(name.length + 1) : '';
}

export async function createSession(sql, userId, request, countryCode = null) {
  const token = randomBytes(32).toString('base64url');
  const country = /^[A-Z]{2}$/.test(String(countryCode || '').toUpperCase())
    ? String(countryCode).toUpperCase()
    : null;
  await sql`DELETE FROM app_sessions WHERE created_at < now() - interval '13 months'`;
  await sql`
    INSERT INTO app_sessions (token_hash, user_id, expires_at, country_code)
    VALUES (${hashSessionToken(token)}, ${userId}, now() + (${SESSION_DAYS} * interval '1 day'), ${country})
  `;
  await sql`
    INSERT INTO app_session_visits (session_hash, user_id, visit_day)
    VALUES (
      ${hashSessionToken(token)},
      ${userId},
      (now() AT TIME ZONE 'Asia/Tashkent')::date
    )
    ON CONFLICT (session_hash, visit_day) DO NOTHING
  `;
  return sessionCookie(request, token, SESSION_DAYS * 24 * 60 * 60);
}

export async function findSessionUser(sql, request) {
  const token = readSessionToken(request);
  if (!token || token.length > 100) return null;
  const tokenHash = hashSessionToken(token);
  const [user] = await sql`
    SELECT u.*
    FROM app_sessions s
    JOIN app_users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > now()
      AND s.logged_out_at IS NULL
      AND u.status = 'active'
    LIMIT 1
  `;
  if (user) await sql`UPDATE app_sessions SET last_seen_at = now() WHERE token_hash = ${tokenHash}`;
  return user || null;
}

export async function recordSessionVisit(sql, request, userId) {
  const token = readSessionToken(request);
  if (!token || token.length > 100) return;
  await sql`
    INSERT INTO app_session_visits (session_hash, user_id, visit_day)
    VALUES (
      ${hashSessionToken(token)},
      ${userId},
      (now() AT TIME ZONE 'Asia/Tashkent')::date
    )
    ON CONFLICT (session_hash, visit_day) DO NOTHING
  `;
}

export async function revokeSession(sql, request) {
  const token = readSessionToken(request);
  if (token && token.length <= 100) {
    await sql`
      UPDATE app_sessions
      SET logged_out_at = now(), end_reason = 'logout'
      WHERE token_hash = ${hashSessionToken(token)}
        AND logged_out_at IS NULL
    `;
  }
}
