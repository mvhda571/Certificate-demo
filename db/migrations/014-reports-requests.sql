-- Savoldagi xato haqida xabarlar va AI Tutor'ning yomon javoblari (source = 'question' | 'tutor').
CREATE TABLE IF NOT EXISTS question_reports (
  id text PRIMARY KEY,
  user_id text REFERENCES app_users(id) ON DELETE SET NULL,
  source text NOT NULL CHECK (source IN ('question', 'tutor')),
  question_id text NOT NULL,
  message text NOT NULL DEFAULT '',
  context text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS question_reports_created_idx ON question_reports (created_at DESC);

-- Landing'dagi "Fan so'rash" formasi (login shart emas).
CREATE TABLE IF NOT EXISTS subject_requests (
  id text PRIMARY KEY,
  user_id text REFERENCES app_users(id) ON DELETE SET NULL,
  subject text NOT NULL,
  contact text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subject_requests_created_idx ON subject_requests (created_at DESC);
