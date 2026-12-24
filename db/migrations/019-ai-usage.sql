-- AI Tutor va ovoz->matn kunlik limiti: Upstash/xotira o'rniga Postgres (server/tutor/quota.mjs).
CREATE TABLE IF NOT EXISTS app_ai_usage (
  student_id text NOT NULL,
  day date NOT NULL,
  kind text NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (student_id, day, kind)
);
