import { DatabaseUnavailableError, getDatabase } from '../platform/db.mjs';
import { acknowledge, createBot } from './bot.mjs';
import { markUpdateSeen } from './store.mjs';
import { redact, secretMatches, webhookSecret } from './util.mjs';

const MAX_BODY_CHARS = 1_000_000;
let cachedBot;
let cold = true;

const reply = (status, body = 'ok') => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

// POST /api/telegram/webhook. Sir noto'g'ri bo'lsa 401; takroriy update_id ishlatilmaydi;
// qayta ishlashda xato bo'lsa ham 200 (aks holda Telegram update'ni cheksiz qayta yuboradi).
export async function handleTelegramWebhook(request, deps = {}) {
  if (request.method !== 'POST') return reply(405, 'method_not_allowed');
  if (!secretMatches(webhookSecret(), request.headers.get('x-telegram-bot-api-secret-token') || '')) {
    return reply(401, 'unauthorized');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) return reply(413, 'too_large');
  let update;
  try {
    update = JSON.parse(text);
  } catch {
    return reply(400, 'invalid_json');
  }
  if (!Number.isSafeInteger(update?.update_id)) return reply(400, 'invalid_update');

  const started = Date.now();
  const timing = { kind: update.callback_query ? 'button' : 'message', cold };
  cold = false;
  let ack;
  try {
    const sql = deps.sql || getDatabase();
    const bot = deps.bot || (cachedBot ||= createBot({ sql }));
    ack = acknowledge(bot, update).then(() => { timing.ackMs = Date.now() - started; });
    const firstTime = await markUpdateSeen(sql, update.update_id);
    timing.dbMs = Date.now() - started;
    if (!firstTime) return reply(200, 'duplicate');
    await bot.handleUpdate(update);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) return reply(503, 'backend_not_configured');
    console.error('[telegram] update failed:', redact(error?.message || error));
  } finally {
    // Funksiya javobdan keyin muzlaydi, shuning uchun boshlangan so'rov kutiladi.
    await ack;
    timing.totalMs = Date.now() - started;
    // Faqat bosqich vaqtlari: chat, matn yoki token yozilmaydi.
    console.log('[telegram] timing', JSON.stringify(timing));
  }
  return reply(200);
}
