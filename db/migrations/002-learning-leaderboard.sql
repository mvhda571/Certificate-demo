ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  ADD COLUMN IF NOT EXISTS xp_today integer NOT NULL DEFAULT 0 CHECK (xp_today >= 0),
  ADD COLUMN IF NOT EXISTS xp_day date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Tashkent')::date),
  ADD COLUMN IF NOT EXISTS streak integer NOT NULL DEFAULT 0 CHECK (streak >= 0),
  ADD COLUMN IF NOT EXISTS last_study_date date;

CREATE TABLE IF NOT EXISTS app_xp_events (
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  event_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('lesson', 'test')),
  xp integer NOT NULL CHECK (xp >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id)
);

CREATE INDEX IF NOT EXISTS app_users_leaderboard_idx
  ON app_users (xp DESC, streak DESC)
  WHERE status = 'active' AND role = 'student';
