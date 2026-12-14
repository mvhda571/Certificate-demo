-- Google bilan bog'langan lokal akkauntning eski sessiyalari 'google_link' sababi bilan yopiladi.
-- Faqat CHECK cheklovini kengaytiradi (eski qiymatlar ham ruxsat etilgan qoladi), ma'lumot o'zgarmaydi.
ALTER TABLE app_sessions DROP CONSTRAINT IF EXISTS app_sessions_end_reason_check;

ALTER TABLE app_sessions
  ADD CONSTRAINT app_sessions_end_reason_check
  CHECK (end_reason IN ('logout', 'password_change', 'google_link'));

-- Kunlik test XP limitini tez hisoblash uchun.
CREATE INDEX IF NOT EXISTS app_xp_events_user_type_created_idx
  ON app_xp_events (user_id, event_type, created_at DESC);
