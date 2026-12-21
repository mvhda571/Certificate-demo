-- O'quvchining brauzerdagi o'quv holati (test natijalari, xatolar daftari, kartochkalar) — har akkauntga alohida.
-- Server birinchi so'rovda ham shu jadvalni IF NOT EXISTS bilan yaratadi (server/platform/userState.mjs).
CREATE TABLE IF NOT EXISTS app_user_state (
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  key text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
