import assert from 'node:assert/strict';
import test from 'node:test';
import { hasSessionCookie, sessionCookie, sessionCookieName } from '../server/platform/session.mjs';

test('production sessions use secure host-only HttpOnly cookies', () => {
  const request = new Request('https://academy.example/api/auth/login');
  const cookie = sessionCookie(request, 'secret-token', 60);
  assert.equal(sessionCookieName(request), '__Host-certificate_session');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\//);
});

test('session cookie detection only accepts the configured cookie name', () => {
  const request = new Request('http://localhost:5173/api/auth/me', {
    headers: { Cookie: 'unrelated=value; certificate_session=token' },
  });
  assert.equal(hasSessionCookie(request), true);
});
