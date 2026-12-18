-- Telegram bot: akkaunt ulash, suhbat holati, bot testlari va avtomatik xabarlar.
-- Faqat yangi jadvallar qo'shiladi, mavjud ma'lumot o'zgarmaydi.

CREATE TABLE IF NOT EXISTS telegram_accounts (
  chat_id bigint PRIMARY KEY,
  user_id text NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
  language text NOT NULL DEFAULT 'uz' CHECK (language IN ('uz', 'ru', 'en')),
  reminder_hour smallint NOT NULL DEFAULT 19 CHECK (reminder_hour IN (8, 14, 19, 21)),
  reminder_enabled boolean NOT NULL DEFAULT true,
  blocked boolean NOT NULL DEFAULT false,
  linked_at timestamptz NOT NULL DEFAULT now()
);

-- Profil sahifasidagi "Telegram botni ulash" tugmasi yaratadigan bir martalik kod (bazada faqat sha256 hash'i).
CREATE TABLE IF NOT EXISTS telegram_link_codes (
  code_hash char(64) PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS telegram_link_codes_user_idx
  ON telegram_link_codes (user_id, created_at DESC);

-- Suhbat holati (test savoli raqami, chek kutilyapti va h.k.): serverless xotira chaqiruvlar orasida saqlanmaydi.
CREATE TABLE IF NOT EXISTS telegram_sessions (
  chat_id bigint PRIMARY KEY,
  state text NOT NULL DEFAULT 'idle',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Chatda tanlangan til (akkaunt ulanmagan bo'lsa ham saqlanadi).
ALTER TABLE telegram_sessions ADD COLUMN IF NOT EXISTS language text CHECK (language IN ('uz', 'ru', 'en'));

CREATE TABLE IF NOT EXISTS telegram_quiz_answers (
  id bigserial PRIMARY KEY,
  chat_id bigint NOT NULL,
  user_id text REFERENCES app_users(id) ON DELETE CASCADE,
  question_id text NOT NULL,
  subject text NOT NULL,
  mode text NOT NULL DEFAULT 'quiz' CHECK (mode IN ('quiz', 'daily', 'mistakes')),
  is_correct boolean NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS telegram_quiz_answers_chat_idx
  ON telegram_quiz_answers (chat_id, question_id, answered_at DESC);

CREATE INDEX IF NOT EXISTS telegram_quiz_answers_user_idx
  ON telegram_quiz_answers (user_id, answered_at DESC);

-- Telegram bitta update'ni qayta yuborishi mumkin: update_id bir marta ishlanadi, eskilari tozalanadi.
CREATE TABLE IF NOT EXISTS telegram_updates (
  update_id bigint PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS telegram_updates_received_idx
  ON telegram_updates (received_at);

-- Bitta avtomatik xabar bir o'quvchiga bir kunda ikki marta ketmasligi uchun.
CREATE TABLE IF NOT EXISTS telegram_notifications (
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  day date NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, day)
);
