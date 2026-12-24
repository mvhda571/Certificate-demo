-- Birinchi tomon analitika va xato monitoringi (server/platform/events.mjs). Shaxsiy ma'lumot saqlanmaydi.
CREATE TABLE IF NOT EXISTS app_client_events (
  id bigserial PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('page', 'error')),
  path text NOT NULL,
  message text NOT NULL DEFAULT '',
  stack text NOT NULL DEFAULT '',
  release text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_client_events_kind_time ON app_client_events (kind, created_at DESC);
