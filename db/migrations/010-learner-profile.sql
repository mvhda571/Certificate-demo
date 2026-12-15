-- Onboarding: o'quvchi kim (sinf/abituriyent/talaba) va qaysi fanlarga tayyorlanayotgani.
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS learner_stage text;

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS focus_subjects text[] NOT NULL DEFAULT '{}';
