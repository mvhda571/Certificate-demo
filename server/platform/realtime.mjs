import { createRealtime, rawSql } from '@neon/realtime/server';
import { addDaysToDateKey, tashkentDateKey } from '../../src/utils/streak.js';
import { publicNameSql } from './leaderboard.mjs';

let realtime;

export class RealtimeUnavailableError extends Error {
  constructor() {
    super('Neon Realtime is not configured');
    this.name = 'RealtimeUnavailableError';
  }
}

function getRealtime() {
  if (realtime) return realtime;

  const secret = process.env.NEON_REALTIME_SECRET?.trim();
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!secret || !connectionString) throw new RealtimeUnavailableError();

  let database;
  try {
    database = decodeURIComponent(new URL(connectionString).pathname.slice(1));
  } catch {
    throw new RealtimeUnavailableError();
  }
  if (!database) throw new RealtimeUnavailableError();

  realtime = createRealtime({ secret, db: database });
  return realtime;
}

export function sealProfileQuery(userId) {
  const query = rawSql(
    `SELECT id, email, first_name AS "firstName", last_name AS "lastName",
      display_name AS "displayName", photo_url AS "photoURL", role,
      target_grade AS "targetGrade", telegram,
      CASE WHEN google_subject IS NULL THEN 'local' ELSE 'google' END AS "authProvider",
      xp, streak, last_study_date AS "lastStudyDate"
    FROM app_users
    WHERE id = $1 AND status = 'active'`,
    [userId],
  );
  return getRealtime().seal({ query });
}

// Natijani tizimga kirgan har bir o'quvchi ko'radi: email, telefon kabi shaxsiy ustunlarni SELECT'ga qo'shmang.
// customNames = false: nickname ustuni hali yo'q bo'lsa (qo'shib bo'lmasa), reyting niksiz ishlayveradi.
// Bir haftadan beri dars qilmagan o'quvchi chiqmaydi: chegara sana parametr sifatida beriladi (so'rov ichida now() yo'q).
export const INACTIVE_DAYS = 7;
export function sealLeaderboardQuery(customNames = true, today = tashkentDateKey()) {
  const query = rawSql(
    `SELECT id, ${publicNameSql(customNames)} AS name, photo_url AS "photoURL", xp,
      streak, last_study_date AS "lastStudyDate"
    FROM app_users
    WHERE status = 'active' AND role = 'student'
      AND GREATEST(last_study_date, CASE WHEN xp > 0 THEN xp_day END) >= $1::date
    ORDER BY xp DESC, created_at ASC, id ASC
    LIMIT 100`,
    [addDaysToDateKey(today, -INACTIVE_DAYS)],
  );
  return getRealtime().seal({ query });
}
