-- Tarif cheklovlari: laboratoriya urinishlari hisobi va oldin to'lagan o'quvchilarning eski imkoniyatlari.
CREATE TABLE IF NOT EXISTS app_lab_usage (
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  lab_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('trial', 'paid')),
  used integer NOT NULL DEFAULT 1 CHECK (used > 0),
  period_end timestamptz NOT NULL,
  counted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lab_id)
);

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS legacy_until timestamptz;

CREATE TABLE IF NOT EXISTS app_one_time_updates (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());

-- Migratsiyalar har safar qayta ishlaydi. Belgi tufayli bu qadam faqat birinchi marta bajariladi: keyin to'laganlar eski imkoniyat olmaydi.
WITH first_run AS (
  INSERT INTO app_one_time_updates (name) VALUES ('028-legacy-until') ON CONFLICT (name) DO NOTHING RETURNING name
)
UPDATE app_users SET legacy_until = premium_until
WHERE premium_until > now() AND EXISTS (SELECT 1 FROM first_run);
