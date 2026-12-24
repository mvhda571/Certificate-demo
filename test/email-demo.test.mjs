import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { DEMO_COUNT, DEMO_SUBJECTS, demoQuestions } from '../server/content/demo.mjs';
import { accessState, needsEmailCode } from '../server/platform/access.mjs';
import { handleContentRequest } from '../server/platform/content.mjs';
import { confirmEmailCode, isEmailCodeSkipped, sendEmailCode } from '../server/platform/emailVerify.mjs';
import { sendResetCode } from '../server/platform/passwordReset.mjs';

const realFetch = globalThis.fetch;
const on = () => { process.env.BREVO_API_KEY = 'k'; process.env.EMAIL_FROM = 'noreply@example.test'; };
afterEach(() => { globalThis.fetch = realFetch; delete process.env.BREVO_API_KEY; delete process.env.EMAIL_FROM; });
const user = { id: 'u1', email: 'a@b.uz', role: 'student', created_at: new Date(), email_verified_at: null, onboarding_completed: false };

function fakeDb() {
  const state = { row: null, verified: false };
  const sql = async (strings, ...values) => {
    const q = strings.join('?');
    if (q.includes('CREATE TABLE')) return [];
    if (q.includes('INSERT INTO app_email_codes')) { if (state.row?.fresh) return []; state.row = { hash: values[1], attempts: 0, fresh: true, skipped: state.row?.skipped || false }; return [{ user_id: 'u1' }]; }
    if (q.includes('SET skipped')) { state.row.skipped = true; return []; }
    if (q.includes('SELECT skipped')) return state.row ? [{ skipped: state.row.skipped }] : [];
    if (q.includes('SET attempts')) return state.row && state.row.attempts < values[1] ? (state.row.attempts += 1, [{ user_id: 'u1' }]) : [];
    if (q.includes('DELETE') && q.includes('code_hash')) { if (state.row?.hash !== values[1]) return []; state.row = null; return [{ user_id: 'u1' }]; }
    if (q.includes('DELETE')) { state.row = null; return []; }
    if (q.includes('email_verified_at = now()')) { state.verified = true; return [{ ...user, email_verified_at: new Date() }]; }
    if (q.includes('SELECT u.id')) return [{ id: 'u1', linked: false }];
    if (q.includes('INSERT INTO app_password_resets')) return [];
    throw new Error(q);
  };
  return { sql, state };
}
function brevo(status = 201, body = {}) {
  const mails = [];
  globalThis.fetch = async (url, init) => { mails.push({ url, headers: init.headers, ...JSON.parse(init.body) }); return new Response(JSON.stringify(body), { status }); };
  return mails;
}

test('email kaliti yo‘q bo‘lsa tasdiqlash o‘chiq; yoqilganda faqat yangi lokal akkauntga tegishli', () => {
  assert.equal(needsEmailCode(user), false);
  assert.equal(accessState(user).status, 'trial');
  on();
  assert.equal(needsEmailCode(user), true);
  assert.equal(accessState(user).active, false);
  assert.equal(needsEmailCode({ ...user, onboarding_completed: true }), false);
  assert.equal(needsEmailCode({ ...user, email_verified_at: new Date() }), false);
  assert.equal(needsEmailCode({ ...user, role: 'admin' }), false);
  assert.equal(accessState({ created_at: new Date() }).status, 'trial');
});

test('email kodi: yuboriladi, ochiq saqlanmaydi, 60 soniyada qayta ketmaydi va bir marta ishlaydi', async () => {
  on(); const mails = brevo(); const { sql, state } = fakeDb();
  assert.equal(await sendEmailCode(sql, user, 'ru'), 'sent');
  assert.equal(await sendEmailCode(sql, user, 'ru'), 'sent');
  assert.equal(mails.length, 1);
  assert.equal(mails[0].to[0].email, 'a@b.uz');
  assert.match(mails[0].subject, /Код подтверждения/);
  const code = mails[0].subject.slice(0, 6);
  assert.match(code, /^\d{6}$/);
  assert.ok(!state.row.hash.includes(code));
  assert.equal(await confirmEmailCode(sql, 'u1', code === '000000' ? '000001' : '000000'), null);
  assert.ok((await confirmEmailCode(sql, 'u1', code)).email_verified_at);
  assert.equal(await confirmEmailCode(sql, 'u1', code), null);
});

test('email kodi: 5 ta xatodan keyin to‘g‘ri kod ham o‘tmaydi', async () => {
  on(); const mails = brevo(); const { sql } = fakeDb();
  await sendEmailCode(sql, user);
  const code = mails[0].subject.slice(0, 6);
  for (let i = 0; i < 5; i += 1) await confirmEmailCode(sql, 'u1', code === '000000' ? '000001' : '000000');
  assert.equal(await confirmEmailCode(sql, 'u1', code), null);
});

test('email xizmati ishlamasa o‘quvchi to‘silmaydi; manzil noto‘g‘ri bo‘lsa o‘tkazilmaydi', async () => {
  on(); const { sql } = fakeDb();
  brevo(402, { message: 'You have reached your daily limit' });
  assert.equal(await sendEmailCode(sql, user), 'skipped');
  assert.equal(await isEmailCodeSkipped(sql, 'u1'), true);
  const other = fakeDb();
  brevo(400, { code: 'invalid_parameter', message: 'email is not valid in to' });
  assert.equal(await sendEmailCode(other.sql, user), 'invalid');
  assert.equal(await isEmailCodeSkipped(other.sql, 'u1'), false);
});

test('parolni tiklash kodi Telegramsiz ham emailga boradi', async () => {
  on(); const mails = brevo();
  assert.equal(await sendResetCode(fakeDb().sql, 'a@b.uz', 'uz'), true);
  assert.equal(mails.length, 1);
});

const post = (body) => new Request('https://x.test/api/tests/demo', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://x.test', Host: 'x.test' }, body: JSON.stringify(body) });
test('sinov savollari: kirmasdan ochiladi, javob oldindan ko‘rinmaydi, faqat shu 5 ta savol baholanadi', async () => {
  for (const subject of DEMO_SUBJECTS) {
    const picked = demoQuestions(subject);
    assert.equal(new Set(picked.map((q) => q.id)).size, DEMO_COUNT);
    const response = await handleContentRequest(new Request(`https://x.test/api/tests/demo?subject=${subject}`));
    const { questions } = await response.json();
    assert.equal(questions.length, DEMO_COUNT);
    for (const q of questions) { assert.equal(q.options.length, 4); assert.ok(!('answer' in q) && !('explanation' in q)); }
    const graded = await (await handleContentRequest(post({ subject, answers: [...picked.slice(0, 4).map((q) => q.answer), null] }))).json();
    assert.deepEqual([graded.earned, graded.max, graded.details.length], [4, 5, 5]);
    assert.ok(graded.details.every((d) => d.explanation));
  }
  assert.equal((await handleContentRequest(new Request('https://x.test/api/tests/demo?subject=__proto__'))).status, 404);
  assert.equal((await handleContentRequest(post({ subject: 'tarix', answers: Array(6).fill(0) }))).status, 400);
});
