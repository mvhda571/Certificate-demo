import { tashkentDateKey } from '../../src/utils/streak.js';
import { createHash, randomUUID } from 'node:crypto';
import { getClientIp, isSameOrigin } from '../tutor/http.mjs';
import { verifyGoogleIdToken } from '../tutor/identity.mjs';
import { accessState, needsEmailCode } from './access.mjs';
import { handleAdminRequest } from './admin.mjs';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { awardXp, DailyXpLimitError, isBlockedName, parseNickname, parseXpReward, publicNickname } from './leaderboard.mjs';
import { ensureUserColumns } from './userColumns.mjs';
import { hashPassword, isValidPassword, verifyPassword } from './password.mjs';
import { confirmEmailCode, isEmailCodeSkipped, RESEND_SECONDS, sendEmailCode } from './emailVerify.mjs';
import { emailEnabled } from './mailer.mjs';
import { clearResetCode, consumeResetCode, sendResetCode } from './passwordReset.mjs';
import { unlinkUser } from '../telegram/store.mjs';
import { RealtimeUnavailableError, sealLeaderboardQuery, sealProfileQuery } from './realtime.mjs';
import { applyFreezeSafely } from './awards.mjs';
import { applyReferralCode, applySignupReferral, referrerByCode } from './referral.mjs';
import { createSession, findSessionUser, hashSessionToken, readSessionToken, recordSessionVisit, revokeSession, sessionCookie } from './session.mjs';
import { parseUserStateBody, readUserState, USER_STATE_MAX_CHARS, writeUserState } from './userState.mjs';
import { ATTEMPT_MAX_CHARS, bestTopicPercent, insertAttempt, isGatedCourse, listAttempts, parseAttemptBody, PASS_PERCENT } from './attempts.mjs';

const RATE_WINDOW_MINUTES = 15;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TARGET_GRADES = new Set(['A+', 'A', 'B+', 'B', 'C+', 'C', 'B1', 'B2', 'C1']);
const PREP_REASONS = new Set(['university', 'bonus', 'check', 'career', 'other']);
const LEARNER_STAGES = new Set(['grade9', 'grade10', 'grade11', 'graduate', 'student', 'adult']);
const FOCUS_SUBJECTS = new Set(['ona-tili-adabiyot', 'matematika', 'tarix', 'ingliz-tili', 'fizika', 'kimyo', 'biologiya', 'boshqa']);
const PLATFORM_GOALS = new Set(['konspekt', 'tests', 'mock', 'tutor', 'flashcards', 'mistakes']);
const REFERRAL_SOURCES = new Set(['telegram', 'instagram', 'friend', 'school', 'search', 'other']);
const DUMMY_HASH = hashPassword('invalid-login-timing-protection');

class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function dateOnly(value) {
  if (!value) return null;
  // Baza drayveri sanani server vaqt mintaqasidagi yarim tun deb beradi: toISOString kunni bittaga surib yuborishi mumkin.
  return value instanceof Date ? tashkentDateKey(value) : String(value).slice(0, 10);
}

function userView(row) {
  const lastStudyDate = dateOnly(row.last_study_date);
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    displayName: row.display_name,
    photoURL: row.photo_url || '',
    role: row.role,
    targetGrade: row.target_grade || '',
    prepReason: row.prep_reason || '',
    prepReasonNote: row.prep_reason_note || '',
    telegram: row.telegram || '',
    city: row.city || '',
    examDate: dateOnly(row.exam_date),
    learnerStage: row.learner_stage || '',
    focusSubjects: Array.isArray(row.focus_subjects) ? row.focus_subjects : [],
    platformGoals: Array.isArray(row.platform_goals) ? row.platform_goals : [],
    referralSource: row.referral_source || '',
    premiumUntil: row.premium_until ? new Date(row.premium_until).toISOString() : null,
    access: accessState(row),
    nickname: row.nickname || '',
    publicName: row.nickname || publicNickname(row.id),
    points: Number(row.xp) || 0,
    streak: Number(row.streak) || 0,
    lastStudyDate,
    onboarded: row.onboarding_completed,
    emailCodeRequired: needsEmailCode(row),
    authProvider: row.google_subject ? 'google' : 'local',
  };
}

function requireSameOrigin(request) {
  if (!isSameOrigin(request)) throw new HttpError(403, 'origin_not_allowed');
}

