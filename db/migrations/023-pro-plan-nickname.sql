-- Pro tarif (alohida muddat) va reytingdagi nik. Server bularni o'zi ham IF NOT EXISTS bilan qo'shadi (server/platform/userColumns.mjs).
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS nickname text, ADD COLUMN IF NOT EXISTS pro_until timestamptz;
ALTER TABLE premium_requests ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'standard';
CREATE UNIQUE INDEX IF NOT EXISTS app_users_nickname_unique ON app_users (lower(nickname));
