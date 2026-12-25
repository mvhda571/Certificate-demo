// Pro tarif va reyting niki ustunlari (migratsiya 023). Production'ga migratsiya qo'llanmagan bo'lsa, server birinchi
// kerak bo'lganda o'zi qo'shadi. Avval katalogdan tekshiriladi: ustunlar bor bo'lsa ALTER (jadval qulfi) umuman ishlamaydi.
let ready = null;

export function ensureUserColumns(sql) {
  ready ??= (async () => {
    const [found] = await sql`
      SELECT count(*)::int AS count FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND ((table_name = 'app_users' AND column_name IN ('nickname', 'pro_until'))
          OR (table_name = 'premium_requests' AND column_name = 'plan'))
    `;
    if (found?.count !== 3) {
      await sql`ALTER TABLE app_users ADD COLUMN IF NOT EXISTS nickname text, ADD COLUMN IF NOT EXISTS pro_until timestamptz`;
      await sql`ALTER TABLE premium_requests ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'standard'`;
    }
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS app_users_nickname_unique ON app_users (lower(nickname))`;
  })().catch((error) => { ready = null; throw error; });
  return ready;
}