async function readJson(request, maxChars = 16_384) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'json_required');
  }
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > maxChars) throw new HttpError(413, 'request_too_large');
  const text = await request.text();
  if (text.length > maxChars) throw new HttpError(413, 'request_too_large');
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid object');
    return body;
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
}

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

async function enforceRateLimit(sql, request, route, email = '', ipLimit = 20) {
  const ipKey = `auth:${route}:ip:${digest(getClientIp(request))}`;
  const checks = [[ipKey, ipLimit]];
  if (email) checks.push([`auth:${route}:email:${digest(email)}`, 8]);

  for (const [bucketKey, limit] of checks) {
    const [bucket] = await sql`
      INSERT INTO auth_rate_limits (bucket_key, window_started_at, hit_count)
      VALUES (${bucketKey}, now(), 1)
      ON CONFLICT (bucket_key) DO UPDATE SET
        window_started_at = CASE
          WHEN auth_rate_limits.window_started_at <= now() - (${RATE_WINDOW_MINUTES} * interval '1 minute') THEN now()
          ELSE auth_rate_limits.window_started_at
        END,
        hit_count = CASE
          WHEN auth_rate_limits.window_started_at <= now() - (${RATE_WINDOW_MINUTES} * interval '1 minute') THEN 1
          ELSE auth_rate_limits.hit_count + 1
        END
      RETURNING hit_count
    `;
    if (bucket.hit_count > limit) throw new HttpError(429, 'rate_limited');
  }
}

// To'g'ri parol bilan kirilganda shu email uchun to'plangan muvaffaqiyatsiz urinishlar hisobi tozalanadi.
async function clearEmailRateLimit(sql, route, email) {
  await sql`DELETE FROM auth_rate_limits WHERE bucket_key = ${`auth:${route}:email:${digest(email)}`}`;
}

// Google bilan bog'langan lokal akkauntning eski sessiyalari (oldindan parol qo'ygan
// begona odamniki ham bo'lishi mumkin) bekor qilinadi.
async function revokeAllSessions(sql, userId, reason) {
  try {
    await sql`
      UPDATE app_sessions
      SET logged_out_at = now(), end_reason = ${reason}
      WHERE user_id = ${userId} AND logged_out_at IS NULL
    `;
  } catch (error) {
    // 005-migratsiya hali qo'llanmagan bo'lsa end_reason CHECK 'google_link' ni qabul qilmaydi.
    if (error?.code !== '23514') throw error;
    await sql`
      UPDATE app_sessions
      SET logged_out_at = now(), end_reason = 'logout'
      WHERE user_id = ${userId} AND logged_out_at IS NULL
    `;
  }
}

function requireAllowedName(name) {
  if (isBlockedName(name)) throw new HttpError(400, 'name_not_allowed');
}

