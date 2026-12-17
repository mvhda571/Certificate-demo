import assert from 'node:assert/strict';
import test from 'node:test';
import { baseRoutes, fakeApi, mockSql, textUpdate } from './telegram-helpers.mjs';

const { createBot } = await import('../server/telegram/bot.mjs');
const { jobQueue } = await import('../server/telegram/jobs.mjs');
const { runTutorJob, collectTutorAnswer } = await import('../server/telegram/tutor.mjs');
const { useTelegramApi } = await import('../server/telegram/notify.mjs');
const { latexToText, splitMessage } = await import('../server/telegram/util.mjs');
const { TEXTS } = await import('../server/telegram/texts.mjs');
const { replyToFeedback } = await import('../server/platform/admin.mjs');

const expired = { id: 'u1', status: 'active', role: 'student', language: 'uz', display_name: 'Ali', trial_started_at: '2020-01-01T00:00:00Z', premium_until: null };
const active = { ...expired, trial_started_at: new Date().toISOString() };

function ndjson(events) {
  return new Response(events.map((event) => JSON.stringify(event)).join('\n'), { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
}

test('an expired student writing to the AI Tutor is refused and nothing reaches the AI', async () => {
  const jobs = [];
  const original = jobQueue.enqueue;
  jobQueue.enqueue = async (job) => { jobs.push(job); };
  try {
    // Sessiya hali "tutor" holatida (masalan, sinov suhbat davomida tugagan).
    const sql = mockSql(baseRoutes(expired, { state: 'tutor', data: {} }));
    const bot = createBot({ sql });
    const calls = fakeApi(bot);
    await bot.handleUpdate(textUpdate(40, 42, 'Pifagor teoremasi nima?'));

    assert.equal(jobs.length, 0);
    const message = calls.find(({ method }) => method === 'sendMessage').payload;
    assert.match(message.text, /sinov muddati tugagan/);
    assert.equal(message.reply_markup.inline_keyboard[0][0].callback_data, 'premium');
  } finally {
    jobQueue.enqueue = original;
  }
});

test('the background job re-checks the subscription before calling the tutor', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chatId, text) => { sent.push(text); }, sendChatAction: async () => {} });
  let called = 0;
  const sql = mockSql([
    ['FROM app_users WHERE id', () => [expired]],
    ['SELECT chat_id FROM telegram_accounts', () => [{ chat_id: 42 }]],
  ]);
  await runTutorJob(sql, { chatId: 42, userId: 'u1', text: 'savol', lang: 'uz' }, { handleTutorRequest: async () => { called += 1; } });

  assert.equal(called, 0);
  assert.match(sent[0], /sinov muddati tugagan/);
});

test('an active student gets the answer as plain text with the remaining daily questions', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chatId, text) => { sent.push(text); }, sendChatAction: async () => {} });
  let student;
  const sql = mockSql([
    ['FROM app_users WHERE id', () => [active]],
    ['SELECT chat_id FROM telegram_accounts', () => [{ chat_id: 42 }]],
  ]);
  await runTutorJob(sql, { chatId: 42, userId: 'u1', text: 'kvadrat', lang: 'uz' }, {
    handleTutorRequest: async (request, internal) => {
      student = internal.student;
      return ndjson([
        { type: 'quota', limit: 10, remaining: 7, unlimited: false },
        { type: 'delta', text: '**Javob:** $x^2 + \\frac{1}{2}$ ' },
        { type: 'delta', text: 'va $$\\sqrt{16} = 4$$' },
        { type: 'done' },
      ]);
    },
  });

  // Limit sayt bilan umumiy: student id saytdagi identifyStudent bilan bir xil.
  assert.equal(student.id, 'u:u1');
  assert.equal(sent.length, 1);
  assert.equal(sent[0], 'Javob: x² + (1)/(2) va √(16) = 4\n\nBugun qolgan savollar: 7/10');
});

test('tutor errors such as the daily limit are explained to the student', async () => {
  const response = new Response(JSON.stringify({ code: 'daily_limit', quota: { remaining: 0 } }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  assert.deepEqual(await collectTutorAnswer(response), { error: 'daily_limit', quota: { remaining: 0 } });
});

test('LaTeX and Markdown become readable plain text; long answers are split under 4096 characters', () => {
  assert.equal(latexToText('\\( a \\le b \\cdot \\pi \\)'), 'a ≤ b · π');
  assert.equal(latexToText('## Sarlavha\n- $\\alpha^{n}$'), 'Sarlavha\n• αⁿ');
  const parts = splitMessage(`${'a'.repeat(3000)}\n\n${'b'.repeat(3000)}`);
  assert.equal(parts.length, 2);
  assert.ok(parts.every((part) => part.length <= 4096));
});

test('ru and en translations cover every Uzbek text with the same placeholders', () => {
  const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const lang of ['ru', 'en']) {
    for (const [key, text] of Object.entries(TEXTS.uz)) {
      assert.ok(TEXTS[lang][key], `${lang}.${key}`);
      assert.deepEqual(placeholders(TEXTS[lang][key]), placeholders(text), `${lang}.${key}`);
    }
  }
});

test('an admin reply to feedback (website or bot) reaches the student in Telegram', async () => {
  const sent = [];
  useTelegramApi({ sendMessage: async (chatId, text) => { sent.push({ chatId, text }); } });
  const sql = mockSql([
    ['UPDATE app_feedback', () => [{ id: 'f1', user_id: 'u1', message: 'Xato <bor>', status: 'resolved', admin_reply: 'Tuzatdik' }]],
    ['SELECT chat_id, language FROM telegram_accounts', () => [{ chat_id: 900, language: 'uz' }]],
  ]);
  await replyToFeedback(sql, { id: 'admin-1' }, { id: '11111111-2222-4333-8444-555555555555', reply: 'Tuzatdik' });

  assert.equal(sent.length, 1);
  assert.equal(sent[0].chatId, 900);
  assert.match(sent[0].text, /Xato &lt;bor&gt;/);
  assert.match(sent[0].text, /Tuzatdik/);
});
