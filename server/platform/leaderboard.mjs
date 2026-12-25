import { createHash } from 'node:crypto';
import rewardCatalog from './rewardCatalog.json' with { type: 'json' };

// Ochiq reytingda haqiqiy ism va rasm ko'rinmaydi: o'quvchi o'zi tanlagan nik, bo'lmasa standart taxallus.
// SQL va JS varianti bir xil natija beradi.
export const DEFAULT_NICKNAME_SQL = `'O‘quvchi-' || upper(substr(md5(id::text), 1, 5))`;
export const PUBLIC_NICKNAME_SQL = `COALESCE(nickname, ${DEFAULT_NICKNAME_SQL})`;
export const publicNickname = (id) => `O‘quvchi-${createHash('md5').update(String(id)).digest('hex').slice(0, 5).toUpperCase()}`;

// Nik: 3–20 belgi (harf, raqam, bo'shliq, _ - '). Bo'sh qiymat standart taxallusga qaytaradi (null).
// Saytni bolalar ishlatadi: telefon raqami, havola, rasmiy ko'rinadigan va qo'pol niklar qabul qilinmaydi.
const NICKNAME_PATTERN = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} _'‘’-]{1,18})[\p{L}\p{N}_‘’']$/u;
const BLOCKED_NICKNAMES = /admin|moderator|administrator|админ|модератор|certificate|^o[‘’'`ʻ]?quvchi[ _-]|https?|www|t[ _-]?me|fuck|shit|bitch|porn|порно|сука|бляд|хуй|пизд|ебан|jalab|джалаб|qotoq|қўтоқ|sikaman|dalba|долбо/iu;
export function parseNickname(raw) {
  const value = String(raw ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!value) return { nickname: null };
  if (!NICKNAME_PATTERN.test(value) || value.replace(/\D/g, '').length > 6) return { error: 'invalid_nickname' };
  if (BLOCKED_NICKNAMES.test(value)) return { error: 'nickname_not_allowed' };
  return { nickname: value };
}

const DAILY_XP_LIMIT = 3000;
// Testlardan bir kunda olinadigan XP chegarasi (Toshkent kuni).
export const DAILY_TEST_XP_LIMIT = 1000;
// XP faqat to'g'ri javob uchun: sayt testlari va Telegram kunlik testida bir xil qiymat.
export const XP_PER_CORRECT = 10;
const LESSON_ID_PATTERN = /^[a-zA-Z0-9._-]{1,100}$/;

// Katalog `scripts/build-reward-catalog.mjs` bilan frontend ma'lumotlaridan yaratiladi.
const catalogLessons = new Map(Object.entries(rewardCatalog.lessons).map(([key, ids]) => [key, new Set(ids)]));

export const isKnownLesson = (subjectId, lessonId) => Boolean(catalogLessons.get(subjectId)?.has(String(lessonId)));

export class DailyXpLimitError extends Error {
  constructor() {
    super('Daily XP limit reached');
    this.name = 'DailyXpLimitError';
  }
}

// Brauzer yuborgan qiymatlardan faqat haqiqiy dars/test id'lari qabul qilinadi; eventId server tomonda yasaladi,
// shuning uchun bitta dars yoki test uchun XP faqat bir marta beriladi.
export function parseXpReward(body) {
  if (!body || typeof body !== 'object') return null;
  if (body.type === 'study') return { type: 'study', xp: 0 };

  if (body.type === 'lesson') {
    const subjectId = String(body.subjectId ?? '');
    const lessonId = String(body.lessonId ?? '');
    const lessonTitle = String(body.lessonTitle || '').trim();
    if (!LESSON_ID_PATTERN.test(subjectId) || !LESSON_ID_PATTERN.test(lessonId) || lessonTitle.length > 160) return null;
    if (!isKnownLesson(subjectId, lessonId)) return null;
    return {
      eventId: `lesson:${subjectId}:${lessonId}`,
      type: 'lesson',
      // XP faqat to'g'ri javoblar uchun: dars yakunlash progress va streak sifatida yoziladi, XP bermaydi.
      xp: 0,
      subjectId,
      lessonId,
      lessonTitle: lessonTitle || null,
    };
  }

  // Test XP'si brauzerdan qabul qilinmaydi: uni faqat server test sessiyasi (testSessions.mjs) beradi.
  return null;
}

export async function awardXp(sql, userId, reward) {
  if (reward.type === 'study') {
    const [user] = await sql`
      UPDATE app_users
      SET streak = CASE
            WHEN last_study_date IS DISTINCT FROM (now() AT TIME ZONE 'Asia/Tashkent')::date
            THEN CASE
              WHEN last_study_date = (now() AT TIME ZONE 'Asia/Tashkent')::date - 1 THEN streak + 1
              ELSE 1
            END
            ELSE streak
          END,
          last_study_date = (now() AT TIME ZONE 'Asia/Tashkent')::date
      WHERE id = ${userId} AND status = 'active'
      RETURNING xp, streak, last_study_date
    `;
    return {
      xp: user?.xp || 0,
      streak: user?.streak || 0,
      lastStudyDate: user?.last_study_date || null,
      awarded: 0,
    };
  }

  // Test XP kunlik DAILY_TEST_XP_LIMIT gacha qisqartiriladi; 0 XP li test yozilmaydi (keyin qayta topshirsa bo'ladi).
  const [result] = await sql`
    WITH user_lock AS MATERIALIZED (
      SELECT id, xp_today, xp_day
      FROM app_users
      WHERE id = ${userId} AND status = 'active'
      FOR UPDATE
    ),
    test_today AS MATERIALIZED (
      SELECT COALESCE(sum(e.xp), 0)::int AS total
      FROM app_xp_events e
      JOIN user_lock ON e.user_id = user_lock.id
      WHERE e.event_type = 'test'
        AND e.created_at >= (((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
    ),
    granted AS (
      SELECT user_lock.id, user_lock.xp_today, user_lock.xp_day,
        CASE
          WHEN ${reward.type} = 'test' THEN LEAST(${reward.xp}, GREATEST(0, ${DAILY_TEST_XP_LIMIT} - test_today.total))
          ELSE ${reward.xp}
        END AS xp
      FROM user_lock, test_today
    ),
    inserted AS (
      INSERT INTO app_xp_events (user_id, event_id, event_type, xp, subject_id, lesson_id, lesson_title)
      SELECT id, ${reward.eventId}, ${reward.type}, granted.xp,
        ${reward.subjectId || null}, ${reward.lessonId || null}, ${reward.lessonTitle || null}
      FROM granted
      WHERE (granted.xp > 0 OR ${reward.type} = 'lesson')
        AND CASE
          WHEN xp_day = (now() AT TIME ZONE 'Asia/Tashkent')::date THEN xp_today
          ELSE 0
        END + granted.xp <= ${DAILY_XP_LIMIT}
      ON CONFLICT (user_id, event_id) DO NOTHING
      RETURNING user_id, xp
    ),
    updated AS (
      UPDATE app_users AS users
      SET xp = users.xp + inserted.xp,
          xp_day = (now() AT TIME ZONE 'Asia/Tashkent')::date,
          xp_today = CASE
            WHEN users.xp_day = (now() AT TIME ZONE 'Asia/Tashkent')::date THEN users.xp_today + inserted.xp
            ELSE inserted.xp
          END,
          streak = CASE
            WHEN ${reward.type} IN ('lesson', 'test')
              AND users.last_study_date IS DISTINCT FROM (now() AT TIME ZONE 'Asia/Tashkent')::date
            THEN CASE
              WHEN users.last_study_date = (now() AT TIME ZONE 'Asia/Tashkent')::date - 1 THEN users.streak + 1
              ELSE 1
            END
            ELSE users.streak
          END,
          last_study_date = CASE
            WHEN ${reward.type} IN ('lesson', 'test') THEN (now() AT TIME ZONE 'Asia/Tashkent')::date
            ELSE users.last_study_date
          END
      FROM inserted
      WHERE users.id = inserted.user_id
      RETURNING users.xp, users.streak, users.last_study_date
    )
    SELECT updated.xp, updated.streak, updated.last_study_date, inserted.xp AS awarded
    FROM updated
    JOIN inserted ON true
  `;
  if (result) return { xp: result.xp, streak: result.streak, lastStudyDate: result.last_study_date || null, awarded: result.awarded };

  const [existing] = await sql`
    SELECT xp FROM app_xp_events WHERE user_id = ${userId} AND event_id = ${reward.eventId}
  `;
  const [user] = await sql`
    SELECT xp, streak, last_study_date, xp_today, xp_day FROM app_users WHERE id = ${userId} AND status = 'active'
  `;
  if (existing && user) return { xp: user.xp, streak: user.streak, lastStudyDate: user.last_study_date || null, awarded: 0 };

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });
  const xpDay = user?.xp_day instanceof Date ? user.xp_day.toISOString().slice(0, 10) : String(user?.xp_day || '').slice(0, 10);
  if (reward.xp > 0 && xpDay === today && user.xp_today + reward.xp > DAILY_XP_LIMIT) throw new DailyXpLimitError();
  if (reward.type === 'test' && reward.xp > 0) {
    const [tests] = await sql`
      SELECT COALESCE(sum(xp), 0)::int AS total
      FROM app_xp_events
      WHERE user_id = ${userId} AND event_type = 'test'
        AND created_at >= (((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
    `;
    if ((tests?.total || 0) >= DAILY_TEST_XP_LIMIT) throw new DailyXpLimitError();
  }
  return {
    xp: user?.xp || 0,
    streak: user?.streak || 0,
    lastStudyDate: user?.last_study_date || null,
    awarded: 0,
  };
}
