import assert from 'node:assert/strict';
import test from 'node:test';
import { textbookGate } from '../netlify/edge-functions/textbooks.mjs';
import { hashSessionToken } from '../server/platform/session.mjs';

const pdf = (cookie) => new Request('https://certificate-academy.uz/textbooks/tarix-5.pdf', { headers: cookie ? { cookie } : {} });
const context = { next: async () => new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } }) };
const sessionSql = (validHash) => async (strings, ...values) => {
  assert.match(strings.join('?'), /FROM app_sessions s/);
  return values[0] === validHash ? [{ '?column?': 1 }] : [];
};

test('textbook PDFs are refused without a session cookie', async () => {
  const response = await textbookGate(pdf(), context, sessionSql('x'));
  assert.equal(response.status, 401);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.doesNotMatch(await response.text(), /%PDF/);
});

test('textbook PDFs are refused for an unknown or expired session', async () => {
  const response = await textbookGate(pdf('__Host-certificate_session=stolen'), context, sessionSql(hashSessionToken('real')));
  assert.equal(response.status, 401);
});

test('textbook PDFs are served for a valid session with the same hash as the API', async () => {
  const response = await textbookGate(pdf('a=1; __Host-certificate_session=real'), context, sessionSql(hashSessionToken('real')));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, max-age=3600');
  assert.equal(await response.text(), '%PDF-1.7');
});

test('textbook gate fails closed when the database is unavailable', async () => {
  const broken = async () => { throw new Error('down'); };
  assert.equal((await textbookGate(pdf('__Host-certificate_session=real'), context, broken)).status, 503);
  assert.equal((await textbookGate(pdf('__Host-certificate_session=real'), context, null)).status, 503);
});
