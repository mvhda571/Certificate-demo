-- Ikki qismli imtihon (kimyo, biologiya): 1-qism javoblari qulflanadi. Server o'zi ham qo'shadi (testSessions.mjs).
ALTER TABLE app_test_sessions ADD COLUMN IF NOT EXISTS part_answers jsonb;
