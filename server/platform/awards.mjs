// Nishon mukofotlari: streak kuni (kuniga STREAK_GOAL ta to'g'ri javob), haftalik o'rin, 6 kubok va kumush/oltin daraja.
// Hammasi serverda, server baholagan javoblardan hisoblanadi; olingan mukofot bazada qoladi va yo'qolmaydi.
import { addDaysToDateKey, FREEZE_EVERY_DAYS, STREAK_GOAL, streakDays } from '../../src/utils/streak.js';
import { isSameOrigin } from '../tutor/http.mjs';
import { ensureTable as ensureAttemptsTable, isGatedCourse } from './attempts.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import rewardCatalog from './rewardCatalog.json' with { type: 'json' };
import { findSessionUser } from './session.mjs';

// Haftalar ketma-ket bo'lishi va shu haftalarning har kuni streak bajarilgan bo'lishi kerak.
export const CUPS = [
  { id: 'bronza', weeks: 2, place: 3 },
  { id: 'kumush', weeks: 4, place: 3 },
  { id: 'oltin', weeks: 8, place: 3 },
  { id: 'zumrad', weeks: 2, place: 1 },
  { id: 'yoqut', weeks: 4, place: 1 },
  { id: 'olmos', weeks: 8, place: 1 },
];
const SKIN_STREAK_DAYS = 30;
const FINAL_PERCENT = 80;
// Yopilmagan haftalar shuncha kun orqaga qarab yakunlanadi.
const SETTLE_DAYS = 70;
const AWARD_IDS = new Set([...CUPS.map((cup) => `cup:${cup.id}`), 'skin:kumush', 'skin:oltin']);

