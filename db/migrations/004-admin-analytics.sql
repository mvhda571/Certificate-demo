ALTER TABLE app_sessions
  ADD COLUMN IF NOT EXISTS country_code char(2),
  ADD COLUMN IF NOT EXISTS logged_out_at timestamptz,
  ADD COLUMN IF NOT EXISTS end_reason text CHECK (end_reason IN ('logout', 'password_change'));

CREATE INDEX IF NOT EXISTS app_sessions_created_at_idx
  ON app_sessions (created_at DESC);

CREATE INDEX IF NOT EXISTS app_sessions_logged_out_at_idx
  ON app_sessions (logged_out_at DESC)
  WHERE logged_out_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS app_session_visits (
  session_hash char(64) NOT NULL REFERENCES app_sessions(token_hash) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  visit_day date NOT NULL,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_hash, visit_day)
);

CREATE INDEX IF NOT EXISTS app_session_visits_seen_user_idx
  ON app_session_visits (first_seen_at DESC, user_id);
