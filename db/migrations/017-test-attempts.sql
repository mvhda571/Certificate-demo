-- Har bir test urinishi alohida qator (faqat qo'shiladi, ustidan yozilmaydi): natija, javoblar va xatolar.
-- Server birinchi so'rovda ham shu jadvalni IF NOT EXISTS bilan yaratadi (server/platform/attempts.mjs).
CREATE TABLE IF NOT EXISTS app_test_attempts (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  test_id text NOT NULL,
  kind text NOT NULL,
  topic_id text,
  title text NOT NULL DEFAULT '',
  score integer NOT NULL,
  total integer,
  percent integer NOT NULL CHECK (percent BETWEEN 0 AND 100),
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  mistakes jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS app_test_attempts_user_created_idx ON app_test_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS app_test_attempts_topic_idx ON app_test_attempts (user_id, test_id, topic_id);
