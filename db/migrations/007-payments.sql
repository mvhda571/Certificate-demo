ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS premium_until timestamptz;

-- Click va Payme to'lov tizimlaridan keladigan webhook so'rovlarini qayd etadi.
-- Har bir provayderning o'z tranzaksiya id'si (external_id) bo'yicha bitta qator — qayta kelgan
-- webhook so'rovlari (retry) shu orqali idempotent ishlanadi.
CREATE TABLE IF NOT EXISTS payment_transactions (
  id text PRIMARY KEY,
  provider text NOT NULL CHECK (provider IN ('click', 'payme')),
  external_id text NOT NULL,
  user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  amount_tiyin bigint NOT NULL CHECK (amount_tiyin > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  cancelled_at timestamptz,
  UNIQUE (provider, external_id)
);

CREATE INDEX IF NOT EXISTS payment_transactions_user_idx
  ON payment_transactions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS app_users_premium_until_idx
  ON app_users (premium_until) WHERE premium_until IS NOT NULL;
