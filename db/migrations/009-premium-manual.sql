-- Pro obunani karta orqali to'lash: admin boshqaradigan kartalar va o'quvchi yuborgan chek so'rovlari.
CREATE TABLE IF NOT EXISTS payment_cards (
  id text PRIMARY KEY,
  card_number text NOT NULL,
  holder_name text NOT NULL,
  bank text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS premium_requests (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  card_id text REFERENCES payment_cards(id) ON DELETE SET NULL,
  card_snapshot text NOT NULL,
  amount_som integer NOT NULL CHECK (amount_som > 0),
  receipt_mime text NOT NULL CHECK (receipt_mime IN ('image/jpeg', 'image/png', 'image/webp')),
  receipt_base64 text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note text NOT NULL DEFAULT '',
  reviewed_by text REFERENCES app_users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Har bir o'quvchida bir vaqtda faqat bitta kutilayotgan so'rov bo'lishi mumkin.
CREATE UNIQUE INDEX IF NOT EXISTS premium_requests_one_pending
  ON premium_requests (user_id) WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS premium_requests_status_idx
  ON premium_requests (status, created_at DESC);

-- Qo'lda tasdiqlangan to'lovlar payment_transactions'ga 'manual' sifatida yoziladi (daromad statistikasi uchun).
ALTER TABLE payment_transactions DROP CONSTRAINT IF EXISTS payment_transactions_provider_check;

ALTER TABLE payment_transactions
  ADD CONSTRAINT payment_transactions_provider_check
  CHECK (provider IN ('click', 'payme', 'demo', 'manual'));