let tablesReady = null;
export function ensureAwardTables(sql) {
  tablesReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS app_study_days (
        user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        day date NOT NULL,
        correct integer NOT NULL DEFAULT 0 CHECK (correct >= 0),
        PRIMARY KEY (user_id, day)
      )
    `;
    await sql`ALTER TABLE app_study_days ADD COLUMN IF NOT EXISTS frozen boolean NOT NULL DEFAULT false`;
    await sql`
      CREATE TABLE IF NOT EXISTS app_week_ranks (
        week date NOT NULL,
        user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        place integer NOT NULL,
        xp integer NOT NULL,
        PRIMARY KEY (week, user_id)
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS app_user_awards (
        user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        award text NOT NULL,
        earned_at timestamptz NOT NULL DEFAULT now(),
        seen_at timestamptz,
        PRIMARY KEY (user_id, award)
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS app_xp_events_created_idx ON app_xp_events (created_at)`;
  })().catch((error) => { tablesReady = null; throw error; });
  return tablesReady;
}

// Streak muzlatish: faqat kecha o'tkazib yuborilgan bo'lsa, kecha muzlatilgan deb yoziladi va streak saqlanadi.
// FREEZE_EVERY_DAYS kunda bir marta; ketma-ket ikki kun o'tkazilsa streak uziladi. userId = null — hamma o'quvchi (bot cron'i).
// last_study_date kechaga suriladi: sayt, bot va reyting streak'ni qo'shimcha shartsiz faol deb biladi.
export async function applyFreeze(sql, userId = null) {
  await ensureAwardTables(sql);
  return sql`
    WITH today AS (SELECT (now() AT TIME ZONE 'Asia/Tashkent')::date AS day),
    frozen AS (
      INSERT INTO app_study_days (user_id, day, correct, frozen)
      SELECT u.id, today.day - 1, 0, true FROM app_users u, today
      WHERE (${userId}::text IS NULL OR u.id = ${userId}::text) AND u.status = 'active' AND u.role = 'student'
        AND u.streak > 0 AND u.last_study_date = today.day - 2
        AND NOT EXISTS (
          SELECT 1 FROM app_study_days f
          WHERE f.user_id = u.id AND f.frozen AND f.day > today.day - 1 - ${FREEZE_EVERY_DAYS}::int
        )
      ON CONFLICT (user_id, day) DO UPDATE SET frozen = true
      RETURNING user_id, day
    )
    UPDATE app_users SET last_study_date = frozen.day FROM frozen
    WHERE app_users.id = frozen.user_id
    RETURNING app_users.id, app_users.last_study_date::text AS last_study_date
  `;
}

// Muzlatish xatosi kirishni yoki testni to'xtatmaydi.
export const applyFreezeSafely = (sql, userId = null) => applyFreeze(sql, userId).catch((error) => {
  console.error('[awards] streak freeze failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
  return [];
});

// Bugungi to'g'ri javoblarni qo'shadi; STREAK_GOAL ga yetgan zahoti streak kuni hisoblanadi (kuniga bir marta).
export async function recordStudy(sql, userId, correct) {
  await ensureAwardTables(sql);
  await applyFreezeSafely(sql, userId);
  const amount = Math.max(0, Math.round(Number(correct) || 0));
  const [row] = await sql`
    WITH today AS (SELECT (now() AT TIME ZONE 'Asia/Tashkent')::date AS day),
    counted AS (
      INSERT INTO app_study_days (user_id, day, correct)
      SELECT ${userId}, today.day, ${amount}::int FROM today
      ON CONFLICT (user_id, day) DO UPDATE SET correct = app_study_days.correct + EXCLUDED.correct
      RETURNING correct
    ),
    updated AS (
      UPDATE app_users
      SET streak = CASE WHEN last_study_date = today.day - 1 THEN streak + 1 ELSE 1 END,
          last_study_date = today.day
      FROM today, counted
      WHERE app_users.id = ${userId} AND app_users.status = 'active'
        AND counted.correct >= ${STREAK_GOAL}
        AND app_users.last_study_date IS DISTINCT FROM today.day
      RETURNING app_users.streak, app_users.last_study_date
    )
    SELECT counted.correct, COALESCE(updated.streak, users.streak) AS streak,
      COALESCE(updated.last_study_date, users.last_study_date)::text AS last_study_date
    FROM counted JOIN app_users AS users ON users.id = ${userId} LEFT JOIN updated ON true
  `;
  return { todayCorrect: Number(row?.correct) || 0, streak: Number(row?.streak) || 0, lastStudyDate: row?.last_study_date || null };
}

// Streak yozilmay qolsa ham test natijasi yo'qolmaydi.
export const recordStudySafely = (sql, userId, correct) => recordStudy(sql, userId, correct).catch((error) => {
  console.error('[awards] study day was not saved:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
  return null;
});

// weeks — { week, place }[] (yakunlangan haftalar, faqat top 3); days — streak bajarilgan kunlar. Sanalar YYYY-MM-DD, hafta dushanbadan.
export function cupProgress({ weeks, days, thisWeek, today, place = null }) {
  const placeOf = new Map(weeks.map((item) => [item.week, Number(item.place)]));
  const studied = new Set(days);
  const earned = new Set();
  const run = { 1: 0, 3: 0 };
  const lastWeek = addDaysToDateKey(thisWeek, -7);
  for (let week = [...placeOf.keys()].sort()[0]; week && week <= lastWeek; week = addDaysToDateKey(week, 7)) {
    const full = Array.from({ length: 7 }, (_, i) => addDaysToDateKey(week, i)).every((day) => studied.has(day));
    for (const limit of [1, 3]) run[limit] = full && placeOf.get(week) <= limit ? run[limit] + 1 : 0;
    for (const cup of CUPS) if (run[cup.place] >= cup.weeks) earned.add(cup.id);
  }
  // Shu haftada kun o'tkazib yuborilgan bo'lsa, ketma-ketlik uzilgan.
  for (let day = thisWeek; day < today; day = addDaysToDateKey(day, 1)) if (!studied.has(day)) { run[1] = 0; run[3] = 0; }
  return { earned: CUPS.filter((cup) => earned.has(cup.id)).map((cup) => cup.id), run, first: place === 1 };
}

// Keyingi kubok: odatda top 3 qatoridan, 1-o'rinda turgan yoki top 3 kuboklarini yig'ib bo'lgan o'quvchiga 1-o'rin qatoridan.
export function nextCup(cups, run, first = false) {
  const left = CUPS.filter((cup) => !cups.includes(cup.id)).map((cup) => ({ id: cup.id, place: cup.place, weeksLeft: Math.max(1, cup.weeks - run[cup.place]) }));
  const group = left.filter((cup) => cup.place === (first ? 1 : 3));
  return (group.length ? group : left).sort((a, b) => a.weeksLeft - b.weeksLeft)[0] || null;
}

// Yakunlangan haftalarning top 3 ligi bir marta hisoblanadi va saqlanadi.
let settledWeek = '';
async function settleWeeks(sql, thisWeek) {
  if (settledWeek === thisWeek) return;
  const [done] = await sql`SELECT 1 AS found FROM app_week_ranks WHERE week = ${addDaysToDateKey(thisWeek, -7)}::date LIMIT 1`;
  if (!done) {
    await sql`
      INSERT INTO app_week_ranks (week, user_id, place, xp)
      SELECT ranked.week, ranked.user_id, ranked.place, ranked.xp FROM (
        SELECT totals.week, totals.user_id, totals.xp,
          (row_number() OVER (PARTITION BY totals.week ORDER BY totals.xp DESC, totals.last_at ASC, totals.user_id))::int AS place
        FROM (
          SELECT date_trunc('week', e.created_at AT TIME ZONE 'Asia/Tashkent')::date AS week, e.user_id, sum(e.xp)::int AS xp, max(e.created_at) AS last_at
          FROM app_xp_events e JOIN app_users u ON u.id = e.user_id
          WHERE e.xp > 0 AND u.role = 'student' AND u.status = 'active'
            AND e.created_at >= ((${addDaysToDateKey(thisWeek, -SETTLE_DAYS)}::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
            AND e.created_at < ((${thisWeek}::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
          GROUP BY 1, 2
        ) totals
      ) ranked
      WHERE ranked.place <= 3 AND NOT EXISTS (SELECT 1 FROM app_week_ranks saved WHERE saved.week = ranked.week)
      ON CONFLICT DO NOTHING
    `;
  }
  settledWeek = thisWeek;
}

async function currentPlace(sql, userId, thisWeek) {
  const [row] = await sql`
    SELECT ranked.place FROM (
      SELECT totals.user_id, (row_number() OVER (ORDER BY totals.xp DESC, totals.last_at ASC, totals.user_id))::int AS place
      FROM (
        SELECT e.user_id, sum(e.xp)::int AS xp, max(e.created_at) AS last_at
        FROM app_xp_events e JOIN app_users u ON u.id = e.user_id
        WHERE e.xp > 0 AND u.role = 'student' AND u.status = 'active'
          AND e.created_at >= ((${thisWeek}::date)::timestamp AT TIME ZONE 'Asia/Tashkent')
        GROUP BY e.user_id
      ) totals
    ) ranked
    WHERE ranked.user_id = ${userId}
  `;
  return row?.place || null;
}

// Kumush: 30 kun streak YOKI bitta sinf kursining hamma mavzusi. Oltin: ikkalasi va shu kursning yakuniy testi >= 80%.
export function earnedSkins({ streak30, lessons, finals }) {
  const done = new Map();
  for (const { subject_id: course, lesson_id: lesson } of lessons) {
    if (!isGatedCourse(course)) continue;
    if (!done.has(course)) done.set(course, new Set());
    done.get(course).add(String(lesson));
  }
  const complete = [...done].filter(([course, ids]) => (rewardCatalog.lessons[course] || []).every((id) => ids.has(String(id)))).map(([course]) => course);
  const passed = new Set(finals);
  return [
    ...(streak30 || complete.length ? ['kumush'] : []),
    ...(streak30 && complete.some((course) => passed.has(`${course}-final`)) ? ['oltin'] : []),
  ];
}

// Kalendar uchun: bajarilgan va muzlatilgan kunlar, muzlatish hozir tayyormi yoki qaysi kundan tayyor bo'ladi.
export function calendarView({ streak, lastStudyDate, saved, today }) {
  const { done, frozen } = streakDays({ streak, lastStudyDate, saved });
  const last = frozen.at(-1);
  const readyOn = last ? addDaysToDateKey(last, FREEZE_EVERY_DAYS) : today;
  return { done, frozen, freezeReady: readyOn <= today, freezeReadyOn: readyOn };
}

export async function readAwards(sql, user) {
  await ensureAwardTables(sql);
  await applyFreezeSafely(sql, user.id);
  await ensureAttemptsTable(sql);
  const [now] = await sql`
    SELECT (now() AT TIME ZONE 'Asia/Tashkent')::date::text AS today,
      date_trunc('week', now() AT TIME ZONE 'Asia/Tashkent')::date::text AS week,
      streak, last_study_date::text AS last_study_date FROM app_users WHERE id = ${user.id}
  `;
  const { today, week: thisWeek } = now;
  await settleWeeks(sql, thisWeek);
  const [saved, weeks, studyDays, place, lessons, finals] = await Promise.all([
    sql`SELECT award, seen_at FROM app_user_awards WHERE user_id = ${user.id}`,
    sql`SELECT week::text AS week, place FROM app_week_ranks WHERE user_id = ${user.id} ORDER BY week`,
    sql`SELECT day::text AS day, correct, frozen FROM app_study_days WHERE user_id = ${user.id}`,
    currentPlace(sql, user.id, thisWeek),
    sql`SELECT subject_id, lesson_id FROM app_xp_events WHERE user_id = ${user.id} AND event_type = 'lesson'`,
    sql`SELECT DISTINCT test_id FROM app_test_attempts WHERE user_id = ${user.id} AND kind = 'final' AND source = 'server' AND percent >= ${FINAL_PERCENT}`,
  ]);
  const owned = new Map(saved.map((row) => [row.award, row.seen_at]));
  const todayCorrect = Number(studyDays.find((row) => row.day === today)?.correct) || 0;
  const kept = studyDays.filter((row) => row.frozen || Number(row.correct) >= STREAK_GOAL).map((row) => ({ day: row.day, frozen: Boolean(row.frozen) }));
  // Muzlatilgan kunda streak uzilmaydi, shuning uchun kubok haftasi ham davom etadi.
  const days = kept.map((row) => row.day);
  const progress = cupProgress({ weeks, days, thisWeek, today, place });

  const active = now.last_study_date === today || now.last_study_date === addDaysToDateKey(today, -1);
  const streak30 = owned.has('streak:30') || (active && Number(now.streak) >= SKIN_STREAK_DAYS);
  const reached = [
    ...progress.earned.map((id) => `cup:${id}`),
    ...(streak30 ? ['streak:30'] : []),
    ...earnedSkins({ streak30, lessons, finals: finals.map((row) => row.test_id) }).map((id) => `skin:${id}`),
  ].filter((award) => !owned.has(award));
  for (const award of reached) {
    await sql`INSERT INTO app_user_awards (user_id, award) VALUES (${user.id}, ${award}) ON CONFLICT DO NOTHING`;
    owned.set(award, null);
  }

  const cups = CUPS.map((cup) => cup.id).filter((id) => owned.has(`cup:${id}`));
  const next = nextCup(cups, progress.run, progress.first);
  return {
    skin: owned.has('skin:oltin') ? 'oltin' : owned.has('skin:kumush') ? 'kumush' : 'oddiy',
    cups,
    // Hali tabrik ko'rsatilmaganlari.
    fresh: [...AWARD_IDS].filter((award) => owned.has(award) && !owned.get(award)),
    week: { place, nextCup: next?.id || null, weeksLeft: next?.weeksLeft || 0 },
    todayCorrect,
    calendar: calendarView({ streak: now.streak, lastStudyDate: now.last_study_date, saved: kept, today }),
  };
}

export async function markSeen(sql, userId, awards) {
  await ensureAwardTables(sql);
  for (const award of awards) await sql`UPDATE app_user_awards SET seen_at = now() WHERE user_id = ${userId} AND award = ${award} AND seen_at IS NULL`;
}

const json = (status, payload) => new Response(JSON.stringify(payload), {
  status, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
});

// GET — mukofotlar holati; POST { seen: ['cup:bronza'] } — tabrik ko'rildi.
export async function handleAwardsRequest(request, injectedSql) {
  try {
    const sql = injectedSql || getDatabase();
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    if (request.method === 'GET') return json(200, await readAwards(sql, user));
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
    if (!isSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
    const text = await request.text();
    let seen = null;
    try { seen = text.length <= 2_000 ? JSON.parse(text)?.seen : null; } catch { /* pastda tekshiriladi */ }
    if (!Array.isArray(seen) || seen.length > AWARD_IDS.size || !seen.every((id) => AWARD_IDS.has(id))) return json(400, { error: 'invalid_input' });
    await markSeen(sql, user.id, seen);
    return json(200, { ok: true });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[awards] Request failed:', String(error?.message || error).replace(/postgres(?:ql)?:\/\/\S*/gi, '[db]'));
    return json(500, { error: 'internal_error' });
  }
}
