import { InlineKeyboard } from 'grammy';
import { accessState } from '../platform/access.mjs';
import { getPremiumOffer, HttpError, RECEIPT_LIMIT_BYTES, reviewPremiumRequest, submitPremiumRequest } from '../platform/premium.mjs';
import { getSession, setSession } from './store.mjs';
import { requireAccount } from './ui.mjs';
import { downloadTelegramFile, escapeHtml, pickImage, redact } from './util.mjs';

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
  if (access.status === 'paid') return ctx.tr('premiumPaid', { plan: ctx.tr(access.pro ? 'planPro' : 'planStandard'), until: formatDate(access.endsAt) });
  if (access.status === 'trial') return ctx.tr('premiumTrial', { until: formatDate(access.endsAt), days: access.trialDays });
  return ctx.tr('premiumExpired');
}

export async function showPremium(ctx) {
  if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => {});
  const access = accessState(ctx.account);
  const offer = await getPremiumOffer(ctx.sql, ctx.account);
  const lines = [`<b>${ctx.tr('premiumTitle')}</b>`, statusLine(ctx, access)];
  if (access.status === 'admin') return ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });

  const [standard, pro] = offer.plans;
  lines.push('', ctx.tr('premiumPrice', { price: money(standard.priceSom), days: offer.days }));
  lines.push(ctx.tr('premiumPricePro', { old: pro.oldPriceSom ? `<s>${money(pro.oldPriceSom)}</s> ` : '', price: money(pro.priceSom), days: offer.days }));
  if (offer.request?.status === 'pending') {
    lines.push('', ctx.tr('receiptPending'), '', ctx.tr('payHelp'));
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
    const last4 = card.cardNumber.slice(-4);
    keyboard.text(ctx.tr('sendReceiptFor', { plan: ctx.tr('planStandard'), last4 }), `pc:${card.id}`).row();
    keyboard.text(ctx.tr('sendReceiptFor', { plan: ctx.tr('planPro'), last4 }), `pp:${card.id}`).row();
  }
  lines.push('', ctx.tr('payHelp'));
  return ctx.reply(lines.join('\n'), { parse_mode: 'HTML', reply_markup: keyboard });
}

async function receiveReceipt(ctx, session) {
  const image = pickImage(ctx.message, RECEIPT_LIMIT_BYTES);
  if (!image) return ctx.reply(ctx.tr('receiptInvalid'));
  if (image.tooBig) return ctx.reply(ctx.tr('receiptSize'));
  const { fileId, mime } = image;

  try {
    const bytes = await downloadTelegramFile(ctx.api, fileId, RECEIPT_LIMIT_BYTES);
    if (!bytes) throw new HttpError(400, 'invalid_receipt_size');
    await submitPremiumRequest(ctx.sql, ctx.account, { cardId: session.data.cardId, plan: session.data.plan || 'standard', mime, bytes });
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

export function registerSubscription(bot, stateHandlers, mediaHandlers) {
  bot.callbackQuery('premium', premiumMenu);
  bot.callbackQuery(/^p([cp]):([\da-f-]{36})$/i, requireAccount(async (ctx) => {
    await ctx.answerCallbackQuery();
    if (accessState(ctx.account).status === 'admin') return undefined;
    await setSession(ctx.sql, ctx.chat.id, 'await_receipt', { cardId: ctx.match[2], plan: ctx.match[1].toLowerCase() === 'p' ? 'pro' : 'standard' });
    return ctx.reply(ctx.tr('sendReceipt'));
  }));
  bot.callbackQuery(/^rv:a:([\da-f-]{36})$/i, approve);
  bot.callbackQuery(/^rv:r:([\da-f-]{36})$/i, askRejectReason);

  // Rasm yoki fayl: suhbat holatiga qarab (chek, AI Tutor savoli) ishlanadi.
  mediaHandlers.await_receipt = receiveReceipt;
  bot.on(['message:photo', 'message:document'], async (ctx) => {
    const session = await getSession(ctx.sql, ctx.chat.id);
    const handler = mediaHandlers[session.state];
    if (handler && ctx.account) return handler(ctx, session);
    return ctx.reply(ctx.tr('unknown'));
  });
  stateHandlers.await_receipt = (ctx) => ctx.reply(ctx.tr('sendReceipt'));
  stateHandlers.await_reject_reason = receiveRejectReason;
}
