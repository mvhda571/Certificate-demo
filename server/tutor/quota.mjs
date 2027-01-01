import { getDatabase } from '../platform/db.mjs';
import { isUnlimited } from './identity.mjs';

// Har bir o'quvchiga kunlik savollar limiti — Postgres'da (app_ai_usage), barcha server nusxalari uchun umumiy.
// Kun Toshkent vaqti (UTC+5) bilan 00:00 da yangilanadi.
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

let database = () => getDatabase();
let tableReady = null;
// Testlar uchun: soxta SQL funksiyasini ulash.
export function setQuotaDatabase(factory) {
  database = factory;
  tableReady = null;
}

async function db() {
  const sql = database();
  tableReady ||= sql`
    CREATE TABLE IF NOT EXISTS app_ai_usage (
      student_id text NOT NULL,
      day date NOT NULL,
      kind text NOT NULL,
      count integer NOT NULL DEFAULT 0,
      PRIMARY KEY (student_id, day, kind)
    )
  `.catch((error) => { tableReady = null; throw error; });
  await tableReady;
  return sql;
}

export function dailyLimit() {
  const value = Number.parseInt(process.env.TUTOR_DAILY_LIMIT, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

export function transcribeDailyLimit() {
  const value = Number.parseInt(process.env.TRANSCRIBE_DAILY_LIMIT, 10);
  return Number.isFinite(value) && value > 0 ? value : 20;
}

export function tashkentDay(now = Date.now()) {
  return new Date(now + TASHKENT_OFFSET_MS).toISOString().slice(0, 10);
}

// Keyingi Toshkent yarim tuni (UTC ko'rinishida).
export function nextReset(now = Date.now()) {
  const local = new Date(now + TASHKENT_OFFSET_MS);
  local.setUTCHours(24, 0, 0, 0);
  return new Date(local.getTime() - TASHKENT_OFFSET_MS).toISOString();
}

async function usedToday(student, kind, now) {
  const sql = await db();
  const [row] = await sql`SELECT count FROM app_ai_usage WHERE student_id = ${student.id} AND day = ${tashkentDay(now)} AND kind = ${kind}`;
  return Number(row?.count) || 0;
}

// Limitdan oshmasa hisobni bittaga oshiradi (bitta atomik so'rov); limit tugagan bo'lsa null.
async function take(student, kind, limit, day) {
  const sql = await db();
  const [row] = await sql`
    INSERT INTO app_ai_usage (student_id, day, kind, count) VALUES (${student.id}, ${day}, ${kind}, 1)
    ON CONFLICT (student_id, day, kind) DO UPDATE SET count = app_ai_usage.count + 1
    WHERE app_ai_usage.count < ${limit}
    RETURNING count
  `;
  return row ? Number(row.count) : null;
}

async function giveBack(student, kind, day) {
  const sql = await db();
  await sql`UPDATE app_ai_usage SET count = GREATEST(count - 1, 0) WHERE student_id = ${student.id} AND day = ${day} AND kind = ${kind}`;
}

function describe(count, now, unlimited) {
  const limit = dailyLimit();
  return {
    limit,
    used: Math.min(count, limit),
    remaining: unlimited ? null : Math.max(0, limit - count),
    resetAt: nextReset(now),
    unlimited,
  };
}

export async function getQuota(student) {
  const now = Date.now();
  if (isUnlimited(student)) return describe(0, now, true);
  return describe(await usedToday(student, 'tutor', now), now, false);
}

const accountStudent = (account) => ({
  id: `u:${account.id}`,
  kind: 'account',
  email: String(account.email || '').toLowerCase(),
  emailVerified: Boolean(account.email_verified_at),
  premiumUntil: account.premium_until || null,
});

// Admin ro'yxati uchun: bir so'rovda barcha ko'rsatilgan o'quvchilarning bugungi AI savollari.
export async function getAccountQuotas(accounts) {
  const now = Date.now();
  const students = accounts.map(accountStudent);
  let counts = new Map();
  try {
    const sql = await db();
    const rows = students.length
      ? await sql`SELECT student_id, count FROM app_ai_usage WHERE day = ${tashkentDay(now)} AND kind = 'tutor' AND student_id = ANY(${students.map((s) => s.id)})`
      : [];
    counts = new Map(rows.map((row) => [row.student_id, Number(row.count) || 0]));
  } catch (error) {
    console.error('[quota] admin read failed:', error?.message);
    return students.map((student) => ({ available: false, limit: dailyLimit(), used: null, remaining: null, resetAt: nextReset(now), unlimited: isUnlimited(student) }));
  }
  return students.map((student) => {
    const unlimited = isUnlimited(student);
    return { available: true, ...describe(unlimited ? 0 : counts.get(student.id) || 0, now, unlimited) };
  });
}

function reservation(student, kind, day) {
  let released = false;
  return async () => {
    if (released) return;
    released = true;
    await giveBack(student, kind, day);
  };
}

// Savolni oldindan band qiladi. Groq xato bersa release() chaqiriladi va savol hisobdan chiqadi.
export async function reserveQuestion(student) {
  const now = Date.now();
  if (isUnlimited(student)) return { allowed: true, quota: describe(0, now, true), release: async () => {} };
  const day = tashkentDay(now);
  const count = await take(student, 'tutor', dailyLimit(), day);
  if (count === null) return { allowed: false, quota: describe(dailyLimit(), now, false), release: async () => {} };
  return { allowed: true, quota: describe(count, now, false), release: reservation(student, 'tutor', day) };
}

// Ovozni matnga aylantirish uchun alohida kunlik limit (Whisper so'rovlari ham pullik/limitli).
export async function reserveTranscription(student) {
  const now = Date.now();
  const limit = transcribeDailyLimit();
  if (isUnlimited(student)) return { allowed: true, limit, remaining: null, release: async () => {} };
  const day = tashkentDay(now);
  const count = await take(student, 'transcribe', limit, day);
  if (count === null) return { allowed: false, limit, remaining: 0, resetAt: nextReset(now), release: async () => {} };
  return { allowed: true, limit, remaining: limit - count, release: reservation(student, 'transcribe', day) };
}

export function essayDailyLimit() {
  const value = Number.parseInt(process.env.ESSAY_DAILY_LIMIT, 10);
  return Number.isFinite(value) && value > 0 ? value : 2;
}

export function englishDailyLimit() {
  const value = Number.parseInt(process.env.ENGLISH_WRITING_DAILY_LIMIT, 10);
  return Number.isFinite(value) && value > 0 ? value : 5;
}

// Ingliz tili yozma ishi: esse va AI Tutor savollaridan alohida kunlik limit.
export async function reserveEnglishWriting(student) {
  const limit = englishDailyLimit();
  if (isUnlimited(student)) return { allowed: true, limit, release: async () => {} };
  const day = tashkentDay(Date.now());
  const count = await take(student, 'english', limit, day);
  return count === null ? { allowed: false, limit, release: async () => {} } : { allowed: true, limit, release: reservation(student, 'english', day) };
}

// Esse tekshiruvi ko'p token oladi, shuning uchun AI Tutor savollaridan alohida, kichik limit.
export async function reserveEssay(student) {
  const now = Date.now();
  const limit = essayDailyLimit();
  if (isUnlimited(student)) return { allowed: true, limit, release: async () => {} };
  const day = tashkentDay(now);
  const count = await take(student, 'essay', limit, day);
  if (count === null) return { allowed: false, limit, release: async () => {} };
  return { allowed: true, limit, release: reservation(student, 'essay', day) };
}
