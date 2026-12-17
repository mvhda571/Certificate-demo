import { InlineKeyboard } from 'grammy';
import { accessState } from '../platform/access.mjs';
import { getPremiumOffer, HttpError, RECEIPT_LIMIT_BYTES, reviewPremiumRequest, submitPremiumRequest } from '../platform/premium.mjs';
import { getSession, setSession } from './store.mjs';
import { requireAccount } from './ui.mjs';
import { botToken, escapeHtml, redact } from './util.mjs';

// 💎 Obuna: holat, narx, faol karta → chek rasmi → premium_requests (saytdagi submitPremiumRequest bilan bir xil qoidalar).
// Admin: [✅ Tasdiqlash] [❌ Rad etish] — saytdagi reviewPremiumRequest bilan bir xil funksiya.

const formatDate = (value) => new Date(value).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' });
const money = (value) => Number(value).toLocaleString('ru-RU');
const RECEIPT_ERRORS = {
  invalid_receipt: 'receiptInvalid',
  invalid_receipt_size: 'receiptSize',
  request_pending: 'receiptPending',
  too_many_requests: 'receiptTooMany',
  invalid_card: 'receiptCard',
};

function statusLine(ctx, access) {
  if (access.status === 'admin') return ctx.tr('premiumAdmin');
  if (access.status === 'paid') return ctx.tr('premiumPaid', { until: formatDate(access.endsAt) });
  if (access.status === 'trial') return ctx.tr('premiumTrial', { until: formatDate(access.endsAt), days: access.trialDays });
  return ctx.tr('premiumExpired');
}

export async function showPremium(ctx) {
  if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => {});
  const access = accessState(ctx.account);
  const offer = await getPremiumOffer(ctx.sql, ctx.account);
  const lines = [`<b>${ctx.tr('premiumTitle')}</b>`, statusLine(ctx, access)];
  if (access.status === 'admin') return ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });

  lines.push('', ctx.tr('premiumPrice', { price: money(offer.priceSom), days: offer.days }));
  if (offer.request?.status === 'pending') {
    lines.push('', ctx.tr('receiptPending'));
    return ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
  }
  if (offer.request?.status === 'rejected' && offer.request.adminNote) {
    lines.push('', ctx.tr('lastRejected', { reason: escapeHtml(offer.request.adminNote) }));
  }
  if (!offer.cards.length) {
    lines.push('', ctx.tr('noCards'));
    return ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
  }
  lines.push('', ctx.tr('payToCard'));
  const keyboard = new InlineKeyboard();
  for (const card of offer.cards) {
    lines.push(`💳 <code>${escapeHtml(card.cardNumber)}</code>\n${escapeHtml(card.holderName)}${card.bank ? ` · ${escapeHtml(card.bank)}` : ''}`);
    keyboard.text(ctx.tr('sendReceiptFor', { last4: card.cardNumber.slice(-4) }), `pc:${card.id}`).row();
  }
  return ctx.reply(lines.join('\n'), { parse_mode: 'HTML', reply_markup: keyboard });
}

// Telegram rasmi: hajmi saytdagi chegaradan oshmaydigan eng katta o'lcham olinadi.
function pickPhoto(photos) {
  const fitting = (photos || []).filter((photo) => !photo.file_size || photo.file_size <= RECEIPT_LIMIT_BYTES);
  return fitting.at(-1) || null;
}

