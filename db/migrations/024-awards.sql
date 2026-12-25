-- Nishon: kunlik to'g'ri javoblar (streak), haftalik g'oliblar va o'quvchi mukofotlari.
-- Server bularni o'zi ham IF NOT EXISTS bilan yaratadi (server/platform/awards.mjs).
CREATE TABLE IF NOT EXISTS app_study_days (
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  day date NOT NULL,
  correct integer NOT NULL DEFAULT 0 CHECK (correct >= 0),
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS app_week_ranks (
  week date NOT NULL,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  place integer NOT NULL,
  xp integer NOT NULL,
  PRIMARY KEY (week, user_id)
);
CREATE TABLE IF NOT EXISTS app_user_awards (
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  award text NOT NULL,
  earned_at timestamptz NOT NULL DEFAULT now(),
  seen_at timestamptz,
  PRIMARY KEY (user_id, award)
);
CREATE INDEX IF NOT EXISTS app_xp_events_created_idx ON app_xp_events (created_at);
