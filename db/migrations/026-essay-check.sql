-- Essening AI tekshiruvi natijasi. Server o'zi ham qo'shadi (testSessions.mjs).
ALTER TABLE app_test_sessions ADD COLUMN IF NOT EXISTS essay_check jsonb;
