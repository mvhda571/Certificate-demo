ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

ALTER TABLE app_xp_events
  ADD COLUMN IF NOT EXISTS subject_id text,
  ADD COLUMN IF NOT EXISTS lesson_id text,
  ADD COLUMN IF NOT EXISTS lesson_title text;

CREATE INDEX IF NOT EXISTS app_xp_events_user_created_idx
  ON app_xp_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS app_sessions_user_seen_idx
  ON app_sessions (user_id, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS app_feedback (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('technical', 'content', 'suggestion', 'other')),
  message text NOT NULL CHECK (char_length(message) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  handled_by text REFERENCES app_users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS app_feedback_status_created_idx
  ON app_feedback (status, created_at DESC);

CREATE INDEX IF NOT EXISTS app_feedback_user_created_idx
  ON app_feedback (user_id, created_at DESC);
