// Telegram testlari uchun umumiy soxtalar. Env bot modullari import qilinishidan oldin o'rnatiladi.
process.env.TELEGRAM_BOT_TOKEN = '123456:test-token';
process.env.TELEGRAM_WEBHOOK_SECRET = 'webhook-secret';
process.env.TELEGRAM_BOT_USERNAME = 'certificate_test_bot';
process.env.TELEGRAM_INTERNAL_SECRET = 'internal-secret';

// Tagged-template SQL soxtasi: so'rov matnidagi bo'lak bo'yicha javob beradi, noma'lum so'rovda xato.
export function mockSql(routes) {
  const queries = [];
  const sql = async (strings, ...values) => {
    const query = strings.join('?');
    queries.push({ query, values });
    for (const [pattern, respond] of routes) {
      if (query.includes(pattern)) return respond(values, query);
    }
    throw new Error(`Unexpected SQL in test: ${query}`);
  };
  sql.queries = queries;
  sql.ran = (pattern) => queries.some(({ query }) => query.includes(pattern));
  return sql;
}

// grammy API chaqiruvlarini tarmoqqa chiqarmasdan yozib oladi.
export function fakeApi(bot) {
  const calls = [];
  bot.api.config.use(async (prev, method, payload) => {
    calls.push({ method, payload });
    const result = ['sendMessage', 'sendPhoto', 'editMessageText', 'editMessageCaption'].includes(method)
      ? { message_id: calls.length, date: 0, chat: { id: payload.chat_id, type: 'private' }, text: payload.text || '' }
      : true;
    return { ok: true, result };
  });
  return calls;
}

export function textUpdate(updateId, chatId, text) {
  const command = text.startsWith('/') ? text.split(' ')[0] : null;
  return {
    update_id: updateId,
    message: {
      message_id: updateId,
      date: 0,
      chat: { id: chatId, type: 'private' },
      from: { id: chatId, is_bot: false, first_name: 'Test', language_code: 'uz' },
      text,
      ...(command ? { entities: [{ type: 'bot_command', offset: 0, length: command.length }] } : {}),
    },
  };
}

export function callbackUpdate(updateId, chatId, data) {
  return {
    update_id: updateId,
    callback_query: {
      id: `cb-${updateId}`,
      chat_instance: 'x',
      from: { id: chatId, is_bot: false, first_name: 'Test', language_code: 'uz' },
      message: { message_id: 1, date: 0, chat: { id: chatId, type: 'private' }, text: 'old' },
      data,
    },
  };
}

// Har update uchun: chat limiti, akkaunt o'qish, sessiya — umumiy javoblar.
export const baseRoutes = (account = null, session = null) => [
  ['INSERT INTO telegram_updates', () => [{ update_id: 1 }]],
  ['INSERT INTO auth_rate_limits', () => [{ hit_count: 1 }]],
  ['INSERT INTO telegram_chats', () => []],
  ['SET referred_by = tc.referred_by', () => []],
  ['SET referral_rewarded_at', () => []],
  ['FROM telegram_accounts ta', () => (account ? [account] : [])],
  ['INSERT INTO telegram_sessions', () => []],
  ['FROM telegram_sessions', () => (session ? [session] : [])],
];
