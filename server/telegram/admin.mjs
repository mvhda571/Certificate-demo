import { InlineKeyboard } from 'grammy';
import { trialDays } from '../platform/access.mjs';
import { broadcastRecipients, collectStats, enqueueJob, statsText } from './jobs.mjs';
import { getSession, setSession } from './store.mjs';
import { isAdmin } from './subscription.mjs';
import { escapeHtml, redact } from './util.mjs';

// Admin buyruqlari. Admin — botga ulangan akkauntning role = 'admin' qiymati; ctx.account har update'da bazadan
// yangidan o'qiladi, shuning uchun har buyruq va har tugma joriy rolni tekshiradi.

const AUDIENCES = ['all', 'trial', 'expired'];

// Admin bo'lmaganga buyruq "yo'qdek" ko'rinadi (mavjudligi oshkor qilinmaydi), tugmada esa ogohlantirish.
const adminOnly = (handler) => async (ctx, ...rest) => {
  if (isAdmin(ctx)) return handler(ctx, ...rest);
  if (ctx.callbackQuery) return ctx.answerCallbackQuery({ text: ctx.tr('forbidden'), show_alert: true });
  return ctx.reply(ctx.tr('unknown'));
};

const USERS_PAGE = 10;

async function stats(ctx) {
  const data = await collectStats(ctx.sql, trialDays());
  const [bot] = await ctx.sql`
    SELECT count(*)::int AS started, (count(*) FILTER (WHERE spam_count > 0))::int AS spammers,
      (SELECT count(*)::int FROM telegram_accounts) AS linked
    FROM telegram_chats
  `;
  return ctx.reply(`${statsText(ctx.lang, data)}\n${ctx.tr('adminBotStats', bot)}`, { parse_mode: 'HTML' });
}

// /admin: saytdagi admin paneldagi asosiy bo'limlar (statistika, foydalanuvchilar, xabar yuborish).
const adminMenu = (ctx) => ctx.reply(ctx.tr('adminMenu'), {
  parse_mode: 'HTML',
  reply_markup: new InlineKeyboard()
    .text(ctx.tr('adminStatsButton'), 'ad:stats').row()
    .text(ctx.tr('adminUsersButton'), 'ad:users').row()
    .text(ctx.tr('adminBroadcastButton'), 'ad:bc'),
});

// Foydalanuvchilar: sayt nomi va ulangan Telegram @username, 10 tadan sahifalab.
async function users(ctx) {
  const page = Math.max(0, Number(ctx.match?.[1]) || 0);
  const rows = await ctx.sql`
    SELECT u.display_name, u.first_name, u.role, tc.username, ta.chat_id, count(*) OVER ()::int AS total
    FROM app_users u
    LEFT JOIN telegram_accounts ta ON ta.user_id = u.id
    LEFT JOIN telegram_chats tc ON tc.chat_id = ta.chat_id
    ORDER BY u.created_at DESC
    LIMIT ${USERS_PAGE} OFFSET ${page * USERS_PAGE}
  `;
  const total = rows[0]?.total || 0;
  const lines = [ctx.tr('adminUsersTitle', { from: total ? page * USERS_PAGE + 1 : 0, to: page * USERS_PAGE + rows.length, total })];
  rows.forEach((row, i) => {
    const name = escapeHtml(row.display_name || row.first_name || '—');
    const tg = row.chat_id ? (row.username ? `@${escapeHtml(row.username)}` : `id ${row.chat_id}`) : ctx.tr('adminNotLinked');
    lines.push(`${page * USERS_PAGE + i + 1}. ${name}${row.role === 'admin' ? ' 🛠' : ''} — ${tg}`);
  });
  const keyboard = new InlineKeyboard();
  if (page > 0) keyboard.text('◀️', `ad:u:${page - 1}`);
  if ((page + 1) * USERS_PAGE < total) keyboard.text('▶️', `ad:u:${page + 1}`);
  const extra = { parse_mode: 'HTML', reply_markup: keyboard };
  if (ctx.callbackQuery) await ctx.answerCallbackQuery();
  // ◀️ ▶️ shu xabarni almashtiradi, menyudan esa yangi xabar.
  return ctx.callbackQuery?.data.startsWith('ad:u:') ? ctx.editMessageText(lines.join('\n'), extra) : ctx.reply(lines.join('\n'), extra);
}

