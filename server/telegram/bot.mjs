import { Bot, InlineKeyboard } from 'grammy';
import { botInfo, botToken, escapeHtml, redact, siteUrl } from './util.mjs';
import { LANGUAGES, menuAction, normalizeLanguage, t } from './texts.mjs';
import { consumeLinkCode, peekLinkCode, recordChat, hitChatLimit, linkChat, loadAccount, loadChat, setChatLanguage, setSession, unlinkUser } from './store.mjs';
import { displayName, mainMenu, requireAccount, siteButton } from './ui.mjs';
import { daysUntil, registerQuiz, statsMenu, testMenu } from './quiz.mjs';
import { parseExamDate } from '../platform/examDate.mjs';
import { referralInfo, rewardReferral, validReferralId } from '../platform/referral.mjs';
import { publicName } from '../platform/leaderboard.mjs';
import { premiumMenu, registerSubscription } from './subscription.mjs';
import { ADMIN_MENU_HANDLERS, registerAdmin } from './admin.mjs';
import { REMINDER_HOURS } from './jobs.mjs';
import { registerTutor } from './tutor.mjs';
import { registerFeedback } from './feedback.mjs';
import { registerCards } from './cards.mjs';

const LANGUAGE_NAMES = { uz: 'O‘zbekcha', ru: 'Русский', en: 'English' };
const LANGUAGE_FLAGS = { uz: '🇺🇿', ru: '🇷🇺', en: '🇬🇧' };
const LANGUAGE_PROMPT = '🌐 Tilni tanlang / Выберите язык / Choose a language';

const languageKeyboard = () => {
  const keyboard = new InlineKeyboard();
  for (const lang of LANGUAGES) keyboard.text(`${LANGUAGE_FLAGS[lang]} ${LANGUAGE_NAMES[lang]}`, `lang:${lang}`).row();
  return keyboard;
};

// Matnli ogohlantirish (show_alert) ishlatadigan admin tugmalari: ularga javobni ishlovchining o'zi beradi.
const ADMIN_BUTTON = /^(rv|fb|ad|bc):/;
const acknowledged = new WeakSet();

// Bazani kutmasdan: tugmadagi "soat" darrov o'chadi, xabarga "yozmoqda..." chiqadi. Hech qachon xato bermaydi.
export async function acknowledge(bot, update) {
  const query = update.callback_query;
  try {
    if (query?.message?.chat?.type === 'private' && !ADMIN_BUTTON.test(query.data || '')) {
      acknowledged.add(query);
      await bot.api.answerCallbackQuery(query.id);
    } else if (update.message?.chat?.type === 'private') {
      await bot.api.sendChatAction(update.message.chat.id, 'typing');
    }
  } catch (error) {
    console.warn('[telegram] acknowledge failed:', redact(error?.description || error?.message));
  }
}

