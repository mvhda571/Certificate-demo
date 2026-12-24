-- Email tasdiqlash kodlari (faqat hash saqlanadi).
CREATE TABLE IF NOT EXISTS app_email_codes (
  user_id text PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  code_hash char(64) NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  sent_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  skipped boolean NOT NULL DEFAULT false
);
