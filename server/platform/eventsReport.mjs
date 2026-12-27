// events.mjs'dan alohida: bot va admin panel hisobot uchun og'ir zod'ni yuklamasin.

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
