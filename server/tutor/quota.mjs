import { Redis } from '@upstash/redis';
import { isUnlimited } from './identity.mjs';

// Har bir o'quvchiga kunlik savollar limiti. Kun Toshkent vaqti (UTC+5) bilan 00:00 da yangilanadi.
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const KEY_TTL_SECONDS = 48 * 60 * 60;
const REDIS_RETRY_DELAY_MS = 30 * 1000;

let redis;
let warnedMemory = false;
let redisUnavailableUntil = 0;
const memory = new Map();

function store() {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  if (!redis && !warnedMemory) {
    console.warn('[quota] UPSTASH_REDIS_REST_URL/TOKEN yo‘q — kunlik limit xotirada saqlanadi (server qayta ishga tushsa nolga tushadi, nusxalar o‘rtasida umumiy emas).');
    warnedMemory = true;
  }
  return redis;
}

function markRedisUnavailable(operation, error) {
  if (Date.now() >= redisUnavailableUntil) {
    console.error(`[quota] Upstash ${operation} failed (${error?.name || 'Error'}); temporarily using per-instance memory. Daily limits may not be shared across server instances.`);
  }
  redisUnavailableUntil = Date.now() + REDIS_RETRY_DELAY_MS;
}

function memoryStorageMode() {
  return store() ? 'memory-fallback' : 'memory';
}

function activeStore() {
  const client = store();
  return client && Date.now() >= redisUnavailableUntil ? client : null;
}

export function dailyLimit() {
  const value = Number.parseInt(process.env.TUTOR_DAILY_LIMIT, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

export function quotaStorageMode() {
  return store() ? (Date.now() < redisUnavailableUntil ? 'memory-fallback' : 'upstash') : 'memory';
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

const quotaKey = (student, now) => `tutor:${student.id}:${tashkentDay(now)}`;

async function readCount(key) {
  const client = activeStore();
  if (client) {
    try {
      return { count: Number(await client.get(key)) || 0, storage: 'upstash' };
    } catch (error) {
      markRedisUnavailable('read', error);
    }
  }
  const entry = memory.get(key);
  return {
    count: entry && entry.expiresAt > Date.now() ? entry.count : 0,
    storage: memoryStorageMode(),
  };
}

async function increment(key) {
  const client = activeStore();
  if (client) {
    try {
      const count = await client.incr(key);
      if (count === 1) {
        try {
          await client.expire(key, KEY_TTL_SECONDS);
        } catch (error) {
          console.error(`[quota] Upstash expiry update failed (${error?.name || 'Error'}); quota count was still recorded.`);
        }
      }
      return { count, storage: 'upstash' };
    } catch (error) {
      markRedisUnavailable('increment', error);
    }
  }
  const entry = memory.get(key);
  const count = (entry && entry.expiresAt > Date.now() ? entry.count : 0) + 1;
  memory.set(key, { count, expiresAt: Date.now() + KEY_TTL_SECONDS * 1000 });
  return { count, storage: memoryStorageMode() };
}

async function decrement(key, storage) {
  if (storage === 'upstash') {
    try {
      await store().decr(key);
      return;
    } catch (error) {
      markRedisUnavailable('decrement', error);
      return;
    }
  }
  const entry = memory.get(key);
  if (entry && entry.count > 0) entry.count -= 1;
}

function describe(count, now, unlimited, storage) {
  const limit = dailyLimit();
  return {
    limit,
    used: Math.min(count, limit),
    remaining: unlimited ? null : Math.max(0, limit - count),
    resetAt: nextReset(now),
    unlimited,
    storage,
  };
}

export async function getQuota(student) {
  const now = Date.now();
  const unlimited = isUnlimited(student);
  if (unlimited) return describe(0, now, true, quotaStorageMode());
  const result = await readCount(quotaKey(student, now));
  return describe(result.count, now, false, result.storage);
}

const accountStudent = (account) => ({
  id: `u:${account.id}`,
  kind: 'account',
  email: String(account.email || '').toLowerCase(),
  emailVerified: Boolean(account.email_verified_at),
  premiumUntil: account.premium_until || null,
});

export async function getAccountQuotas(accounts) {
  const now = Date.now();
  const client = activeStore();
  if (!client) {
    return accounts.map((account) => {
      const student = accountStudent(account);
      const unlimited = isUnlimited(student);
      return {
        available: false,
        source: memoryStorageMode(),
        limit: dailyLimit(),
        used: null,
        remaining: null,
        resetAt: nextReset(now),
        unlimited,
      };
    });
  }

  const records = accounts.map((account) => {
    const student = accountStudent(account);
    return { student, unlimited: isUnlimited(student) };
  });
  const limitedIndexes = records
    .map((record, index) => record.unlimited ? -1 : index)
    .filter((index) => index >= 0);
  const keys = limitedIndexes.map((index) => quotaKey(records[index].student, now));
  let values = [];
  try {
    values = keys.length ? await client.mget(...keys) : [];
  } catch (error) {
    markRedisUnavailable('multi-read', error);
    return records.map((record) => ({
      available: false,
      source: 'memory-fallback',
      limit: dailyLimit(),
      used: null,
      remaining: null,
      resetAt: nextReset(now),
      unlimited: record.unlimited,
    }));
  }
  const counts = new Map(limitedIndexes.map((index, valueIndex) => [index, Number(values[valueIndex]) || 0]));

  return records.map((record, index) => ({
    available: true,
    source: 'upstash',
    ...describe(record.unlimited ? 0 : counts.get(index) || 0, now, record.unlimited, 'upstash'),
  }));
}

// Savolni oldindan band qiladi. Groq xato bersa release() chaqiriladi va savol hisobdan chiqadi.
export async function reserveQuestion(student) {
  const now = Date.now();
  if (isUnlimited(student)) {
    return { allowed: true, quota: describe(0, now, true, quotaStorageMode()), release: async () => {} };
  }
  const key = quotaKey(student, now);
  const result = await increment(key);
  if (result.count > dailyLimit()) {
    await decrement(key, result.storage);
    return { allowed: false, quota: describe(dailyLimit(), now, false, result.storage), release: async () => {} };
  }
  let released = false;
  return {
    allowed: true,
    quota: describe(result.count, now, false, result.storage),
    release: async () => {
      if (released) return;
      released = true;
      await decrement(key, result.storage);
    },
  };
}

// Ovozni matnga aylantirish uchun alohida kunlik limit (Whisper so'rovlari ham pullik/limitli).
export function transcribeDailyLimit() {
  const value = Number.parseInt(process.env.TRANSCRIBE_DAILY_LIMIT, 10);
  return Number.isFinite(value) && value > 0 ? value : 20;
}

export async function reserveTranscription(student) {
  const now = Date.now();
  const limit = transcribeDailyLimit();
  if (isUnlimited(student)) return { allowed: true, limit, remaining: null, release: async () => {} };
  const key = `transcribe:${student.id}:${tashkentDay(now)}`;
  const result = await increment(key);
  if (result.count > limit) {
    await decrement(key, result.storage);
    return { allowed: false, limit, remaining: 0, resetAt: nextReset(now), release: async () => {} };
  }
  let released = false;
  return {
    allowed: true,
    limit,
    remaining: limit - result.count,
    release: async () => {
      if (released) return;
      released = true;
      await decrement(key, result.storage);
    },
  };
}
