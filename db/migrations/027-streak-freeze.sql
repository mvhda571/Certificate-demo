-- Streak muzlatish: o'tkazib yuborilgan, lekin streak'ni uzmagan kun.
-- Server buni o'zi ham IF NOT EXISTS bilan qo'shadi (server/platform/awards.mjs).
ALTER TABLE app_study_days ADD COLUMN IF NOT EXISTS frozen boolean NOT NULL DEFAULT false;