export function validateProfileInput(body) {
  const update = {};
  if (Object.hasOwn(body, 'name') || Object.hasOwn(body, 'displayName')) {
    const name = String(body.displayName ?? body.name ?? '').trim();
    if (name.length < 2 || name.length > 100) throw new HttpError(400, 'invalid_name');
    requireAllowedName(name);
    update.displayName = name;
  }
  if (Object.hasOwn(body, 'nickname')) {
    const { nickname, error } = parseNickname(body.nickname);
    if (error) throw new HttpError(400, error);
    update.nickname = nickname;
  }
  if (Object.hasOwn(body, 'firstName')) {
    const value = String(body.firstName || '').trim();
    if (!value || value.length > 80) throw new HttpError(400, 'invalid_name');
    requireAllowedName(value);
    update.firstName = value;
  }
  if (Object.hasOwn(body, 'lastName')) {
    const value = String(body.lastName || '').trim();
    if (!value || value.length > 80) throw new HttpError(400, 'invalid_name');
    requireAllowedName(value);
    update.lastName = value;
  }
  if (Object.hasOwn(body, 'targetGrade')) {
    const value = String(body.targetGrade || '');
    if (!TARGET_GRADES.has(value)) throw new HttpError(400, 'invalid_target_grade');
    update.targetGrade = value;
  }
  if (Object.hasOwn(body, 'prepReason')) {
    const value = String(body.prepReason || '');
    if (!PREP_REASONS.has(value)) throw new HttpError(400, 'invalid_prep_reason');
    update.prepReason = value;
  }
  if (Object.hasOwn(body, 'prepReasonNote')) {
    const value = String(body.prepReasonNote || '').trim();
    if (value.length > 300) throw new HttpError(400, 'invalid_prep_reason_note');
    update.prepReasonNote = value;
  }
  if (Object.hasOwn(body, 'telegram')) {
    const value = String(body.telegram || '').trim();
    if (value && !/^@[a-zA-Z0-9_]{5,32}$/.test(value)) throw new HttpError(400, 'invalid_telegram');
    update.telegram = value;
  }
  if (Object.hasOwn(body, 'city')) {
    const value = String(body.city || '').trim();
    if (value.length > 100) throw new HttpError(400, 'invalid_city');
    update.city = value;
  }
  if (Object.hasOwn(body, 'learnerStage')) {
    const value = String(body.learnerStage || '');
    if (!LEARNER_STAGES.has(value)) throw new HttpError(400, 'invalid_learner_stage');
    update.learnerStage = value;
  }
  if (Object.hasOwn(body, 'focusSubjects')) {
    const value = Array.isArray(body.focusSubjects) ? [...new Set(body.focusSubjects.map(String))] : null;
    if (!value || value.length === 0 || value.length > FOCUS_SUBJECTS.size || !value.every((item) => FOCUS_SUBJECTS.has(item))) {
      throw new HttpError(400, 'invalid_focus_subjects');
    }
    update.focusSubjects = value;
  }
  if (Object.hasOwn(body, 'platformGoals')) {
    const value = Array.isArray(body.platformGoals) ? [...new Set(body.platformGoals.map(String))] : null;
    if (!value || value.length > PLATFORM_GOALS.size || !value.every((item) => PLATFORM_GOALS.has(item))) {
      throw new HttpError(400, 'invalid_platform_goals');
    }
    update.platformGoals = value;
  }
  if (Object.hasOwn(body, 'referralSource')) {
    const value = String(body.referralSource || '');
    if (value && !REFERRAL_SOURCES.has(value)) throw new HttpError(400, 'invalid_referral_source');
    update.referralSource = value || null;
  }
  if (Object.hasOwn(body, 'examDate')) {
    const value = String(body.examDate || '').trim();
    if (value === '') {
      update.examDate = null;
    } else {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new HttpError(400, 'invalid_exam_date');
      const parsed = new Date(`${value}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new HttpError(400, 'invalid_exam_date');
      if (parsed.getUTCFullYear() > new Date().getUTCFullYear() + 5) throw new HttpError(400, 'invalid_exam_date');
      update.examDate = value;
    }
  }
  return update;
}

async function updateProfile(sql, user, body) {
  const update = validateProfileInput(body);
  // Onboarding'da do'st promokodi (Google bilan kirganlar uchun ham — ular ro'yxat formasini ko'rmaydi).
  const referralCode = String(body.referralCode || '').trim();
  if (referralCode) {
    const result = await applyReferralCode(sql, user.id, referralCode);
    if (result === 'invalid') throw new HttpError(400, 'invalid_referral_code');
    if (result === 'not_allowed') throw new HttpError(409, 'referral_not_allowed');
  }
  const onboardingUpdate = Object.hasOwn(body, 'prepReason') || Object.hasOwn(body, 'targetGrade');
  if (onboardingUpdate && needsEmailCode(user) && !(await isEmailCodeSkipped(sql, user.id))) throw new HttpError(403, 'email_not_verified');
  if (Object.hasOwn(update, 'nickname') && update.nickname !== (user.nickname || null)) {
    await ensureUserColumns(sql);
    // Nik band bo'lsa (katta-kichik harf farqlanmaydi) unique index xatosi keladi.
    await sql`UPDATE app_users SET nickname = ${update.nickname} WHERE id = ${user.id}`.catch((error) => {
      throw error?.code === '23505' ? new HttpError(409, 'nickname_taken') : error;
    });
  }
  const [row] = await sql`
    UPDATE app_users
    SET display_name = ${update.displayName ?? user.display_name},
        first_name = ${update.firstName ?? user.first_name},
        last_name = ${update.lastName ?? user.last_name},
        target_grade = ${update.targetGrade ?? user.target_grade},
        prep_reason = ${update.prepReason ?? user.prep_reason},
        prep_reason_note = ${update.prepReasonNote ?? user.prep_reason_note},
        telegram = ${update.telegram ?? user.telegram},
        city = ${update.city ?? user.city ?? ''},
        exam_date = ${Object.hasOwn(update, 'examDate') ? update.examDate : user.exam_date},
        learner_stage = ${update.learnerStage ?? user.learner_stage ?? null},
        focus_subjects = ${update.focusSubjects ?? user.focus_subjects ?? []},
        platform_goals = ${update.platformGoals ?? user.platform_goals ?? []},
        referral_source = ${Object.hasOwn(update, 'referralSource') ? update.referralSource : (user.referral_source ?? null)},
        onboarding_completed = onboarding_completed OR ${onboardingUpdate},
        updated_at = now()
    WHERE id = ${user.id}
    RETURNING *
  `;
  return row;
}

async function register(request, sql) {
  requireSameOrigin(request);
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const firstName = String(body.firstName || '').trim();
  const lastName = String(body.lastName || '').trim();
  const password = String(body.password || '');

  if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError(400, 'invalid_email');
  if (!firstName || firstName.length > 80 || !lastName || lastName.length > 80) throw new HttpError(400, 'invalid_name');
  requireAllowedName(`${firstName} ${lastName}`);
  if (!isValidPassword(password)) throw new HttpError(400, 'weak_password');
  await enforceRateLimit(sql, request, 'register', email);
  // Noto'g'ri promokod akkaunt yaratilishidan oldin aytiladi — o'quvchi tuzatib qayta yuboradi.
  const referralCode = String(body.referralCode || '').trim();
  if (referralCode && !(await referrerByCode(sql, referralCode))) throw new HttpError(400, 'invalid_referral_code');

  const passwordHash = await hashPassword(password);
  const [row] = await sql`
    INSERT INTO app_users (id, email, password_hash, first_name, last_name, display_name)
    VALUES (${randomUUID()}, ${email}, ${passwordHash}, ${firstName}, ${lastName}, ${`${firstName} ${lastName}`.trim()})
    ON CONFLICT (email) DO NOTHING
    RETURNING *
  `;
  if (!row) throw new HttpError(409, 'email_exists');
  if (referralCode) await applyReferralCode(sql, row.id, referralCode);
  else await applySignupReferral(sql, request, row.id);
  return json(201, { user: userView(row) });
}

function countryCodeFromContext(context) {
  const code = String(context?.geo?.country?.code || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
}

async function login(request, sql, context) {
  requireSameOrigin(request);
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  if (!EMAIL_PATTERN.test(email) || email.length > 254 || !password || Buffer.byteLength(password, 'utf8') > 128) {
    throw new HttpError(400, 'invalid_credentials');
  }
  await enforceRateLimit(sql, request, 'login', email);
  const [row] = await sql`SELECT * FROM app_users WHERE email = ${email} LIMIT 1`;
  const encodedHash = row?.password_hash || await DUMMY_HASH;
  const valid = await verifyPassword(password, encodedHash);
  if (!row || row.status !== 'active' || !row.password_hash || !valid) {
    throw new HttpError(401, 'invalid_credentials');
  }
  await clearEmailRateLimit(sql, 'login', email);
  const [loggedIn] = await sql`
    UPDATE app_users
    SET last_login_at = now()
    WHERE id = ${row.id}
    RETURNING *
  `;
  const setCookie = await createSession(sql, loggedIn.id, request, countryCodeFromContext(context));
  return json(200, { user: userView(loggedIn) }, { 'Set-Cookie': setCookie });
}

// Google akkaunti bo'yicha foydalanuvchini topadi, yaratadi yoki shu email'li lokal akkauntga bog'laydi.
export async function upsertGoogleAccount(sql, google) {
  const [existing] = await sql`SELECT * FROM app_users WHERE google_subject = ${google.sub} LIMIT 1`;
  if (existing) {
    const [row] = await sql`
      UPDATE app_users
      SET email = ${google.email},
          -- Ismni o'quvchi profilda o'zgartirgan bo'lishi mumkin: Google'dagi ism faqat bo'sh bo'lsa yoziladi.
          display_name = COALESCE(NULLIF(display_name, ''), ${google.name || ''}),
          -- O'quvchi rasmini o'zi yuklagan yoki olib tashlagan (photo_url = '') bo'lsa, Google rasmi qaytarilmaydi.
          photo_url = CASE WHEN avatar_base64 IS NOT NULL OR COALESCE(photo_url, '') = '' THEN COALESCE(photo_url, '') ELSE ${google.picture || existing.photo_url} END,
          last_login_at = now(),
          updated_at = now()
      WHERE id = ${existing.id}
      RETURNING *
    `;
    return row;
  }

  const parts = String(google.name || google.email.split('@')[0]).trim().split(/\s+/);
  const firstName = parts[0] || 'Student';
  const lastName = parts.slice(1).join(' ');
  // Shu email bilan Google'ga bog'lanmagan lokal akkaunt bo'lsa — bu bog'lash. Email tasdiqlanmagan
  // bo'lsa, akkauntni oldindan ochib parol qo'ygan boshqa odam bo'lishi mumkin: parol o'chiriladi,
  // eski sessiyalar bekor qilinadi (pre-account takeover himoyasi).
  const [local] = await sql`
    SELECT id, email_verified_at FROM app_users
    WHERE email = ${google.email} AND google_subject IS NULL
    LIMIT 1
  `;
  // Begona odam ulab qo'ygan Telegram ham kirish yo'li (Mini App va parol tiklash kodi): bog'lashdan oldin uziladi.
  if (local && !local.email_verified_at) {
    await unlinkUser(sql, local.id);
    await clearResetCode(sql, local.id);
  }
  const [row] = await sql`
    INSERT INTO app_users (id, email, google_subject, first_name, last_name, display_name, photo_url, email_verified_at, last_login_at)
    VALUES (${randomUUID()}, ${google.email}, ${google.sub}, ${firstName}, ${lastName}, ${google.name || firstName}, ${google.picture || ''}, now(), now())
    ON CONFLICT (email) DO UPDATE SET
      google_subject = EXCLUDED.google_subject,
      password_hash = CASE WHEN app_users.email_verified_at IS NULL THEN NULL ELSE app_users.password_hash END,
      display_name = COALESCE(NULLIF(app_users.display_name, ''), EXCLUDED.display_name),
      photo_url = CASE WHEN app_users.avatar_base64 IS NOT NULL THEN app_users.photo_url ELSE EXCLUDED.photo_url END,
      email_verified_at = now(),
      last_login_at = now(),
      updated_at = now()
    WHERE app_users.google_subject IS NULL OR app_users.google_subject = EXCLUDED.google_subject
    RETURNING *
  `;
  if (row && local && local.id === row.id && !local.email_verified_at) await revokeAllSessions(sql, row.id, 'google_link');
  return row;
}

async function googleLogin(request, sql, context) {
  requireSameOrigin(request);
  const body = await readJson(request);
  const credential = String(body.credential || '');
  if (!credential || credential.length > 8192) throw new HttpError(400, 'invalid_google_credential');
  await enforceRateLimit(sql, request, 'google');

  let google;
  try {
    google = await verifyGoogleIdToken(credential, { maxAgeSeconds: 3600, requireUnexpired: true });
  } catch (error) {
    console.error('[auth] Google token verification failed:', error.message);
    throw new HttpError(503, 'google_unavailable');
  }
  if (!google?.sub || !google.email) throw new HttpError(401, 'invalid_google_credential');

  const row = await upsertGoogleAccount(sql, google);
  if (!row || row.status !== 'active') throw new HttpError(409, 'google_account_conflict');
  await applySignupReferral(sql, request, row.id);
  const setCookie = await createSession(sql, row.id, request, countryCodeFromContext(context));
  return json(200, { user: userView(row) }, { 'Set-Cookie': setCookie });
}

async function logout(request, sql) {
  requireSameOrigin(request);
  await revokeSession(sql, request);
  return json(200, { ok: true }, { 'Set-Cookie': sessionCookie(request, '', 0) });
}

async function changePassword(request, sql) {
  requireSameOrigin(request);
  const user = await findSessionUser(sql, request);
  if (!user) return json(401, { error: 'unauthenticated' });

  const body = await readJson(request);
  const currentPassword = String(body.currentPassword || '');
  const newPassword = String(body.newPassword || '');
  if (!currentPassword || Buffer.byteLength(currentPassword, 'utf8') > 128) {
    throw new HttpError(400, 'invalid_current_password');
  }
  if (!isValidPassword(newPassword)) throw new HttpError(400, 'weak_password');
  await enforceRateLimit(sql, request, 'password-change', user.email);

  const [account] = await sql`
    SELECT password_hash
    FROM app_users
    WHERE id = ${user.id} AND status = 'active'
    LIMIT 1
  `;
  if (!account?.password_hash) throw new HttpError(409, 'password_not_set');
  if (!await verifyPassword(currentPassword, account.password_hash)) {
    throw new HttpError(401, 'invalid_current_password');
  }
  if (newPassword === currentPassword) throw new HttpError(400, 'password_unchanged');

  const passwordHash = await hashPassword(newPassword);
  const currentSessionToken = readSessionToken(request);
  const [updated] = await sql`
    WITH changed AS (
      UPDATE app_users
      SET password_hash = ${passwordHash},
          updated_at = now()
      WHERE id = ${user.id}
        AND status = 'active'
        AND password_hash = ${account.password_hash}
      RETURNING id
    ),
    revoked AS (
      UPDATE app_sessions
      SET logged_out_at = now(), end_reason = 'password_change'
      WHERE user_id IN (SELECT id FROM changed)
        AND token_hash <> ${hashSessionToken(currentSessionToken)}
        AND logged_out_at IS NULL
      RETURNING token_hash
    )
    SELECT id FROM changed
  `;
  if (!updated) throw new HttpError(409, 'password_change_conflict');
  return json(200, { ok: true });
}

// {} — emailga kod yuboradi; { code } — tasdiqlaydi. Sinf bitta Wi-Fi'dan kirishi mumkin, shuning uchun IP limiti kengroq.
async function verifyEmail(request, sql) {
  requireSameOrigin(request);
  const user = await findSessionUser(sql, request);
  if (!user) throw new HttpError(401, 'unauthenticated');
  const body = await readJson(request);
  if (!needsEmailCode(user)) return json(200, { user: userView(user) });
  if (body.code === undefined) {
    await enforceRateLimit(sql, request, 'verify-send', user.email, 200);
    const status = await sendEmailCode(sql, user, body.lang);
    if (status === 'invalid') throw new HttpError(400, 'invalid_email');
    return json(200, { ok: true, skipped: status === 'skipped', resendSeconds: RESEND_SECONDS });
  }
  const code = String(body.code).replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'invalid_code');
  await enforceRateLimit(sql, request, 'verify-confirm', user.email, 200);
  const verified = await confirmEmailCode(sql, user.id, code);
  if (!verified) throw new HttpError(400, 'invalid_code');
  return json(200, { user: userView(verified) });
}

// { email } — ulangan Telegram'ga (va email xizmati yoqilgan bo'lsa, emailga) kod yuboradi; { email, code, newPassword } — parolni almashtiradi.
// Birinchi javob doim bir xil: bu email ro'yxatda bormi, yo'qmi — aytilmaydi.
async function resetPassword(request, sql) {
  requireSameOrigin(request);
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError(400, 'invalid_email');
  if (body.code === undefined) {
    await enforceRateLimit(sql, request, 'reset-send', email);
    await sendResetCode(sql, email, body.lang).catch((error) => console.error('[auth] reset code failed:', redactDatabaseUrlFromMessage(error?.message || error)));
    return json(200, { ok: true, email: emailEnabled() });
  }
  const code = String(body.code).replace(/\s/g, '');
  const newPassword = String(body.newPassword || '');
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'invalid_code');
  if (!isValidPassword(newPassword)) throw new HttpError(400, 'weak_password');
  await enforceRateLimit(sql, request, 'reset-confirm', email);
  const passwordHash = await hashPassword(newPassword);
  const userId = await consumeResetCode(sql, email, code);
  if (!userId) throw new HttpError(400, 'invalid_code');
  await sql`UPDATE app_users SET password_hash = ${passwordHash}, updated_at = now() WHERE id = ${userId} AND status = 'active'`;
  await revokeAllSessions(sql, userId, 'password_change');
  await clearEmailRateLimit(sql, 'login', email);
  return json(200, { ok: true });
}

// Profil rasmi: brauzer 256px JPEG/PNG/WebP ga siqib data URL yuboradi; bazada base64, photo_url esa
// /api/avatar?u=<id>&v=<vaqt> — reyting va realtime profil shu manzilni ishlatadi.
const AVATAR_MAX_BYTES = 150_000;
const AVATAR_TYPES = {
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': (bytes) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47,
  'image/webp': (bytes) => bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP',
};

async function uploadAvatar(request, sql, user) {
  const body = await readJson(request, 220_000);
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(body.image || ''));
  if (!match) throw new HttpError(400, 'invalid_avatar');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length < 100 || bytes.length > AVATAR_MAX_BYTES || !AVATAR_TYPES[match[1]](bytes)) throw new HttpError(400, 'invalid_avatar');
  const [row] = await sql`
    UPDATE app_users
    SET avatar_base64 = ${bytes.toString('base64')},
        avatar_mime = ${match[1]},
        photo_url = ${`/api/avatar?u=${user.id}&v=${Date.now()}`},
        updated_at = now()
    WHERE id = ${user.id}
    RETURNING *
  `;
  return json(200, { user: userView(row) });
}

async function removeAvatar(sql, user) {
  const [row] = await sql`
    UPDATE app_users
    SET avatar_base64 = NULL, avatar_mime = NULL,
        -- Google rasmi ham olib tashlanadi; keyingi Google kirishida ham qaytmaydi (upsertGoogleAccount).
        photo_url = '',
        updated_at = now()
    WHERE id = ${user.id}
    RETURNING *
  `;
  return json(200, { user: userView(row) });
}

// O'qilgan darslar va tugatilgan kurslar (yakuniy test) — har akkauntniki alohida, istalgan qurilmada.
// Manba: app_xp_events (event_id `lesson:<fan>:<dars>` va `test:<fan>:final`).
export async function readLearningProgress(sql, userId) {
  const rows = await sql`
    SELECT event_id FROM app_xp_events
    WHERE user_id = ${userId}
      AND (event_type = 'lesson' OR (event_type = 'test' AND event_id LIKE 'test:%:final'))
  `;
  const lessons = [];
  const courses = [];
  for (const { event_id: id } of rows) {
    if (id.startsWith('lesson:')) lessons.push(id.slice('lesson:'.length));
    else courses.push(id.slice('test:'.length, -':final'.length));
  }
  return { lessons, courses };
}

async function readAvatar(request, sql) {
  const id = new URL(request.url).searchParams.get('u') || '';
  if (!/^[\da-f-]{36}$/i.test(id)) return json(400, { error: 'invalid_user' });
  const [row] = await sql`SELECT avatar_base64, avatar_mime FROM app_users WHERE id = ${id} AND status = 'active'`;
  if (!row?.avatar_base64) return json(404, { error: 'not_found' });
  return new Response(Buffer.from(row.avatar_base64, 'base64'), {
    status: 200,
    headers: {
      'Content-Type': row.avatar_mime || 'image/jpeg',
      // URL'dagi v= har yuklashda o'zgaradi, shuning uchun uzoq keshlash xavfsiz.
      'Cache-Control': 'private, max-age=604800, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function handle(request, context) {
  const path = new URL(request.url).pathname;
  const method = request.method.toUpperCase();
  if (path === '/api/feedback' || path.startsWith('/api/admin/')) {
    return handleAdminRequest(request, getDatabase());
  }
  const allowed = {
    '/api/auth/register': 'POST',
    '/api/auth/login': 'POST',
    '/api/auth/google': 'POST',
    '/api/auth/logout': 'POST',
    '/api/auth/me': 'GET',
    '/api/auth/profile': 'GET, PATCH',
    '/api/auth/password': 'PATCH',
    '/api/auth/reset': 'POST',
    '/api/auth/verify': 'POST',
    '/api/auth/avatar': 'PUT, DELETE',
    '/api/avatar': 'GET',
    '/api/auth/profile/live': 'POST',
    '/api/auth/rewards': 'POST',
    '/api/auth/progress': 'GET',
    '/api/auth/state': 'GET, PUT',
    '/api/auth/attempts': 'GET, POST',
    '/api/leaderboard/live': 'POST',
  }[path];
  if (!allowed) return json(404, { error: 'not_found' });
  if (!allowed.split(', ').includes(method)) return json(405, { error: 'method_not_allowed' }, { Allow: allowed });
  if (path === '/api/auth/rewards' || path === '/api/leaderboard/live') requireSameOrigin(request);
  if (path === '/api/auth/profile/live' || path === '/api/leaderboard/live') {
    if (!process.env.NEON_REALTIME_SECRET?.trim()) throw new RealtimeUnavailableError();
  }
  if (path === '/api/auth/profile/live') {
    requireSameOrigin(request);
  }
  const sql = getDatabase();

  if (path === '/api/auth/register' && method === 'POST') return register(request, sql);
  if (path === '/api/auth/login' && method === 'POST') return login(request, sql, context);
  if (path === '/api/auth/google' && method === 'POST') return googleLogin(request, sql, context);
  if (path === '/api/auth/logout' && method === 'POST') return logout(request, sql);
  if (path === '/api/auth/me' && method === 'GET') {
    const user = await findSessionUser(sql, request);
    if (user) {
      await recordSessionVisit(sql, request, user.id);
      const [frozen] = await applyFreezeSafely(sql, user.id);
      if (frozen) user.last_study_date = frozen.last_study_date;
    }
    return user ? json(200, { user: userView(user) }) : json(401, { error: 'unauthenticated' });
  }
  if (path === '/api/auth/profile' && method === 'GET') {
    const user = await findSessionUser(sql, request);
    return user ? json(200, { user: userView(user) }) : json(401, { error: 'unauthenticated' });
  }
  if (path === '/api/auth/profile' && method === 'PATCH') {
    requireSameOrigin(request);
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    const updated = await updateProfile(sql, user, await readJson(request));
    return json(200, { user: userView(updated) });
  }
  if (path === '/api/auth/verify') return verifyEmail(request, sql);
  if (path === '/api/auth/reset') return resetPassword(request, sql);
  if (path === '/api/auth/password' && method === 'PATCH') return changePassword(request, sql);
  if (path === '/api/auth/avatar' || path === '/api/avatar') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    if (path === '/api/avatar') return readAvatar(request, sql);
    requireSameOrigin(request);
    return method === 'PUT' ? uploadAvatar(request, sql, user) : removeAvatar(sql, user);
  }
  if (path === '/api/auth/profile/live' && method === 'POST') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    const sealedQuery = await sealProfileQuery(user.id);
    return json(200, { sealedQuery });
  }
  if (path === '/api/auth/rewards' && method === 'POST') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    const reward = parseXpReward(await readJson(request));
    if (!reward) throw new HttpError(400, 'invalid_reward');
    // Konspekt mavzusi faqat shu mavzu testidan eng yaxshi natija >= 70% bo'lsa yakunlanadi (keyingisi ochiladi).
    if (reward.type === 'lesson' && isGatedCourse(reward.subjectId)
      && await bestTopicPercent(sql, user.id, reward.subjectId, reward.lessonId) < PASS_PERCENT) {
      throw new HttpError(403, 'topic_score_required');
    }
    return json(200, await awardXp(sql, user.id, reward));
  }
  if (path === '/api/auth/state') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    if (method === 'GET') return json(200, await readUserState(sql, user.id), { 'Cache-Control': 'no-store' });
    requireSameOrigin(request);
    const parsed = parseUserStateBody(await readJson(request, USER_STATE_MAX_CHARS + 1_000));
    if (!parsed) throw new HttpError(400, 'invalid_state');
    const saved = await writeUserState(sql, user.id, parsed);
    return json(saved.conflict ? 409 : 200, saved);
  }
  if (path === '/api/auth/attempts') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    if (method === 'GET') return json(200, await listAttempts(sql, user.id), { 'Cache-Control': 'no-store' });
    requireSameOrigin(request);
    const parsed = parseAttemptBody(await readJson(request, ATTEMPT_MAX_CHARS + 2_000));
    if (!parsed) throw new HttpError(400, 'invalid_attempt');
    return json(200, await insertAttempt(sql, user.id, parsed));
  }
  if (path === '/api/auth/progress' && method === 'GET') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    return json(200, await readLearningProgress(sql, user.id), { 'Cache-Control': 'no-store' });
  }
  if (path === '/api/leaderboard/live' && method === 'POST') {
    const user = await findSessionUser(sql, request);
    if (!user) return json(401, { error: 'unauthenticated' });
    const customNames = await ensureUserColumns(sql).then(() => true, (error) => {
      console.error('[auth] nickname column is not ready:', redactDatabaseUrlFromMessage(error?.message || error));
      return false;
    });
    const sealedQuery = await sealLeaderboardQuery(customNames);
    return json(200, { sealedQuery });
  }

  return json(404, { error: 'not_found' });
}

export async function handleAuthRequest(request, context) {
  try {
    return await handle(request, context);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    if (error instanceof RealtimeUnavailableError) return json(503, { error: 'realtime_not_configured' });
    if (error instanceof DailyXpLimitError) return json(429, { error: 'daily_xp_limit' });
    if (error?.code === '23505') return json(409, { error: 'account_conflict' });
    console.error('[auth] Request failed:', redactDatabaseUrlFromMessage(error?.message || error));
    return json(500, { error: 'internal_error' });
  }
}

export function redactDatabaseUrlFromMessage(message) {
  return String(message).replace(/postgres(?:ql)?:\/\/[^\s"'<>)]*/gi, '[database URL redacted]');
}
