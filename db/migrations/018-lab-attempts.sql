-- Kimyo laboratoriyasi urinishlari: server harakatlarni qayta o'ynab bergan yulduzlar va xatolar (faqat qo'shiladi).
-- Server birinchi so'rovda ham shu jadvalni IF NOT EXISTS bilan yaratadi (server/platform/lab.mjs).
CREATE TABLE IF NOT EXISTS app_lab_attempts (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  experiment_id text NOT NULL,
  stars integer NOT NULL CHECK (stars BETWEEN 0 AND 3),
  completed boolean NOT NULL,
  mistakes jsonb NOT NULL DEFAULT '[]'::jsonb,
  actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  duration_sec integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_id)
);
CREATE INDEX IF NOT EXISTS app_lab_attempts_user_idx ON app_lab_attempts (user_id, experiment_id, created_at DESC);
