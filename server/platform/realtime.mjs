import { createRealtime, rawSql } from '@neon/realtime/server';
import { DEFAULT_NICKNAME_SQL, PUBLIC_NICKNAME_SQL } from './leaderboard.mjs';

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

// customNames = false: nickname ustuni hali yo'q bo'lsa (qo'shib bo'lmasa), reyting standart taxalluslar bilan ishlayveradi.
export function sealLeaderboardQuery(customNames = true) {
  const query = rawSql(
    `SELECT id, ${customNames ? PUBLIC_NICKNAME_SQL : DEFAULT_NICKNAME_SQL} AS name, NULL AS "photoURL", xp,
      streak, last_study_date AS "lastStudyDate"
    FROM app_users
    WHERE status = 'active' AND role = 'student'
    ORDER BY xp DESC, created_at ASC, id ASC
    LIMIT 100`,
  );
  return getRealtime().seal({ query });
}
