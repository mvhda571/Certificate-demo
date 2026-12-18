import { InlineKeyboard } from 'grammy';
import { createFeedback, FEEDBACK_CATEGORY_IDS, FeedbackError, replyToFeedback } from '../platform/admin.mjs';
import { setSession } from './store.mjs';
import { isAdmin } from './subscription.mjs';
import { requireAccount } from './ui.mjs';

// Fikr yuborish (o'quvchi) va unga botdan javob yozish (admin). Ikkalasi saytdagi funksiyalarni chaqiradi.

const FEEDBACK_ERRORS = { invalid_feedback: 'feedbackInvalid', feedback_rate_limited: 'feedbackTooMany' };

async function chooseCategory(ctx) {
  if (ctx.callbackQuery) await ctx.answerCallbackQuery();
  const keyboard = new InlineKeyboard();
  FEEDBACK_CATEGORY_IDS.forEach((category, index) => {
    keyboard.text(ctx.tr(`feedback_${category}`), `fbc:${category}`);
    if (index % 2 === 1) keyboard.row();
  });
  return ctx.reply(ctx.tr('feedbackCategory'), { reply_markup: keyboard });
}

async function askMessage(ctx) {
  const category = ctx.match[1];
  await ctx.answerCallbackQuery();
  if (!FEEDBACK_CATEGORY_IDS.includes(category)) return undefined;
  await setSession(ctx.sql, ctx.chat.id, 'feedback', { category });
  return ctx.reply(ctx.tr('feedbackAsk'));
}

async function receiveMessage(ctx, session) {
  try {
    await createFeedback(ctx.sql, ctx.account, { category: session.data.category, message: ctx.message.text });
  } catch (error) {
    if (error instanceof FeedbackError && FEEDBACK_ERRORS[error.code]) {
      if (error.code === 'feedback_rate_limited') await setSession(ctx.sql, ctx.chat.id, 'idle');
      return ctx.reply(ctx.tr(FEEDBACK_ERRORS[error.code]));
    }
    throw error;
  }
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  return ctx.reply(ctx.tr('feedbackThanks'));
}

async function askReply(ctx) {
  if (!isAdmin(ctx)) return ctx.answerCallbackQuery({ text: ctx.tr('forbidden'), show_alert: true });
  await ctx.answerCallbackQuery();
  await setSession(ctx.sql, ctx.chat.id, 'fb_reply', { id: ctx.match[1] });
  return ctx.reply(ctx.tr('feedbackReplyAsk'));
}

async function receiveReply(ctx, session) {
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  if (!isAdmin(ctx)) return ctx.reply(ctx.tr('forbidden'));
  try {
    await replyToFeedback(ctx.sql, ctx.account, { id: session.data.id, reply: ctx.message.text });
  } catch (error) {
    if (error instanceof FeedbackError) return ctx.reply(ctx.tr(error.code === 'feedback_not_found' ? 'feedbackNotFound' : 'feedbackReplyInvalid'));
    throw error;
  }
  return ctx.reply(ctx.tr('feedbackReplySent'));
}

export const feedbackMenu = requireAccount(chooseCategory);

export function registerFeedback(bot, stateHandlers) {
  bot.command('feedback', feedbackMenu);
  bot.callbackQuery('fbk', feedbackMenu);
  bot.callbackQuery(/^fbc:(\w+)$/, requireAccount(askMessage));
  bot.callbackQuery(/^fb:([\da-f-]{36})$/i, askReply);
  stateHandlers.feedback = requireAccount(receiveMessage);
  stateHandlers.fb_reply = receiveReply;
}
