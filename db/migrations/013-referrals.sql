-- "Do'stingni taklif qil": har bir o'quvchida shaxsiy taklif kodi. Do'sti shu kod bilan ro'yxatdan o'tib
-- birinchi darsini tugatsa, ikkalasiga ham bonus kunlar beriladi (server/platform/referrals.mjs).
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS referral_code text;

CREATE UNIQUE INDEX IF NOT EXISTS app_users_referral_code_idx
  ON app_users (referral_code)
  WHERE referral_code IS NOT NULL;

-- Sinov tugagan bo'lsa ham bonus kunlar ishlashi uchun alohida muddat (access.mjs buni ham hisobga oladi).
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS bonus_access_until timestamptz;

-- Har bir o'quvchini faqat bitta odam taklif qilgan bo'lishi mumkin (referred_id PRIMARY KEY).
CREATE TABLE IF NOT EXISTS app_referrals (
  referred_id text PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  referrer_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  rewarded_at timestamptz,
  referrer_rewarded boolean NOT NULL DEFAULT false,
  CHECK (referred_id <> referrer_id)
);

CREATE INDEX IF NOT EXISTS app_referrals_referrer_idx
  ON app_referrals (referrer_id, created_at DESC);
