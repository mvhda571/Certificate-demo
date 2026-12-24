-- Server test sessiyalari (savollar javobi bilan faqat serverda), urinish manbasi va savollar tekshiruvi.
-- Server bularni o'zi ham IF NOT EXISTS bilan yaratadi; bu fayl production'ga oldindan qo'llash uchun.
CREATE TABLE IF NOT EXISTS app_test_sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  test_id text NOT NULL,
  kind text NOT NULL,
  topic_id text,
  title text NOT NULL DEFAULT '',
  questions jsonb NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  deadline_at timestamptz NOT NULL,
  submitted_at timestamptz,
  result jsonb
);
CREATE INDEX IF NOT EXISTS app_test_sessions_user_idx ON app_test_sessions (user_id, started_at DESC);

ALTER TABLE app_test_attempts ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'client';

CREATE TABLE IF NOT EXISTS question_reviews (
  question_id text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('approved', 'needs_review', 'rejected')),
  note text NOT NULL DEFAULT '',
  reviewer_id text REFERENCES app_users(id) ON DELETE SET NULL,
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
