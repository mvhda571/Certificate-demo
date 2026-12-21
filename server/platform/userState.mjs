// Brauzer store'larining (testlar, xatolar, kartochkalar) server nusxasi: GET hammasini, PUT bitta kalitni yozadi.
export const USER_STATE_KEYS = new Set(['tests', 'mistakes', 'academy']);
export const USER_STATE_MAX_CHARS = 400_000;

let tableReady = null;
// Migratsiya qo'llanmagan bo'lsa ham ishlashi uchun jadval bir marta (har cold start'da) tekshiriladi.
function ensureTable(sql) {
  tableReady ??= (async () => sql`
    CREATE TABLE IF NOT EXISTS app_user_state (
      user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      key text NOT NULL,
      data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, key)
    )
  `)().catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

export async function readUserState(sql, userId) {
  await ensureTable(sql);
  const rows = await sql`SELECT key, data, updated_at FROM app_user_state WHERE user_id = ${userId}`;
  const state = {};
  for (const row of rows) if (USER_STATE_KEYS.has(row.key)) state[row.key] = row.data;
  return { state };
}

// null — noto'g'ri so'rov; aks holda saqlangan kalit.
export function parseUserStateBody(body) {
  if (!body || typeof body !== 'object' || !USER_STATE_KEYS.has(body.key)) return null;
  const { data } = body;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const text = JSON.stringify(data);
  if (text.length > USER_STATE_MAX_CHARS) return null;
  return { key: body.key, text };
}

export async function writeUserState(sql, userId, { key, text }) {
  await ensureTable(sql);
  await sql`
    INSERT INTO app_user_state (user_id, key, data, updated_at)
    VALUES (${userId}, ${key}, ${text}::jsonb, now())
    ON CONFLICT (user_id, key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
  `;
  return { ok: true };
}
