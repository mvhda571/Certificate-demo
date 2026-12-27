import assert from 'node:assert/strict';
import test from 'node:test';
import { handleAuthRequest } from '../server/platform/auth.mjs';
import { redactDatabaseUrlFromMessage } from '../server/platform/db.mjs';

test('database URLs are redacted from server error messages', () => {
  const message = 'Invalid connection string: postgresql://owner:secret@db.example/database?sslmode=require';
  assert.equal(redactDatabaseUrlFromMessage(message), 'Invalid connection string: [database URL redacted]');
});

test('auth endpoints fail closed when the database is not configured', async () => {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const response = await handleAuthRequest(new Request('https://academy.example/api/auth/me'));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'backend_not_configured' });
  } finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
});

test('unknown auth routes return not found without connecting to a database', async () => {
  const response = await handleAuthRequest(new Request('https://academy.example/api/auth/unknown'));
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'not_found' });
});

test('profile live endpoint reports missing Realtime configuration', async () => {
  const previousDatabaseUrl = process.env.DATABASE_URL;
  const previousRealtimeSecret = process.env.NEON_REALTIME_SECRET;
  process.env.DATABASE_URL = 'postgresql://user:password@localhost/database';
  delete process.env.NEON_REALTIME_SECRET;
  try {
    const response = await handleAuthRequest(new Request('https://academy.example/api/auth/profile/live', {
      method: 'POST',
      headers: { origin: 'https://academy.example' },
    }));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'realtime_not_configured' });
  } finally {
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousRealtimeSecret === undefined) delete process.env.NEON_REALTIME_SECRET;
    else process.env.NEON_REALTIME_SECRET = previousRealtimeSecret;
  }
});
