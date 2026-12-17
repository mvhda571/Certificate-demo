-- Testlarni serverda baholash. O'quvchi testni boshlaganda server savollarni o'zi tanlaydi va to'g'ri javoblar
-- kalitini shu jadvalda saqlaydi; brauzerga faqat savol va variantlar ketadi. O'quvchi javoblarni yuborgach,
-- server foiz va XP'ni o'zi hisoblaydi. Bitta sessiya faqat bir marta topshiriladi.
CREATE TABLE IF NOT EXISTS app_test_sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  test_id text NOT NULL,
  kind text NOT NULL DEFAULT 'mock',
  title text NOT NULL DEFAULT '',
  answer_key jsonb NOT NULL,
  question_count integer NOT NULL CHECK (question_count > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  submitted_at timestamptz,
  answers jsonb,
  correct_count integer CHECK (correct_count >= 0),
  percent integer CHECK (percent BETWEEN 0 AND 100)
);

CREATE INDEX IF NOT EXISTS app_test_sessions_user_idx
  ON app_test_sessions (user_id, created_at DESC);

-- Topshirilmay muddati o'tgan sessiyalarni tozalash uchun.
CREATE INDEX IF NOT EXISTS app_test_sessions_expiry_idx
  ON app_test_sessions (expires_at)
  WHERE submitted_at IS NULL;
