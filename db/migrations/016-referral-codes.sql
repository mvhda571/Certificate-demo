-- Do'stlarni taklif qilish uchun shaxsiy promokod (masalan K7M2QX). Do'st uni ro'yxatdan o'tishda yoki
-- onboarding'da kiritadi — cookie/havolaga bog'liq bo'lmagan aniq taklif. Faqat yangi ustun va indeks.
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS referral_code text;

CREATE UNIQUE INDEX IF NOT EXISTS app_users_referral_code_idx ON app_users (referral_code) WHERE referral_code IS NOT NULL;
