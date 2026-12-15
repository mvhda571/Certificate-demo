-- Bepul sinov davri: har bir o'quvchiga trial_started_at dan 10 kun. Mavjud akkauntlar uchun sinov shu
-- migratsiya qo'llangan paytdan boshlanadi (DEFAULT now()), shuning uchun hech kim birdaniga bloklanmaydi.
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz NOT NULL DEFAULT now();

-- Profil rasmi: o'quvchi yuklagan rasm (brauzerda 256px JPEG ga siqiladi) bazada base64 ko'rinishida.
-- photo_url shu holda /api/avatar?u=<id>&v=<vaqt> ga ishora qiladi.
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS avatar_base64 text;

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS avatar_mime text;

-- Admin o'quvchi xabariga javob yozadi, o'quvchi uni "Adminga yozish" sahifasida ko'radi.
ALTER TABLE app_feedback
  ADD COLUMN IF NOT EXISTS admin_reply text;

ALTER TABLE app_feedback
  ADD COLUMN IF NOT EXISTS replied_at timestamptz;

-- Onboarding: o'quvchiga platformadan eng ko'p nima kerak va bizni qayerdan bilgani (mahsulotni yaxshilash uchun).
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS platform_goals text[] NOT NULL DEFAULT '{}';

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS referral_source text;