// Har update'da: faqat shaxsiy chat, chat limiti, akkaunt bazadan yangidan o'qiladi (rol va holat ham).
function contextMiddleware(sql) {
  return async (ctx, next) => {
    if (ctx.chat?.type !== 'private') return;
    ctx.sql = sql;
    // Callback'ga javob kechiksa (sekin cold start, >15 s) Telegram xato beradi — bosilgan tugma amali baribir bajarilsin.
    if (ctx.callbackQuery) {
      const answer = ctx.answerCallbackQuery.bind(ctx);
      // Tugmaga faqat bir marta javob berish mumkin: acknowledge() bergan bo'lsa, matn oddiy xabar bo'lib ketadi.
      ctx.answerCallbackQuery = async (options) => {
        if (!acknowledged.has(ctx.callbackQuery)) return answer(options).catch(() => {});
        return options?.text ? ctx.reply(options.text) : undefined;
      };
    }
    const [limited, account, chat] = await Promise.all([hitChatLimit(sql, ctx.chat.id), loadAccount(sql, ctx.chat.id), loadChat(sql, ctx.chat.id)]);
    if (limited) {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery();
      return;
    }
    ctx.account = account;
    ctx.session = chat.session;
    ctx.chatLang = chat.language;
    ctx.lang = ctx.account?.language || ctx.chatLang || normalizeLanguage(ctx.from?.language_code);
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

const guestKeyboard = (ctx) => new InlineKeyboard().webApp(ctx.tr('startOnSite'), siteUrl());

async function start(ctx) {
  const payload = String(ctx.match || '').trim();
  // ref_ID — taklif havolasi: chatga yoziladi (o'zini taklif qilib bo'lmaydi), keyin oddiy /start kabi davom etadi.
  const referrer = payload.startsWith('ref_') ? validReferralId(payload.slice(4)) : null;
  await recordChat(ctx.sql, ctx.chat.id, ctx.from?.username, referrer && referrer !== ctx.account?.id ? referrer : null);
  return startWith(ctx, payload.startsWith('ref_') ? '' : payload);
}

async function startWith(ctx, payload) {
  // Birinchi kirishda til so'raladi; ulash kodi sessiyada saqlanib, til tanlangach davom etadi.
  if (!ctx.chatLang) {
    await setSession(ctx.sql, ctx.chat.id, 'lang', { payload });
    return ctx.reply(LANGUAGE_PROMPT, { reply_markup: languageKeyboard() });
  }
  if (payload) {
    // Har rad etishda aniq sabab aytiladi; username kod ishlatilishidan oldin tekshiriladi.
    const fail = (key, params, path = '/profile') => ctx.reply(ctx.tr(key, params), { reply_markup: new InlineKeyboard().webApp(ctx.tr('openSite'), `${siteUrl()}${path}`) });
    const codeError = (error) => fail({ invalid: 'linkInvalid', expired: 'linkExpired', used: 'linkUsed' }[error]);
    const peek = await peekLinkCode(ctx.sql, payload);
    if (peek.error) return codeError(peek.error);
    // Bitta Telegram akkaunt — bitta sayt akkaunti.
    if (ctx.account && ctx.account.id !== peek.userId) return ctx.reply(ctx.tr('linkOtherAccount'));
    const profileName = String(peek.telegram || '').trim().replace(/^@/, '').toLowerCase();
    const telegramName = String(ctx.from?.username || '').trim().toLowerCase();
    if (!telegramName) return fail('linkNoUsername');
    if (!profileName) return fail('linkNoProfileName');
    if (profileName !== telegramName) return fail('linkWrongUser', { profile: `@${profileName}`, you: `@${telegramName}` });
    const result = await consumeLinkCode(ctx.sql, payload);
    if (result.error) return codeError(result.error);
    try {
      await linkChat(ctx.sql, ctx.chat.id, result.userId, ctx.lang);
    } catch (error) {
      console.error('[telegram] link failed:', redact(error?.message));
      return ctx.reply(ctx.tr('linkFailed'));
    }
    ctx.account = await loadAccount(ctx.sql, ctx.chat.id);
    if (ctx.account?.status !== 'active') return ctx.reply(ctx.tr('suspended'));
    const reward = await rewardReferral(ctx.sql, result.userId, ctx.chat.id);
    if (reward?.referrerChatId) await ctx.api.sendMessage(reward.referrerChatId, t('uz', 'referralBonus')).catch(() => {});
    await setSession(ctx.sql, ctx.chat.id, 'idle');
    return ctx.html(ctx.tr('linkOk', { name: escapeHtml(displayName(ctx.account)) }), { reply_markup: mainMenu(ctx.lang, ctx.account) });
  }
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  if (ctx.account) {
    return ctx.html(ctx.tr('welcomeLinked', { name: escapeHtml(displayName(ctx.account)) }), { reply_markup: mainMenu(ctx.lang, ctx.account) });
  }
  return ctx.html(ctx.tr('welcomeGuest'), { reply_markup: guestKeyboard(ctx) });
}

async function settings(ctx) {
  const keyboard = new InlineKeyboard();
  for (const lang of LANGUAGES) keyboard.text(`${lang === ctx.lang ? '✅ ' : ''}${LANGUAGE_NAMES[lang]}`, `lang:${lang}`);
  keyboard.row().text(ctx.tr('settingsExam'), 'exam').row().text(ctx.tr('feedbackButton'), 'fbk').row().text(ctx.tr('settingsUnlink'), 'unlink');
  return ctx.html(ctx.tr('settingsTitle', {
    name: escapeHtml(displayName(ctx.account)),
    language: LANGUAGE_NAMES[ctx.lang],
  }), { reply_markup: keyboard });
}

// ⏰ Eslatma: Toshkent vaqti bilan tanlangan soatda, faqat bugun hali o'qimagan bo'lsa (jobs.mjs → planMessages).
function reminderKeyboard(ctx) {
  const keyboard = new InlineKeyboard();
  for (const hour of REMINDER_HOURS) {
    const mark = ctx.account.reminder_enabled && Number(ctx.account.reminder_hour) === hour ? '✅ ' : '';
    keyboard.text(`${mark}${String(hour).padStart(2, '0')}:00`, `rm:${hour}`);
  }
  return keyboard.row().text(`${ctx.account.reminder_enabled ? '' : '✅ '}${ctx.tr('reminderOff')}`, 'rm:off');
}

function reminderStatus(ctx) {
  return ctx.account.reminder_enabled
    ? ctx.tr('reminderOn', { time: `${String(ctx.account.reminder_hour).padStart(2, '0')}:00` })
    : ctx.tr('reminderDisabled');
}

async function reminders(ctx) {
  return ctx.reply(`${ctx.tr('reminderTitle')}\n${reminderStatus(ctx)}`, { reply_markup: reminderKeyboard(ctx) });
}

async function setReminder(ctx) {
  const value = ctx.match[1];
  await ctx.answerCallbackQuery();
  const [row] = value === 'off'
    ? await ctx.sql`UPDATE telegram_accounts SET reminder_enabled = false WHERE chat_id = ${ctx.chat.id} RETURNING reminder_hour, reminder_enabled`
    : await ctx.sql`UPDATE telegram_accounts SET reminder_enabled = true, reminder_hour = ${Number(value)} WHERE chat_id = ${ctx.chat.id} RETURNING reminder_hour, reminder_enabled`;
  if (!row) return undefined;
  Object.assign(ctx.account, row);
  return ctx.editMessageText(`${ctx.tr('reminderTitle')}\n${reminderStatus(ctx)}`, { reply_markup: reminderKeyboard(ctx) }).catch(() => {});
}

// 🏆 Reyting: saytdagi /leaderboard bilan bir xil tartib (XP, keyin ro'yxatdan o'tgan vaqt).
async function rating(ctx) {
  const top = await ctx.sql`
    SELECT id, email, display_name, to_jsonb(app_users)->>'nickname' AS nickname, xp FROM app_users
    WHERE status = 'active' AND role = 'student'
    ORDER BY xp DESC, created_at ASC, id ASC LIMIT 10
  `;
  const medals = ['🥇', '🥈', '🥉'];
  const lines = [`<b>${ctx.tr('ratingTitle')}</b>`, ''];
  if (!top.length) lines.push(ctx.tr('ratingEmpty'));
  top.forEach((row, i) => {
    const name = escapeHtml(publicName(row));
    const line = `${medals[i] || `${i + 1}.`} ${name} — ${Number(row.xp || 0)} XP`;
    lines.push(row.id === ctx.account.id ? `<b>${line}</b>` : line);
  });
  if (ctx.account.role === 'student' && !top.some((row) => row.id === ctx.account.id)) {
    const [rank] = await ctx.sql`
      SELECT count(*)::int + 1 AS place FROM app_users
      WHERE status = 'active' AND role = 'student' AND xp > ${Number(ctx.account.xp || 0)}
    `;
    lines.push('', ctx.tr('ratingYou', { place: rank?.place || 1, xp: Number(ctx.account.xp || 0) }));
  }
  return ctx.html(lines.join('\n'), { reply_markup: siteButton(ctx.lang, 'openSite', '/leaderboard') });
}

// 📚 Darslar: kontent (konspekt, video, flashcards) saytda — kerakli bo'limga to'g'ridan-to'g'ri havola.
function lessons(ctx) {
  const links = [['lessonSubjects', '/subjects'], ['lessonFlashcards', '/flashcards'], ['lessonTests', '/tests'],
    ['lessonMock', '/tests/mock'], ['lessonDrill', '/mistakes/drill'], ['lessonKnowledge', '/knowledge']];
  const keyboard = new InlineKeyboard();
  links.forEach(([key, path], i) => { keyboard.webApp(ctx.tr(key), `${siteUrl()}${path}`); if (i % 2) keyboard.row(); });
  return ctx.reply(ctx.tr('lessonsTitle'), { reply_markup: keyboard });
}

// 📅 Imtihon sanasi: saytdagi profil bilan bir xil tekshiruv va bir xil ustun (app_users.exam_date).
async function saveExamDate(ctx) {
  if (!ctx.account) return setSession(ctx.sql, ctx.chat.id, 'idle');
  const text = ctx.message.text.trim();
  const examDate = parseExamDate(text === '0' ? '' : text);
  if (examDate === undefined) return ctx.reply(ctx.tr('examInvalid'));
  await ctx.sql`UPDATE app_users SET exam_date = ${examDate}, updated_at = now() WHERE id = ${ctx.account.id}`;
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  if (!examDate) return ctx.reply(ctx.tr('examCleared'), { reply_markup: mainMenu(ctx.lang, ctx.account) });
  const days = daysUntil(examDate);
  return ctx.reply(`${ctx.tr('examSaved')}\n${days >= 0 ? ctx.tr('statsExam', { days }) : ctx.tr('statsExamPassed')}`, { reply_markup: mainMenu(ctx.lang, ctx.account) });
}

// 👥 Do'stlarni taklif qilish: bot va sayt havolasi, nechta odam taklif qilingani.
async function invite(ctx) {
  const info = await referralInfo(ctx.sql, ctx.account.id);
  return ctx.html(ctx.tr('inviteText', {
    code: escapeHtml(info.code || ''), bot: escapeHtml(info.botLink || ''), site: escapeHtml(info.siteLink), invited: info.invited, rewarded: info.rewarded,
  }), { link_preview_options: { is_disabled: true } });
}

async function unlinkChat(ctx) {
  if (ctx.callbackQuery) await ctx.answerCallbackQuery();
  if (!ctx.account) return undefined;
  await unlinkUser(ctx.sql, ctx.account.id);
  return ctx.reply(ctx.tr('settingsUnlinked'), { reply_markup: { remove_keyboard: true } });
}

export const MENU_HANDLERS = {
  ...ADMIN_MENU_HANDLERS,
  menuUnlink: requireAccount(unlinkChat),
  menuInvite: requireAccount(invite),
  menuTest: testMenu,
  menuStats: statsMenu,
  menuRating: requireAccount(rating),
  menuLessons: lessons,
  menuPremium: premiumMenu,
  menuReminder: requireAccount(reminders),
  menuSettings: requireAccount(settings),
};

async function setLanguage(ctx) {
  const lang = ctx.match[1];
  await ctx.answerCallbackQuery();
  await setChatLanguage(ctx.sql, ctx.chat.id, lang);
  if (ctx.account) {
    await ctx.sql`UPDATE telegram_accounts SET language = ${lang} WHERE chat_id = ${ctx.chat.id}`;
    ctx.account.language = lang;
  }
  ctx.lang = lang;
  ctx.chatLang = lang;
  ctx.tr = (key, params) => t(lang, key, params);
  await ctx.editMessageReplyMarkup().catch(() => {});
  const note = lang === 'uz' ? '' : `\n${ctx.tr('questionsUzOnly')}`;
  if (ctx.session.state === 'lang') {
    if (note) await ctx.reply(note.trim());
    return startWith(ctx, String(ctx.session.data.payload || ''));
  }
  return ctx.reply(`${ctx.tr('languageChanged')}${note}`, ctx.account ? { reply_markup: mainMenu(lang, ctx.account) } : {});
}

// Suhbat holatiga qarab kelgan matnni ishlovchi funksiyalar: { state: (ctx, session) => ... }.
export const STATE_HANDLERS = { exam: saveExamDate };
// Rasm/fayl kelganda suhbat holatiga qarab ishlovchilar (chek, AI Tutor'ga rasmli savol).
export const MEDIA_HANDLERS = {};

export function createBot({ sql, configure } = {}) {
  const bot = new Bot(botToken() || '0:not-configured', { botInfo: botInfo() });
  configure?.(bot);
  bot.use(contextMiddleware(sql));

  bot.command('start', start);
  bot.command('help', (ctx) => ctx.html(ctx.tr('help'), ctx.account ? { reply_markup: new InlineKeyboard().text(ctx.tr('feedbackButton'), 'fbk') } : {}));
  bot.command('menu', (ctx) => (ctx.account
    ? ctx.reply(ctx.tr('menuHint'), { reply_markup: mainMenu(ctx.lang, ctx.account) })
    : start(ctx)));

  bot.callbackQuery('unlink', unlinkChat);
  registerQuiz(bot);
  registerCards(bot);
  registerSubscription(bot, STATE_HANDLERS, MEDIA_HANDLERS);
  registerAdmin(bot, STATE_HANDLERS);
  registerFeedback(bot, STATE_HANDLERS);
  MENU_HANDLERS.menuTutor = registerTutor(bot, STATE_HANDLERS, MEDIA_HANDLERS);
  bot.callbackQuery(/^rm:(8|14|19|21|off)$/, requireAccount(setReminder));
  bot.callbackQuery(/^lang:(uz|ru|en)$/, setLanguage);
  bot.callbackQuery('exam', requireAccount(async (ctx) => {
    await ctx.answerCallbackQuery();
    await setSession(ctx.sql, ctx.chat.id, 'exam');
    return ctx.reply(ctx.tr('examAsk'));
  }));

  bot.on('message:text', async (ctx) => {
    const action = menuAction(ctx.message.text);
    if (action) {
      await setSession(ctx.sql, ctx.chat.id, 'idle');
      const handler = MENU_HANDLERS[action];
      return handler ? handler(ctx) : ctx.reply(ctx.tr('soon'));
    }
    const stateHandler = STATE_HANDLERS[ctx.session.state];
    if (stateHandler) return stateHandler(ctx, ctx.session);
    return ctx.reply(ctx.tr('unknown'), ctx.account ? { reply_markup: mainMenu(ctx.lang, ctx.account) } : {});
  });

  // Eskirgan yoki noma'lum tugma: "soat" belgisini o'chirish uchun javob beriladi.
  bot.on('callback_query:data', (ctx) => ctx.answerCallbackQuery());

  bot.catch((error) => {
    console.error('[telegram] handler failed:', redact(error?.error?.message || error?.message || error));
  });
  return bot;
}
