// Test urinishlari tarixi: har urinish alohida qator, faqat qo'shiladi (eski urinishlar hech qachon o'chirilmaydi).
import rewardCatalog from './rewardCatalog.json' with { type: 'json' };

export const PASS_PERCENT = 70;
export const ATTEMPT_MAX_CHARS = 200_000;
const ID_PATTERN = /^[a-zA-Z0-9._:-]{1,100}$/;
const KINDS = new Set(['test', 'mock', 'midterm', 'final', 'progress', 'topic']);
// Mavzular ketma-ket ochiladigan (oldingi mavzu testidan >= 70%) konspekt kurslari.
const gatedCourses = new Set(rewardCatalog.gated || []);
export const isGatedCourse = (subjectId) => gatedCourses.has(subjectId);

let tableReady = null;
export function ensureTable(sql) {
  tableReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS app_test_attempts (
        id bigserial PRIMARY KEY,
        user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        client_id text NOT NULL,
        test_id text NOT NULL,
        kind text NOT NULL,
        topic_id text,
        title text NOT NULL DEFAULT '',
        score integer NOT NULL,
        total integer,
        percent integer NOT NULL CHECK (percent BETWEEN 0 AND 100),
        answers jsonb NOT NULL DEFAULT '[]'::jsonb,
        mistakes jsonb NOT NULL DEFAULT '[]'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (user_id, client_id)
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS app_test_attempts_user_created_idx ON app_test_attempts (user_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS app_test_attempts_topic_idx ON app_test_attempts (user_id, test_id, topic_id)`;
    // 'server' — server baholagan urinish (test sessiyasi); 'client' — eski, brauzer yuborgan tarix (gating va XP'ga hisoblanmaydi).
    await sql`ALTER TABLE app_test_attempts ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'client'`;
  })().catch((error) => { tableReady = null; throw error; });
  return tableReady;
}

const int = (value, min, max) => (Number.isInteger(value) && value >= min && value <= max ? value : null);

// null — noto'g'ri so'rov.
export function parseAttemptBody(body) {
  if (!body || typeof body !== 'object') return null;
  const clientId = String(body.clientId ?? '');
  const testId = String(body.testId ?? '');
  const kind = KINDS.has(body.kind) ? body.kind : 'test';
  const topicId = body.topicId === undefined || body.topicId === null || body.topicId === '' ? null : String(body.topicId);
  const percent = int(body.percent, 0, 100);
  const score = int(body.score, 0, 10_000);
  const total = body.total == null ? null : int(body.total, 0, 10_000);
  if (!ID_PATTERN.test(clientId) || !ID_PATTERN.test(testId) || (topicId && !ID_PATTERN.test(topicId))) return null;
  if (percent === null || score === null || (body.total != null && total === null)) return null;
  const answersText = JSON.stringify(Array.isArray(body.answers) ? body.answers : []);
  const mistakesText = JSON.stringify(Array.isArray(body.mistakes) ? body.mistakes : []);
  if (answersText.length + mistakesText.length > ATTEMPT_MAX_CHARS) return null;
  // Eski (faqat brauzerda qolgan) urinishlar o'z sanasi bilan yuklanadi; kelajakdagi sana qabul qilinmaydi.
  const date = Number(body.createdAt);
  const createdAt = Number.isFinite(date) && date > 1_500_000_000_000 && date <= Date.now() + 60_000 ? new Date(date).toISOString() : null;
  return { clientId, testId, kind, topicId, title: String(body.title || '').slice(0, 200), score, total, percent, answersText, mistakesText, createdAt };
}

export async function insertAttempt(sql, userId, attempt) {
  await ensureTable(sql);
  await sql`
    INSERT INTO app_test_attempts (user_id, client_id, test_id, kind, topic_id, title, score, total, percent, answers, mistakes, source, created_at)
    VALUES (${userId}, ${attempt.clientId}, ${attempt.testId}, ${attempt.kind}, ${attempt.topicId}, ${attempt.title},
      ${attempt.score}, ${attempt.total}, ${attempt.percent}, ${attempt.answersText}::jsonb, ${attempt.mistakesText}::jsonb, ${attempt.source === 'server' ? 'server' : 'client'},
      COALESCE(${attempt.createdAt}::timestamptz, now()))
    ON CONFLICT (user_id, client_id) DO NOTHING
  `;
  return { ok: true };
}

export async function listAttempts(sql, userId) {
  await ensureTable(sql);
  const rows = await sql`
    SELECT client_id, test_id, kind, topic_id, title, score, total, percent, answers, mistakes, created_at
    FROM app_test_attempts WHERE user_id = ${userId}
    ORDER BY created_at DESC LIMIT 1000
  `;
  return {
    attempts: rows.map((row) => ({
      clientId: row.client_id, testId: row.test_id, kind: row.kind, topicId: row.topic_id, title: row.title,
      score: row.score, total: row.total, percent: row.percent, answers: row.answers, mistakes: row.mistakes,
      createdAt: new Date(row.created_at).getTime(),
    })),
  };
}

export async function bestTopicPercent(sql, userId, testId, topicId) {
  await ensureTable(sql);
  const [row] = await sql`
    SELECT COALESCE(max(percent), 0)::int AS best FROM app_test_attempts
    WHERE user_id = ${userId} AND test_id = ${testId} AND topic_id = ${String(topicId)} AND kind = 'topic' AND source = 'server'
  `;
  return row?.best || 0;
}
