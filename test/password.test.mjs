import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, isValidPassword, verifyPassword } from '../server/platform/password.mjs';

test('password policy requires at least 8 characters and no more than 128 UTF-8 bytes', () => {
  assert.equal(isValidPassword('7-chars'), false);
  assert.equal(isValidPassword('8-chars!'), true);
  assert.equal(isValidPassword('é'.repeat(65)), false);
});

test('password hashes verify only the original password', async () => {
  const hash = await hashPassword('a-long-example-password');
  assert.notEqual(hash, 'a-long-example-password');
  assert.equal(await verifyPassword('a-long-example-password', hash), true);
  assert.equal(await verifyPassword('a-different-password', hash), false);
});

test('malformed password hashes are rejected', async () => {
  assert.equal(await verifyPassword('password', 'not-a-scrypt-hash'), false);
});
