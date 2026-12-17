import assert from 'node:assert/strict';
import test from 'node:test';
import { accessState } from '../server/platform/access.mjs';
import { handleAuthRequest, upsertGoogleAccountWithStatus } from '../server/platform/auth.mjs';
import {
  ensureReferralCode,
  generateReferralCode,
  linkReferral,
  MAX_REWARDED_REFERRALS,
  normalizeReferralCode,
  REFERRAL_BONUS_DAYS,
  referralSummary,
  rewardReferral,
} from '../server/platform/referrals.mjs';

// Soxta SQL: so'rov matniga qarab javob beradi va barcha so'rovlarni yozib boradi.
function fakeSql(handlers) {
  const queries = [];
  const sql = async (strings, ...values) => {
    const text = strings.join('?').replace(/\s+/g, ' ');
    queries.push({ text, values });
    for (const [pattern, result] of handlers) {
      if (!pattern.test(text)) continue;
      if (result instanceof Error) throw result;
      return typeof result === 'function' ? result(values) : result;
    }
    return [];
  };
  return { sql, queries };
}

const DAY = 24 * 60 * 60 * 1000;
const missingTable = Object.assign(new Error('relation "app_referrals" does not exist'), { code: '42P01' });

test('referral codes are 8 unambiguous characters and are normalised', () => {
  for (let index = 0; index < 200; index += 1) {
    const code = generateReferralCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
    assert.equal(normalizeReferralCode(code.toLowerCase()), code);
  }
  assert.equal(normalizeReferralCode(' abcd2345 '), 'ABCD2345');
  assert.equal(normalizeReferralCode('ABCD0OI1'), '');
  assert.equal(normalizeReferralCode('SHORT'), '');
  assert.equal(normalizeReferralCode("ABCD2345' OR 1=1"), '');
});

test('bonus days extend the free trial after it would have ended', () => {
  const now = Date.parse('2026-12-17T12:00:00Z');
  const row = { role: 'student', trial_started_at: new Date(now - 20 * DAY).toISOString() };
  assert.equal(accessState(row, now).status, 'expired');

  const bonusUntil = new Date(now + 2 * DAY).toISOString();
  const state = accessState({ ...row, bonus_access_until: bonusUntil }, now);
  assert.equal(state.status, 'trial');
  assert.equal(state.active, true);
  assert.equal(state.endsAt, bonusUntil);

  // Eski bonus sinovni qisqartirmaydi.
  const fresh = { role: 'student', trial_started_at: new Date(now - DAY).toISOString(), bonus_access_until: new Date(now - 5 * DAY).toISOString() };
  assert.equal(accessState(fresh, now).endsAt, new Date(now + 9 * DAY).toISOString());
});

test('linking ignores bad codes and never breaks sign-up', async () => {
  const empty = fakeSql([]);
  assert.equal(await linkReferral(empty.sql, 'user-2', 'bad code'), false);
  assert.equal(empty.queries.length, 0, 'an invalid code must not reach the database');

  const linked = fakeSql([[/INSERT INTO app_referrals/, [{ referrer_id: 'user-1' }]]]);
  assert.equal(await linkReferral(linked.sql, 'user-2', 'abcd2345'), true);
  const insert = linked.queries[0];
  assert.match(insert.text, /id <> \?/, 'self-referral must be excluded');
  assert.match(insert.text, /ON CONFLICT \(referred_id\) DO NOTHING/);
  assert.deepEqual(insert.values, ['user-2', 'ABCD2345', 'user-2']);

  const notMigrated = fakeSql([[/INSERT INTO app_referrals/, missingTable]]);
  assert.equal(await linkReferral(notMigrated.sql, 'user-2', 'ABCD2345'), false);
});

test('reward is given once, for both sides, and only after the friend studies', async () => {
  const claimed = fakeSql([[/WITH claimed AS/, [{ claimed: 1, referrer_rewarded: 1, extended: 2 }]]]);
  assert.equal(await rewardReferral(claimed.sql, 'user-2'), REFERRAL_BONUS_DAYS);
  const query = claimed.queries[0];
  assert.match(query.text, /rewarded_at IS NULL/, 'a referral must only pay out once');
  assert.ok(query.values.includes(MAX_REWARDED_REFERRALS), 'the referrer cap must be applied');
  assert.ok(query.values.includes('user-2'));

  const already = fakeSql([[/WITH claimed AS/, [{ claimed: 0, referrer_rewarded: 0, extended: 0 }]]]);
  assert.equal(await rewardReferral(already.sql, 'user-2'), 0);

  const notMigrated = fakeSql([[/WITH claimed AS/, missingTable]]);
  assert.equal(await rewardReferral(notMigrated.sql, 'user-2'), 0);
});

test('a referral code is created once and the summary counts friends', async () => {
  const { sql, queries } = fakeSql([
    [/SET referral_code = \?/, (values) => [{ referral_code: values[0] }]],
    [/FROM app_referrals WHERE referrer_id/, [{ invited: 4, active: 2, rewarded: 2 }]],
  ]);
  const summary = await referralSummary(sql, { id: 'user-1', referral_code: null });
  assert.match(summary.code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.deepEqual({ ...summary, code: 'X' }, {
    code: 'X', invited: 4, active: 2, rewarded: 2, bonusDays: REFERRAL_BONUS_DAYS, earnedDays: 2 * REFERRAL_BONUS_DAYS, maxRewarded: MAX_REWARDED_REFERRALS,
  });
  assert.match(queries[0].text, /referral_code IS NULL/, 'an existing code must never be overwritten');

  const existing = fakeSql([]);
  assert.equal(await ensureReferralCode(existing.sql, { id: 'user-1', referral_code: 'ABCD2345' }), 'ABCD2345');
  assert.equal(existing.queries.length, 0);
});

test('only a brand-new Google account counts as created', async () => {
  const brandNew = fakeSql([
    [/WHERE google_subject = \?/, []],
    [/SELECT id, email_verified_at FROM app_users/, []],
    [/INSERT INTO app_users/, [{ id: 'user-2', status: 'active' }]],
  ]);
  assert.equal((await upsertGoogleAccountWithStatus(brandNew.sql, { sub: 'g-2', email: 'new@example.com', name: 'New' })).created, true);

  const linkedLocal = fakeSql([
    [/WHERE google_subject = \?/, []],
    [/SELECT id, email_verified_at FROM app_users/, [{ id: 'user-1', email_verified_at: new Date() }]],
    [/INSERT INTO app_users/, [{ id: 'user-1', status: 'active' }]],
  ]);
  assert.equal((await upsertGoogleAccountWithStatus(linkedLocal.sql, { sub: 'g-1', email: 'old@example.com', name: 'Old' })).created, false);

  const returning = fakeSql([
    [/WHERE google_subject = \?/, [{ id: 'user-3', display_name: 'Ret' }]],
    [/UPDATE app_users/, [{ id: 'user-3', status: 'active' }]],
  ]);
  assert.equal((await upsertGoogleAccountWithStatus(returning.sql, { sub: 'g-3', email: 'r@example.com', name: 'Ret' })).created, false);
});

test('referral endpoint only answers GET', async () => {
  const response = await handleAuthRequest(new Request('https://academy.example/api/auth/referral', { method: 'POST' }));
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET');
});
