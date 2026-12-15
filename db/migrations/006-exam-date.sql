ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS exam_date date;
