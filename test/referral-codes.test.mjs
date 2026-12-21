import assert from 'node:assert/strict';
import test from 'node:test';
import { mockSql } from './telegram-helpers.mjs';

const { normalizeReferralCode, newReferralCode, ensureReferralCode, applyReferralCode, applySignupReferral } = await import('../server/platform/referral.mjs');

const INVITER = '11111111-2222-4333-8444-555555555555';

test('promo codes are normalised and generated without ambiguous characters', () => {
  assert.equal(normalizeReferralCode(' k7m-2qx '), 'K7M2QX');
  assert.equal(normalizeReferralCode('ab'), null);
  assert.equal(normalizeReferralCode("x'; drop"), null);
  for (let i = 0; i < 200; i += 1) assert.match(newReferralCode(), /^[A-HJ-NP-Z2-9]{6}$/);
});

test('an existing code is reused; a unique clash retries with another code', async () => {
  assert.equal(await ensureReferralCode(mockSql([['SELECT referral_code', () => [{ referral_code: 'ABC234' }]]]), INVITER), 'ABC234');
  let tries = 0;
  const sql = mockSql([
    ['SELECT referral_code', () => [{ referral_code: null }]],
    ['SET referral_code', () => { tries += 1; if (tries === 1) throw Object.assign(new Error('dup'), { code: '23505' }); return [{ referral_code: 'NEW234' }]; }],
  ]);
  assert.equal(await ensureReferralCode(sql, INVITER), 'NEW234');
  assert.equal(tries, 2);
});

test('a typed code records the inviter; unknown, own and too-late codes are refused', async () => {
  const routes = (updated) => [
    ['WHERE referral_code', (values) => (values[0] === 'K7M2QX' ? [{ id: INVITER }] : [])],
    ['SET referred_by', (values) => { assert.equal(values[0], INVITER); return updated; }],
    ['SET referral_rewarded_at', () => [{ referred_by: INVITER }]],
    ['premium_until', (values) => { assert.equal(values.at(-1), INVITER); return [{ id: INVITER }]; }],
    ['FROM telegram_accounts', () => []],
  ];
  assert.equal(await applyReferralCode(mockSql(routes([{ id: 'new-user' }])), 'new-user', 'k7m2qx'), 'ok');
  assert.equal(await applyReferralCode(mockSql(routes([])), 'new-user', 'K7M2QX'), 'not_allowed');
  assert.equal(await applyReferralCode(mockSql(routes([])), 'new-user', 'ZZZZZZ'), 'invalid');
  assert.equal(await applyReferralCode(mockSql(routes([])), INVITER, 'K7M2QX'), 'invalid');
  const sql = mockSql(routes([{ id: 'new-user' }]));
  await applyReferralCode(sql, 'new-user', 'K7M2QX');
  assert.ok(!sql.ran('premium_until'), 'bonus waits until the friend links Telegram');
  assert.match(sql.queries.find(({ query }) => query.includes('SET referred_by')).query, /referral_rewarded_at IS NULL AND created_at > now\(\) - interval '7 days'/);
});

test('a link with ?ref=CODE (cookie) is resolved to the inviter on sign-up', async () => {
  const sql = mockSql([
    ['WHERE referral_code', () => [{ id: INVITER }]],
    ['SET referred_by', (values) => { assert.equal(values[0], INVITER); return []; }],
  ]);
  await applySignupReferral(sql, new Request('https://example.test/', { headers: { cookie: 'cert_ref=K7M2QX' } }), 'new-user');
  assert.ok(sql.ran('SET referred_by'));
});
