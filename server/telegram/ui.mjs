import { InlineKeyboard, Keyboard } from 'grammy';
import { accessState } from '../platform/access.mjs';
import { t } from './texts.mjs';
import { siteUrl } from './util.mjs';

// Bot bo'limlari uchun umumiy tugmalar va kirish tekshiruvlari.

// Admin rolidagi akkauntga faqat admin tugmalari; o'quvchiga o'quvchi menyusi (taklif tugmasi faqat o'quvchida).
export function mainMenu(lang, account) {
  if (account?.role === 'admin') {
    return new Keyboard()
      .text(t(lang, 'adminStatsButton')).text(t(lang, 'adminUsersButton')).row()
      .text(t(lang, 'adminBroadcastButton')).row()
      .webApp(t(lang, 'menuSite'), siteUrl()).text(t(lang, 'menuUnlink'))
      .resized();
  }
  return new Keyboard()
    .text(t(lang, 'menuTest')).text(t(lang, 'menuStats')).row()
    .text(t(lang, 'menuRating')).text(t(lang, 'menuLessons')).row()
    .text(t(lang, 'menuInvite')).row()
    .text(t(lang, 'menuTutor')).text(t(lang, 'menuPremium')).row()
    .text(t(lang, 'menuReminder')).text(t(lang, 'menuSettings'))
    .resized();
}

// webApp: sayt brauzerga chiqmasdan Telegram ichida (Mini App) ochiladi.
export const siteButton = (lang, key = 'openSite', path = '') => new InlineKeyboard().webApp(t(lang, key), `${siteUrl()}${path}`);

export const displayName = (account) => account?.display_name || account?.first_name || '';

// Akkaunt kerak bo'lgan bo'limlar: ulanmagan chatga saytga taklif.
export const requireAccount = (handler) => async (ctx, ...rest) => {
  if (!ctx.account) {
    if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => {});
    return ctx.reply(ctx.tr('needAccount'), { reply_markup: siteButton(ctx.lang, 'startOnSite') });
  }
  return handler(ctx, ...rest);
};

// Sinov yoki obuna faol bo'lishi kerak bo'lgan bo'limlar (saytdagi AccessGuard bilan bir xil qoida).
export const requireActive = (handler) => requireAccount(async (ctx, ...rest) => {
  if (!accessState(ctx.account).active) {
    if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => {});
    return ctx.reply(ctx.tr('accessExpired'), { reply_markup: new InlineKeyboard().text(ctx.tr('menuPremium'), 'premium') });
  }
  return handler(ctx, ...rest);
});
