import { createRealtime, rawSql } from '@neon/realtime/server';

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

export function sealLeaderboardQuery() {
  const query = rawSql(
    `SELECT id, display_name AS name, photo_url AS "photoURL", xp,
      CASE
        WHEN last_study_date >= (now() AT TIME ZONE 'Asia/Tashkent')::date - 1 THEN streak
        ELSE 0
      END AS streak
    FROM app_users
    WHERE status = 'active' AND role = 'student'
    ORDER BY xp DESC, streak DESC, created_at ASC
    LIMIT 100`,
  );
  return getRealtime().seal({ query });
}
