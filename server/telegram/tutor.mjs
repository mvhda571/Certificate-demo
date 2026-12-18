import { accessState } from '../platform/access.mjs';
import { handleTutorRequest } from '../tutor/handler.mjs';
import { getQuota } from '../tutor/quota.mjs';
import { enqueueJob } from './jobs.mjs';
import { safeSend } from './notify.mjs';
import { setSession } from './store.mjs';
import { t } from './texts.mjs';
import { requireActive } from './ui.mjs';
import { latexToText, redact, splitMessage } from './util.mjs';

// 🤖 AI Tutor: savol webhook'da qabul qilinadi, javob background funksiyada saytdagi handleTutorRequest bilan olinadi.
// Kunlik limit sayt bilan umumiy (bitta student id). internal.student obuna tekshiruvini chetlab o'tadi, shuning uchun
// obuna (accessState) shu yerda — webhook'da ham, background'da ham — tekshiriladi.

const MAX_QUESTION = 4000;

// identifyStudent() bilan bir xil shakl: limit kaliti `u:<id>` sayt bilan mos.
export const studentFor = (account) => ({
  id: `u:${account.id}`,
  kind: 'account',
  email: String(account.email || '').toLowerCase(),
  emailVerified: Boolean(account.email_verified_at),
  premiumUntil: account.premium_until || null,
  access: accessState(account),
});

const remainingText = (lang, quota) => (quota?.unlimited || quota?.remaining === null || quota?.remaining === undefined
  ? ''
  : t(lang, 'tutorRemaining', { remaining: quota.remaining, limit: quota.limit }));

async function openTutor(ctx) {
  let quota = null;
  try {
    quota = await getQuota(studentFor(ctx.account));
  } catch (error) {
    console.warn('[telegram] quota read failed:', redact(error?.message));
  }
  await setSession(ctx.sql, ctx.chat.id, 'tutor');
  const remaining = remainingText(ctx.lang, quota);
  return ctx.reply(`${ctx.tr('tutorIntro')}${remaining ? `\n${remaining}` : ''}`);
}

async function askTutor(ctx) {
  // Obuna tugagan bo'lsa savol background'ga umuman yuborilmaydi.
  if (!ctx.account || !accessState(ctx.account).active) {
    await setSession(ctx.sql, ctx.chat.id, 'idle');
    return requireActive(() => undefined)(ctx);
  }
  const text = ctx.message.text.trim();
  if (text.length < 2) return ctx.reply(ctx.tr('tutorIntro'));
  if (text.length > MAX_QUESTION) return ctx.reply(ctx.tr('tutorTooLong'));
  await ctx.replyWithChatAction('typing').catch(() => {});
  try {
    await enqueueJob({ job: 'tutor', chatId: ctx.chat.id, userId: ctx.account.id, text, lang: ctx.lang });
  } catch (error) {
    console.error('[telegram] tutor enqueue failed:', redact(error?.message));
    return ctx.reply(ctx.tr('error'));
  }
  return undefined;
}

// handleTutorRequest javobini (NDJSON oqimi yoki JSON xato) o'qiydi.
export async function collectTutorAnswer(response) {
  if (!response.headers.get('content-type')?.includes('ndjson')) {
    const body = await response.json().catch(() => ({}));
    return { error: body.code || `status_${response.status}`, quota: body.quota || null };
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let answer = '';
  let quota = null;
  let error = null;
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const lines = buffer.split('\n');
    buffer = done ? '' : lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const event = JSON.parse(line);
        if (event.type === 'delta') answer += event.text;
        else if (event.type === 'quota') quota = event;
        else if (event.type === 'error') error = event.code || 'failed';
      } catch {
        // to'liq bo'lmagan qator
      }
    }
    if (done) break;
  }
  return { answer, quota, error: answer ? null : error || 'empty' };
}

const ERROR_KEYS = { daily_limit: 'tutorDailyLimit', subscription_required: 'accessExpired', rate_limited: 'tutorBusy', status_429: 'tutorBusy' };

export async function runTutorJob(sql, { chatId, userId, text, lang }, deps = {}) {
  const [account] = await sql`
    SELECT id, email, email_verified_at, role, status, premium_until, trial_started_at, created_at
    FROM app_users WHERE id = ${userId}
  `;
  const [link] = await sql`SELECT chat_id FROM telegram_accounts WHERE chat_id = ${chatId} AND user_id = ${userId}`;
  if (!account || !link || account.status !== 'active') return;
  const send = (message) => safeSend(sql, chatId, (api) => api.sendMessage(chatId, message));
  if (!accessState(account).active) {
    await send(t(lang, 'accessExpired'));
    return;
  }

  // "yozmoqda..." holati javob tayyor bo'lguncha har 4 soniyada yangilanadi.
  const typing = () => safeSend(sql, chatId, (api) => api.sendChatAction(chatId, 'typing'));
  await typing();
  const timer = setInterval(typing, 4000);
  let result;
  try {
    const request = new Request('https://telegram.internal/api/tutor', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: String(text).slice(0, MAX_QUESTION) }], webSearch: false, language: lang }),
    });
    const response = await (deps.handleTutorRequest || handleTutorRequest)(request, { student: studentFor(account) });
    result = await collectTutorAnswer(response);
  } finally {
    clearInterval(timer);
  }

  if (result.error) {
    await send(t(lang, ERROR_KEYS[result.error] || 'tutorFailed'));
    return;
  }
  const parts = splitMessage(latexToText(result.answer));
  const footer = remainingText(lang, result.quota);
  if (footer) {
    const last = parts.length - 1;
    if (parts[last].length + footer.length + 2 <= 4096) parts[last] = `${parts[last]}\n\n${footer}`;
    else parts.push(footer);
  }
  for (const part of parts) await send(part);
}

export function registerTutor(bot, stateHandlers) {
  stateHandlers.tutor = askTutor;
  return requireActive(openTutor);
}
