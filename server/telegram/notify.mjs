import { Api, InlineKeyboard, InputFile } from 'grammy';
import { t } from './texts.mjs';
import { botToken, escapeHtml, redact } from './util.mjs';

// Sayt va botdan Telegramga xabar yuborish. Token yo'q bo'lsa jim o'tkazib yuboriladi.
// 403 (bot bloklangan) — chat "blocked" deb belgilanadi va unga boshqa yuborilmaydi; 429 — retry_after kutiladi.

let overrideApi = null;
let cachedApi = null;

// Testlar soxta API beradi (tarmoqqa chiqmaslik uchun).
export function useTelegramApi(api) {
  overrideApi = api;
}

export function telegramApi() {
  if (overrideApi) return overrideApi;
  if (!botToken()) return null;
  cachedApi ||= new Api(botToken());
  return cachedApi;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// { ok: true } | { ok: false, blocked?: true }. Bitta 429 dan keyin bir marta qayta urinadi.
export async function safeSend(sql, chatId, send) {
  const api = telegramApi();
  if (!api) return { ok: false };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await send(api);
      return { ok: true };
    } catch (error) {
      const code = error?.error_code;
      if (code === 429 && attempt === 0) {
        await sleep(Math.min(Number(error?.parameters?.retry_after || 1), 60) * 1000);
        continue;
      }
      if (code === 403) {
        await sql`UPDATE telegram_accounts SET blocked = true WHERE chat_id = ${chatId}`;
        return { ok: false, blocked: true };
      }
      console.warn('[telegram] send failed:', code || '', redact(error?.description || error?.message));
      return { ok: false };
    }
  }
  return { ok: false };
}

async function userChat(sql, userId) {
  const [row] = await sql`SELECT chat_id, language FROM telegram_accounts WHERE user_id = ${userId} AND NOT blocked`;
  return row || null;
}

// build(lang) => { text, extra }. Akkaunt botga ulanmagan bo'lsa false.
export async function notifyUser(sql, userId, build) {
  if (!telegramApi()) return false;
  const chat = await userChat(sql, userId);
  if (!chat) return false;
  const { text, extra = {} } = build(chat.language);
  const result = await safeSend(sql, chat.chat_id, (api) => api.sendMessage(chat.chat_id, text, { parse_mode: 'HTML', ...extra }));
  return result.ok;
}

// Admin — botga ulangan, role = 'admin' va faol akkaunt (har safar bazadan).
export async function adminChats(sql) {
  return sql`
    SELECT ta.chat_id, ta.language, u.id AS user_id
    FROM telegram_accounts ta
    JOIN app_users u ON u.id = ta.user_id
    WHERE u.role = 'admin' AND u.status = 'active' AND NOT ta.blocked
  `;
}

export async function notifyAdmins(sql, send) {
  if (!telegramApi()) return 0;
  let delivered = 0;
  for (const chat of await adminChats(sql)) {
    const result = await safeSend(sql, chat.chat_id, (api) => send(api, chat));
    if (result.ok) delivered += 1;
  }
  return delivered;
}

export const reviewKeyboard = (lang, requestId) => new InlineKeyboard()
  .text(t(lang, 'approve'), `rv:a:${requestId}`)
  .text(t(lang, 'reject'), `rv:r:${requestId}`);

export function receiptCaption(lang, request) {
  return t(lang, 'receiptCaption', {
    name: escapeHtml(request.user?.display_name || ''),
    email: escapeHtml(request.user?.email || ''),
    plan: t(lang, request.plan === 'pro' ? 'planPro' : 'planStandard'),
    amount: Number(request.amount_som).toLocaleString('ru-RU'),
    card: escapeHtml(request.card_snapshot || ''),
  });
}

// Yangi chek (saytdan ham, botdan ham): rasm + ism + summa + [Tasdiqlash] [Rad etish].
export async function notifyAdminsNewReceipt(sql, request) {
  return notifyAdmins(sql, (api, chat) => api.sendPhoto(chat.chat_id, new InputFile(request.bytes, 'receipt.jpg'), {
    caption: receiptCaption(chat.language, request),
    parse_mode: 'HTML',
    reply_markup: reviewKeyboard(chat.language, request.id),
  }));
}

// Yangi fikr (saytdan ham, botdan ham): matn + [✍️ Javob yozish].
export async function notifyAdminsFeedback(sql, feedback) {
  return notifyAdmins(sql, (api, chat) => api.sendMessage(chat.chat_id, t(chat.language, 'feedbackNew', {
    name: escapeHtml(feedback.user?.display_name || ''),
    email: escapeHtml(feedback.user?.email || ''),
    category: escapeHtml(t(chat.language, `feedback_${feedback.category}`)),
    message: escapeHtml(feedback.message),
  }), { parse_mode: 'HTML', reply_markup: new InlineKeyboard().text(t(chat.language, 'feedbackReplyButton'), `fb:${feedback.id}`) }));
}

// Admin javobi (saytdan ham, botdan ham) o'quvchiga botda ham keladi.
export async function notifyFeedbackReply(sql, feedback) {
  return notifyUser(sql, feedback.user_id, (lang) => ({
    text: t(lang, 'feedbackReplied', {
      message: escapeHtml(String(feedback.message || '').slice(0, 300)),
      reply: escapeHtml(feedback.admin_reply || ''),
    }),
  }));
}

export async function notifyReceiptReviewed(sql, row) {
  return notifyUser(sql, row.user_id, (lang) => ({
    text: row.status === 'approved'
      ? t(lang, 'receiptApproved', { plan: t(lang, row.plan === 'pro' ? 'planPro' : 'planStandard'), until: row.premium_until ? new Date(row.premium_until).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' }) : '' })
      : t(lang, 'receiptRejected', { reason: escapeHtml(row.admin_note || '') }),
  }));
}
