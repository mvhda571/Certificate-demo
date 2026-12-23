import { neon } from '@neondatabase/serverless';

// Darslik PDF'lari (/textbooks/*) faqat saytga kirgan foydalanuvchiga beriladi.
// Edge'da ishlaydi: tekshiruvdan keyin context.next() statik faylni o'zi uzatadi (47 MB'lik PDF ham funksiya limitiga tushmaydi).
// Sessiya qoidasi server/platform/session.mjs (findSessionUser) bilan bir xil.

const cookieName = (request) => (new URL(request.url).protocol === 'https:' ? '__Host-certificate_session' : 'certificate_session');

export function readSessionToken(request) {
  const name = `${cookieName(request)}=`;
  const part = (request.headers.get('cookie') || '').split(';').map((item) => item.trim()).find((item) => item.startsWith(name));
  return part ? part.slice(name.length) : '';
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const deny = (status, message) => new Response(message, {
  status,
  headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function textbookGate(request, context, sql) {
  const token = readSessionToken(request);
  if (!token || token.length > 100) return deny(401, 'Darslikni ochish uchun saytga kiring.');
  if (!sql) return deny(503, 'Darslik vaqtincha ochilmaydi.');
  let rows;
  try {
    rows = await sql`
      SELECT 1 FROM app_sessions s
      JOIN app_users u ON u.id = s.user_id
      WHERE s.token_hash = ${await sha256Hex(token)}
        AND s.expires_at > now()
        AND s.logged_out_at IS NULL
        AND u.status = 'active'
      LIMIT 1
    `;
  } catch {
    return deny(503, 'Darslik vaqtincha ochilmaydi.');
  }
  if (!rows.length) return deny(401, 'Darslikni ochish uchun saytga kiring.');
  const response = await context.next();
  // Umumiy CDN keshiga tushmasin: har so'rov sessiya bilan tekshiriladi.
  response.headers.set('Cache-Control', 'private, max-age=3600');
  return response;
}

let client;

export default async (request, context) => {
  const url = globalThis.Netlify?.env.get('DATABASE_URL')?.trim();
  if (url) client ||= neon(url);
  return textbookGate(request, context, url ? client : null);
};

export const config = { path: '/textbooks/*' };
