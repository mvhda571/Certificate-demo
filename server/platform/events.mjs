import { z } from 'zod';
import { createRateLimiter, getClientIp, isSameOrigin } from '../tutor/http.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { ensureEventsTable } from './eventsReport.mjs';

// Birinchi tomon analitika va xato monitoringi: sahifa ko'rishlari va brauzer xatolari.
// Shaxsiy ma'lumot saqlanmaydi: IP, foydalanuvchi id'si, query/hash yozilmaydi; id'ga o'xshash yo'l qismlari ":id" bo'ladi.

const MAX_BODY = 16_384;
const overLimit = createRateLimiter({ windowMs: 60_000, limit: 30 });

const eventSchema = z.object({
  kind: z.enum(['page', 'error']),
  path: z.string().max(300),
  message: z.string().max(500).optional(),
  stack: z.string().max(4000).optional(),
  release: z.string().max(40).optional(),
});
const bodySchema = z.object({ events: z.array(eventSchema).min(1).max(20) });

export function normalizePath(path) {
  const clean = String(path || '/').split(/[?#]/)[0].slice(0, 200) || '/';
  return clean
    .split('/')
    .map((part) => (/^[\da-f]{8}-[\da-f-]{27,}$/i.test(part) || /^\d{5,}$/.test(part) ? ':id' : part))
    .join('/');
}

const json = (status, payload) => new Response(JSON.stringify(payload), {
  status,
  headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' },
});

export async function handleEventsRequest(request, { sql: injected } = {}) {
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!isSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  if (overLimit(getClientIp(request))) return json(429, { error: 'rate_limited' });
  const text = await request.text();
  if (text.length > MAX_BODY) return json(413, { error: 'request_too_large' });
  let parsed;
  try { parsed = bodySchema.safeParse(JSON.parse(text)); } catch { return json(400, { error: 'invalid_json' }); }
  if (!parsed.success) return json(400, { error: 'invalid_input' });
  let sql;
  try { sql = injected || getDatabase(); } catch (error) {
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'database_unavailable' });
    throw error;
  }
  await ensureEventsTable(sql);
  for (const event of parsed.data.events) {
    await sql`
      INSERT INTO app_client_events (kind, path, message, stack, release)
      VALUES (${event.kind}, ${normalizePath(event.path)}, ${event.message || ''}, ${event.stack || ''}, ${event.release || ''})
    `;
  }
  // Saqlash muddati: 90 kun (tozalash vaqti-vaqti bilan, har so'rovda emas).
  if (Math.random() < 0.02) await sql`DELETE FROM app_client_events WHERE created_at < now() - interval '90 days'`;
  return json(202, { ok: true });
}
