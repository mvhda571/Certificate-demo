-- Bot statistikasi (/start bosganlar, spam) va do'stlarni taklif qilish. Faqat yangi jadval va ustunlar qo'shiladi.

CREATE TABLE IF NOT EXISTS telegram_chats (
  chat_id bigint PRIMARY KEY,
  username text,
  referred_by text REFERENCES app_users(id) ON DELETE SET NULL,
  referred_at timestamptz,
  spam_count integer NOT NULL DEFAULT 0,
  last_spam_at timestamptz,
  first_seen_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS referred_by text REFERENCES app_users(id) ON DELETE SET NULL;

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS referral_rewarded_at timestamptz;

CREATE INDEX IF NOT EXISTS app_users_referred_by_idx ON app_users (referred_by) WHERE referred_by IS NOT NULL;