async function broadcastStart(ctx) {
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  const keyboard = new InlineKeyboard()
    .text(ctx.tr('audience_all'), 'bc:a:all').row()
    .text(ctx.tr('audience_trial'), 'bc:a:trial').row()
    .text(ctx.tr('audience_expired'), 'bc:a:expired');
  return ctx.reply(ctx.tr('broadcastAudience'), { reply_markup: keyboard });
}

async function chooseAudience(ctx) {
  const audience = ctx.match[1];
  if (!AUDIENCES.includes(audience)) return ctx.answerCallbackQuery();
  await ctx.answerCallbackQuery();
  await setSession(ctx.sql, ctx.chat.id, 'bc_text', { audience });
  return ctx.reply(ctx.tr('broadcastAskText', { audience: ctx.tr(`audience_${audience}`) }));
}

async function receiveText(ctx, session) {
  if (!isAdmin(ctx)) {
    await setSession(ctx.sql, ctx.chat.id, 'idle');
    return ctx.reply(ctx.tr('forbidden'));
  }
  const text = ctx.message.text.trim().slice(0, 4000);
  if (!text) return ctx.reply(ctx.tr('broadcastAskText', { audience: ctx.tr(`audience_${session.data.audience}`) }));
  const count = (await broadcastRecipients(ctx.sql, session.data.audience)).length;
  await setSession(ctx.sql, ctx.chat.id, 'bc_confirm', { audience: session.data.audience, text });
  const keyboard = new InlineKeyboard().text(ctx.tr('broadcastSend'), 'bc:send').text(ctx.tr('cancel'), 'bc:cancel');
  return ctx.reply(`${ctx.tr('broadcastPreview', { count, audience: ctx.tr(`audience_${session.data.audience}`) })}\n\n${escapeHtml(text)}`, {
    parse_mode: 'HTML',
    reply_markup: keyboard,
  });
}

async function confirm(ctx) {
  await ctx.answerCallbackQuery();
  const session = await getSession(ctx.sql, ctx.chat.id);
  if (session.state !== 'bc_confirm') return ctx.editMessageReplyMarkup().catch(() => {});
  // Ikki marta bosilsa ikkinchi marta yuborilmasligi uchun holat avval tozalanadi.
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  await ctx.editMessageReplyMarkup().catch(() => {});
  try {
    await enqueueJob({ job: 'broadcast', audience: session.data.audience, text: session.data.text, adminChatId: ctx.chat.id, lang: ctx.lang });
  } catch (error) {
    console.error('[telegram] broadcast enqueue failed:', redact(error?.message));
    return ctx.reply(ctx.tr('error'));
  }
  return ctx.reply(ctx.tr('broadcastQueued'));
}

async function cancel(ctx) {
  await ctx.answerCallbackQuery();
  await setSession(ctx.sql, ctx.chat.id, 'idle');
  await ctx.editMessageReplyMarkup().catch(() => {});
  return ctx.reply(ctx.tr('cancelled'));
}

// Admin pastki menyusi tugmalari (matn bilan keladi): har biri rolni qayta tekshiradi.
export const ADMIN_MENU_HANDLERS = {
  adminStatsButton: adminOnly(stats),
  adminUsersButton: adminOnly(users),
  adminBroadcastButton: adminOnly(broadcastStart),
};

export function registerAdmin(bot, stateHandlers) {
  bot.command('stats', adminOnly(stats));
  bot.command('admin', adminOnly(adminMenu));
  bot.callbackQuery('ad:stats', adminOnly(async (ctx) => { await ctx.answerCallbackQuery(); return stats(ctx); }));
  bot.callbackQuery('ad:users', adminOnly(users));
  bot.callbackQuery(/^ad:u:(\d{1,4})$/, adminOnly(users));
  bot.callbackQuery('ad:bc', adminOnly(async (ctx) => { await ctx.answerCallbackQuery(); return broadcastStart(ctx); }));
  bot.command('broadcast', adminOnly(broadcastStart));
  bot.callbackQuery(/^bc:a:(\w+)$/, adminOnly(chooseAudience));
  bot.callbackQuery('bc:send', adminOnly(confirm));
  bot.callbackQuery('bc:cancel', adminOnly(cancel));
  stateHandlers.bc_text = receiveText;
  stateHandlers.bc_confirm = (ctx) => ctx.reply(ctx.tr('broadcastConfirmHint'));
}
