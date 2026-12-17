import { Bot, InlineKeyboard, Keyboard } from 'grammy';
import { botInfo, botToken, escapeHtml, redact, siteUrl } from './util.mjs';
import { menuAction, normalizeLanguage, t } from './texts.mjs';
import { consumeLinkCode, getSession, hitChatLimit, linkChat, loadAccount, setSession, unlinkUser } from './store.mjs';

const LANGUAGE_NAMES = { uz: 'O‘zbekcha', ru: 'Русский', en: 'English' };

export function mainMenu(lang) {
  return new Keyboard()
    .text(t(lang, 'menuTest')).text(t(lang, 'menuStats')).row()
    .text(t(lang, 'menuTutor')).text(t(lang, 'menuPremium')).row()
    .text(t(lang, 'menuReminder')).text(t(lang, 'menuSettings'))
    .resized();
}

export const siteButton = (lang, key = 'openSite') => new InlineKeyboard().url(t(lang, key), siteUrl());

const displayName = (account) => account.display_name || account.first_name || '';

// Har update'da: faqat shaxsiy chat, chat limiti, akkaunt bazadan yangidan o'qiladi (rol va holat ham).
function contextMiddleware(sql) {
  return async (ctx, next) => {
    if (ctx.chat?.type !== 'private') return;
    if (await hitChatLimit(sql, ctx.chat.id)) {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => {});
      return;
    }
    ctx.sql = sql;
    ctx.account = await loadAccount(sql, ctx.chat.id);
    ctx.lang = ctx.account?.language || normalizeLanguage(ctx.from?.language_code);
    ctx.tr = (key, params) => t(ctx.lang, key, params);
    ctx.html = (text, extra = {}) => ctx.reply(text, { parse_mode: 'HTML', ...extra });
    if (ctx.account && ctx.account.status !== 'active') {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => {});
      await ctx.reply(ctx.tr('suspended'));
      return;
    }
    await next();
  };
}

async function start(ctx) {
  const payload = String(ctx.match || '').trim();
  if (payload) {
    const result = await consumeLinkCode(ctx.sql, payload);
    if (result.error) {
      const key = { invalid: 'linkInvalid', expired: 'linkExpired', used: 'linkUsed' }[result.error];
      return ctx.reply(ctx.tr(key), { reply_markup: siteButton(ctx.lang) });
    }
    try {
      await linkChat(ctx.sql, ctx.chat.id, result.userId, ctx.lang);
    } catch (error) {
      console.error('[telegram] link failed:', redact(error?.message));
      return ctx.reply(ctx.tr('linkFailed'));
    }
    ctx.account = await loadAccount(ctx.sql, ctx.chat.id);
    if (ctx.account?.status !== 'active') return ctx.reply(ctx.tr('suspended'));
    await setSession(ctx.sql, ctx.chat.id, 'idle');
    return ctx.html(ctx.tr('linkOk', { name: escapeHtml(displayName(ctx.account)) }), { reply_markup: mainMenu(ctx.lang) });
  }
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  if (ctx.account) {
    return ctx.html(ctx.tr('welcomeLinked', { name: escapeHtml(displayName(ctx.account)) }), { reply_markup: mainMenu(ctx.lang) });
  }
  return ctx.html(ctx.tr('welcomeGuest'), { reply_markup: siteButton(ctx.lang, 'startOnSite') });
}

async function settings(ctx) {
  const keyboard = new InlineKeyboard().text(ctx.tr('settingsUnlink'), 'unlink');
  return ctx.html(ctx.tr('settingsTitle', {
    name: escapeHtml(displayName(ctx.account)),
    language: LANGUAGE_NAMES[ctx.lang],
  }), { reply_markup: keyboard });
}

// Akkaunt kerak bo'lgan bo'limlar uchun: ulanmagan chatga saytga taklif.
const requireAccount = (handler) => async (ctx) => {
  if (!ctx.account) return ctx.reply(ctx.tr('needAccount'), { reply_markup: siteButton(ctx.lang, 'startOnSite') });
  return handler(ctx);
};

export const MENU_HANDLERS = {
  menuSettings: requireAccount(settings),
};

export function createBot({ sql, configure } = {}) {
  const bot = new Bot(botToken() || '0:not-configured', { botInfo: botInfo() });
  configure?.(bot);
  bot.use(contextMiddleware(sql));

  bot.command('start', start);
  bot.command('help', (ctx) => ctx.html(ctx.tr('help')));
  bot.command('menu', (ctx) => (ctx.account
    ? ctx.reply(ctx.tr('unknown'), { reply_markup: mainMenu(ctx.lang) })
    : start(ctx)));

  bot.callbackQuery('unlink', async (ctx) => {
    await ctx.answerCallbackQuery();
    if (!ctx.account) return;
    await unlinkUser(ctx.sql, ctx.account.id);
    await ctx.reply(ctx.tr('settingsUnlinked'), { reply_markup: { remove_keyboard: true } });
  });

  bot.on('message:text', async (ctx) => {
    const action = menuAction(ctx.message.text);
    if (action) {
      await setSession(ctx.sql, ctx.chat.id, 'idle');
      const handler = MENU_HANDLERS[action];
      return handler ? handler(ctx) : ctx.reply(ctx.tr('soon'));
    }
    const session = await getSession(ctx.sql, ctx.chat.id);
    const stateHandler = STATE_HANDLERS[session.state];
    if (stateHandler) return stateHandler(ctx, session);
    return ctx.reply(ctx.tr('unknown'), ctx.account ? { reply_markup: mainMenu(ctx.lang) } : {});
  });

  bot.on('callback_query:data', (ctx) => ctx.answerCallbackQuery());

  bot.catch((error) => {
    console.error('[telegram] handler failed:', redact(error?.error?.message || error?.message || error));
  });
  return bot;
}

// Suhbat holatiga qarab kelgan matnni ishlovchi funksiyalar (keyingi bosqichlarda to'ldiriladi).
export const STATE_HANDLERS = {};
