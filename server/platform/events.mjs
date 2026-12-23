import { z } from 'zod';
import { createRateLimiter, getClientIp, isSameOrigin } from '../tutor/http.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';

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

let tableReady = null;
export function ensureEventsTable(sql) {
  tableReady ??= sql`
    CREATE TABLE IF NOT EXISTS app_client_events (
      id bigserial PRIMARY KEY,
      kind text NOT NULL CHECK (kind IN ('page', 'error')),
      path text NOT NULL,
      message text NOT NULL DEFAULT '',
      stack text NOT NULL DEFAULT '',
      release text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `.then(() => sql`CREATE INDEX IF NOT EXISTS app_client_events_kind_time ON app_client_events (kind, created_at DESC)`)
    .catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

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

// Admin: oxirgi 7 kun — eng ko'p ochilgan sahifalar va guruhlangan xatolar.
export async function getEventsReport(sql) {
  await ensureEventsTable(sql);
  const pages = await sql`
    SELECT path, count(*)::int AS views
    FROM app_client_events
    WHERE kind = 'page' AND created_at > now() - interval '7 days'
    GROUP BY path ORDER BY views DESC LIMIT 20
  `;
  const errors = await sql`
    SELECT message, min(path) AS path, count(*)::int AS count, max(created_at) AS "lastSeen",
      (array_agg(stack ORDER BY created_at DESC))[1] AS stack, (array_agg(release ORDER BY created_at DESC))[1] AS release
    FROM app_client_events
    WHERE kind = 'error' AND created_at > now() - interval '7 days'
    GROUP BY message ORDER BY count DESC, "lastSeen" DESC LIMIT 30
  `;
  const [totals] = await sql`
    SELECT count(*) FILTER (WHERE kind = 'page')::int AS views, count(*) FILTER (WHERE kind = 'error')::int AS errors
    FROM app_client_events WHERE created_at > now() - interval '7 days'
  `;
  return { totals, pages, errors };
}
