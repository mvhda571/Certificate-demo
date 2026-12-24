import { promisify } from 'node:util';
import { randomBytes, scrypt as callbackScrypt, timingSafeEqual } from 'node:crypto';

const scrypt = promisify(callbackScrypt);
const KEY_LENGTH = 64;
const COST = 32768;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 1;
const MAX_MEMORY = 64 * 1024 * 1024;

export const PASSWORD_MIN_LENGTH = 8;

export function isValidPassword(password) {
  return typeof password === 'string'
    && password.length >= PASSWORD_MIN_LENGTH
    && Buffer.byteLength(password, 'utf8') <= 128;
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELIZATION,
    maxmem: MAX_MEMORY,
  });
  return [
    'scrypt',
    COST,
    BLOCK_SIZE,
    PARALLELIZATION,
    salt.toString('base64url'),
    hash.toString('base64url'),
  ].join('$');
}

export async function verifyPassword(password, encodedHash) {
  const [algorithm, cost, blockSize, parallelization, saltText, hashText, extra] = String(encodedHash || '').split('$');
  if (
    algorithm !== 'scrypt'
    || Number(cost) !== COST
    || Number(blockSize) !== BLOCK_SIZE
    || Number(parallelization) !== PARALLELIZATION
    || !saltText
    || !hashText
    || extra !== undefined
  ) return false;

  const salt = Buffer.from(saltText, 'base64url');
  const expected = Buffer.from(hashText, 'base64url');
  if (salt.length !== 16 || expected.length !== KEY_LENGTH) return false;

  const actual = await scrypt(password, salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELIZATION,
    maxmem: MAX_MEMORY,
  });
  return timingSafeEqual(actual, expected);
}
