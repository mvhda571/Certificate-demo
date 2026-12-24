-- Parolni Telegram orqali tiklash kodlari (faqat hash saqlanadi).
CREATE TABLE IF NOT EXISTS app_password_resets (
  user_id text PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  code_hash char(64) NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL
);