async function downloadFile(ctx, fileId) {
  const file = await ctx.api.getFile(fileId);
  if (!file.file_path || (file.file_size && file.file_size > RECEIPT_LIMIT_BYTES)) throw new HttpError(400, 'invalid_receipt_size');
  // Manzilda token bor: u hech qayerga yozilmaydi.
  const response = await fetch(`https://api.telegram.org/file/bot${botToken()}/${file.file_path}`);
  if (!response.ok) throw new Error(`file download failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

async function receiveReceipt(ctx, session) {
  const message = ctx.message;
  let fileId;
  let mime;
  if (message.photo) {
    const photo = pickPhoto(message.photo);
    if (!photo) return ctx.reply(ctx.tr('receiptSize'));
    fileId = photo.file_id;
    mime = 'image/jpeg';
  } else if (message.document && ['image/jpeg', 'image/png', 'image/webp'].includes(message.document.mime_type)) {
    if (message.document.file_size > RECEIPT_LIMIT_BYTES) return ctx.reply(ctx.tr('receiptSize'));
    fileId = message.document.file_id;
    mime = message.document.mime_type;
  } else {
    return ctx.reply(ctx.tr('receiptInvalid'));
  }

  try {
    const bytes = await downloadFile(ctx, fileId);
    await submitPremiumRequest(ctx.sql, ctx.account, { cardId: session.data.cardId, mime, bytes });
  } catch (error) {
    if (error instanceof HttpError && RECEIPT_ERRORS[error.code]) {
      if (error.code !== 'invalid_receipt' && error.code !== 'invalid_receipt_size') await setSession(ctx.sql, ctx.chat.id, 'idle');
      return ctx.reply(ctx.tr(RECEIPT_ERRORS[error.code]));
    }
    console.error('[telegram] receipt failed:', redact(error?.message));
    return ctx.reply(ctx.tr('error'));
  }
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  return ctx.reply(ctx.tr('receiptAccepted'));
}

// Admin huquqi har tugma va har buyruqda bazadan qayta o'qilgan akkauntdan tekshiriladi (ctx.account har update'da yangi).
export const isAdmin = (ctx) => ctx.account?.role === 'admin' && ctx.account?.status === 'active';

async function finishReview(ctx, outcome) {
  const suffix = `\n\n${outcome}`;
  const message = ctx.callbackQuery?.message;
  if (message?.caption !== undefined) {
    await ctx.editMessageCaption({ caption: `${message.caption}${suffix}`, reply_markup: undefined }).catch(() => {});
  } else {
    await ctx.editMessageReplyMarkup().catch(() => {});
  }
}

async function approve(ctx) {
  if (!isAdmin(ctx)) return ctx.answerCallbackQuery({ text: ctx.tr('forbidden'), show_alert: true });
  try {
    const { premiumUntil } = await reviewPremiumRequest(ctx.sql, ctx.account, { id: ctx.match[1], action: 'approve' });
    await ctx.answerCallbackQuery({ text: ctx.tr('approvedToast') });
    await finishReview(ctx, ctx.tr('approvedBy', { until: formatDate(premiumUntil) }));
  } catch (error) {
    if (error instanceof HttpError && error.code === 'request_not_pending') {
      await ctx.answerCallbackQuery({ text: ctx.tr('alreadyReviewed'), show_alert: true });
      return ctx.editMessageReplyMarkup().catch(() => {});
    }
    throw error;
  }
}

async function askRejectReason(ctx) {
  if (!isAdmin(ctx)) return ctx.answerCallbackQuery({ text: ctx.tr('forbidden'), show_alert: true });
  await ctx.answerCallbackQuery();
  await setSession(ctx.sql, ctx.chat.id, 'await_reject_reason', { requestId: ctx.match[1] });
  return ctx.reply(ctx.tr('rejectReasonAsk'));
}

async function receiveRejectReason(ctx, session) {
  if (!isAdmin(ctx)) {
    await setSession(ctx.sql, ctx.chat.id, 'idle');
    return ctx.reply(ctx.tr('forbidden'));
  }
  const note = ctx.message.text.trim();
  if (note.length < 3) return ctx.reply(ctx.tr('rejectReasonAsk'));
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  try {
    await reviewPremiumRequest(ctx.sql, ctx.account, { id: session.data.requestId, action: 'reject', note });
    return ctx.reply(ctx.tr('rejectedDone'));
  } catch (error) {
    if (error instanceof HttpError && error.code === 'request_not_pending') return ctx.reply(ctx.tr('alreadyReviewed'));
    throw error;
  }
}

export const premiumMenu = requireAccount(showPremium);

export function registerSubscription(bot, stateHandlers) {
  bot.callbackQuery('premium', premiumMenu);
  bot.callbackQuery(/^pc:([\da-f-]{36})$/i, requireAccount(async (ctx) => {
    await ctx.answerCallbackQuery();
    if (accessState(ctx.account).status === 'admin') return undefined;
    await setSession(ctx.sql, ctx.chat.id, 'await_receipt', { cardId: ctx.match[1] });
    return ctx.reply(ctx.tr('sendReceipt'));
  }));
  bot.callbackQuery(/^rv:a:([\da-f-]{36})$/i, approve);
  bot.callbackQuery(/^rv:r:([\da-f-]{36})$/i, askRejectReason);

  bot.on(['message:photo', 'message:document'], async (ctx) => {
    const session = await getSession(ctx.sql, ctx.chat.id);
    if (session.state === 'await_receipt' && ctx.account) return receiveReceipt(ctx, session);
    return ctx.reply(ctx.tr('unknown'));
  });
  stateHandlers.await_receipt = (ctx) => ctx.reply(ctx.tr('sendReceipt'));
  stateHandlers.await_reject_reason = receiveRejectReason;
}
