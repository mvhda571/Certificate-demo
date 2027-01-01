// Brauzer store'larining (testlar, xatolar, kartochkalar) server nusxasi: GET hammasini, PUT bitta kalitni yozadi.
export const USER_STATE_KEYS = new Set(['tests', 'mistakes', 'academy', 'english']);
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
  const rows = await sql`
    SELECT key, data, (extract(epoch FROM updated_at) * 1000000)::bigint::text AS version
    FROM app_user_state WHERE user_id = ${userId}
  `;
  const state = {};
  const versions = {};
  for (const row of rows) if (USER_STATE_KEYS.has(row.key)) { state[row.key] = row.data; versions[row.key] = row.version || ''; }
  return { state, versions };
}

// null — noto'g'ri so'rov; aks holda saqlangan kalit.
export function parseUserStateBody(body) {
  if (!body || typeof body !== 'object' || !USER_STATE_KEYS.has(body.key)) return null;
  const { data } = body;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const text = JSON.stringify(data);
  if (text.length > USER_STATE_MAX_CHARS) return null;
  // base — brauzer o'zgartirgan nusxaning versiyasi ('' — serverda hali yozuv yo'q edi). Eski klientlar yubormaydi.
  const base = typeof body.base === 'string' && /^\d{0,20}$/.test(body.base) ? body.base : null;
  return { key: body.key, text, base };
}

// Faqat server yozadigan holat (Pro mashq progressi): kalit USER_STATE_KEYS da yo'q, brauzer uni o'qiy ham, yoza ham olmaydi.
export async function readServerState(sql, userId, key) {
  await ensureTable(sql);
  const [row] = await sql`SELECT data FROM app_user_state WHERE user_id = ${userId} AND key = ${key}`;
  return row?.data || null;
}

// Joriy savol (cur.id) o'zgarmagan bo'lsagina yozadi: bitta javob ikki marta sanalmaydi. false — boshqa so'rov oldinroq yozgan.
export async function saveServerState(sql, userId, key, previousId, data) {
  await ensureTable(sql);
  const rows = await sql`
    INSERT INTO app_user_state (user_id, key, data, updated_at)
    VALUES (${userId}, ${key}, ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (user_id, key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
    WHERE app_user_state.data->'cur'->>'id' IS NOT DISTINCT FROM ${previousId}::text
    RETURNING key
  `;
  return rows.length > 0;
}

// base berilsa, serverdagi nusxa o'shandan beri o'zgarmagan bo'lsagina yozadi: ikki qurilma bir-birini o'chirib yubormaydi.
// Aks holda { conflict, data, version } — klient birlashtirib, qayta yozadi.
export async function writeUserState(sql, userId, { key, text, base = null }) {
  await ensureTable(sql);
  const rows = await sql`
    INSERT INTO app_user_state (user_id, key, data, updated_at)
    VALUES (${userId}, ${key}, ${text}::jsonb, now())
    ON CONFLICT (user_id, key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
    WHERE ${base}::text IS NULL OR (extract(epoch FROM app_user_state.updated_at) * 1000000)::bigint::text = ${base}::text
    RETURNING (extract(epoch FROM updated_at) * 1000000)::bigint::text AS version
  `;
  if (base !== null && !rows.length) {
    const { state, versions } = await readUserState(sql, userId);
    return { conflict: true, data: state[key] || null, version: versions[key] || '' };
  }
  return { ok: true, version: rows[0]?.version || '' };
}
