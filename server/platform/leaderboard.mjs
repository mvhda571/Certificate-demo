const DAILY_XP_LIMIT = 3000;
const EVENT_ID_PATTERN = /^[a-zA-Z0-9._:-]{1,200}$/;
const LESSON_ID_PATTERN = /^[a-zA-Z0-9._-]{1,100}$/;

export class DailyXpLimitError extends Error {
  constructor() {
    super('Daily XP limit reached');
    this.name = 'DailyXpLimitError';
  }
}

export function parseXpReward(body) {
  const eventId = String(body.eventId || '');
  if (!EVENT_ID_PATTERN.test(eventId)) return null;

  if (body.type === 'lesson') {
    const reward = { eventId, type: 'lesson', xp: 100 };
    const match = eventId.match(/^lesson:([^:]+):([^:]+)$/);
    const subjectId = String(body.subjectId || match?.[1] || '');
    const lessonId = String(body.lessonId || match?.[2] || '');
    const lessonTitle = String(body.lessonTitle || '').trim();
    if (subjectId || lessonId || lessonTitle) {
      if (!LESSON_ID_PATTERN.test(subjectId) || !LESSON_ID_PATTERN.test(lessonId)
        || eventId !== `lesson:${subjectId}:${lessonId}` || lessonTitle.length > 160) return null;
      reward.subjectId = subjectId;
      reward.lessonId = lessonId;
      reward.lessonTitle = lessonTitle || null;
    }
    return reward;
  }
  if (body.type === 'test' && Number.isInteger(body.percent) && body.percent >= 0 && body.percent <= 100) {
    return { eventId, type: 'test', xp: Math.round(body.percent * 10) };
  }
  return null;
}

export async function awardXp(sql, userId, reward) {
  if (reward.xp === 0) {
    const [user] = await sql`SELECT xp, streak FROM app_users WHERE id = ${userId} AND status = 'active'`;
    return { xp: user?.xp || 0, streak: user?.streak || 0, awarded: 0 };
  }

  const [result] = await sql`
    WITH user_lock AS MATERIALIZED (
      SELECT id, xp_today, xp_day
      FROM app_users
      WHERE id = ${userId} AND status = 'active'
      FOR UPDATE
    ),
    inserted AS (
      INSERT INTO app_xp_events (user_id, event_id, event_type, xp, subject_id, lesson_id, lesson_title)
      SELECT id, ${reward.eventId}, ${reward.type}, ${reward.xp},
        ${reward.subjectId || null}, ${reward.lessonId || null}, ${reward.lessonTitle || null}
      FROM user_lock
      WHERE
        CASE
          WHEN xp_day = (now() AT TIME ZONE 'Asia/Tashkent')::date THEN xp_today
          ELSE 0
        END + ${reward.xp} <= ${DAILY_XP_LIMIT}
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
            WHEN ${reward.type} = 'lesson'
              AND users.last_study_date IS DISTINCT FROM (now() AT TIME ZONE 'Asia/Tashkent')::date
            THEN CASE
              WHEN users.last_study_date = (now() AT TIME ZONE 'Asia/Tashkent')::date - 1 THEN users.streak + 1
              ELSE 1
            END
            ELSE users.streak
          END,
          last_study_date = CASE
            WHEN ${reward.type} = 'lesson' THEN (now() AT TIME ZONE 'Asia/Tashkent')::date
            ELSE users.last_study_date
          END
      FROM inserted
      WHERE users.id = inserted.user_id
      RETURNING users.xp, users.streak
    )
    SELECT updated.xp, updated.streak, inserted.xp AS awarded
    FROM updated
    JOIN inserted ON true
  `;
  if (result) return result;

  const [existing] = await sql`
    SELECT xp FROM app_xp_events WHERE user_id = ${userId} AND event_id = ${reward.eventId}
  `;
  const [user] = await sql`
    SELECT xp, streak, xp_today, xp_day FROM app_users WHERE id = ${userId} AND status = 'active'
  `;
  if (existing && user) return { xp: user.xp, streak: user.streak, awarded: 0 };

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });
  if (user?.xp_day === today && user.xp_today + reward.xp > DAILY_XP_LIMIT) throw new DailyXpLimitError();
  return { xp: user?.xp || 0, streak: user?.streak || 0, awarded: 0 };
}
