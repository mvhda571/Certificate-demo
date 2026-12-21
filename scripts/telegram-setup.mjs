// npm run telegram:setup — webhook manzili, maxfiy token va buyruqlar ro'yxatini Telegramga o'rnatadi.
// Kerakli env: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET va SITE_URL (yoki URL) — masalan https://certificate-academy.uz
import { existsSync } from 'node:fs';
import { Api } from 'grammy';

if (existsSync('.env')) process.loadEnvFile();

const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
const secret = String(process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
const site = String(process.env.SITE_URL || process.env.URL || 'https://certificate-academy.uz').replace(/\/+$/, '');

if (!token || !secret) {
  console.error('TELEGRAM_BOT_TOKEN va TELEGRAM_WEBHOOK_SECRET kerak (.env yoki muhit o‘zgaruvchilari).');
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
  console.error('TELEGRAM_WEBHOOK_SECRET faqat A-Z, a-z, 0-9, _ va - belgilaridan iborat bo‘lsin (1–256 belgi).');
  process.exit(1);
}

const COMMANDS = {
  uz: [['start', 'Boshlash va menyu'], ['menu', 'Asosiy menyu'], ['help', 'Yordam'], ['feedback', 'Fikr yuborish']],
  ru: [['start', 'Начать и меню'], ['menu', 'Главное меню'], ['help', 'Помощь'], ['feedback', 'Отправить отзыв']],
  en: [['start', 'Start and menu'], ['menu', 'Main menu'], ['help', 'Help'], ['feedback', 'Send feedback']],
};
const toCommands = (list) => list.map(([command, description]) => ({ command, description }));

const api = new Api(token);
try {
  const url = `${site}/api/telegram/webhook`;
  await api.setWebhook(url, {
    secret_token: secret,
    allowed_updates: ['message', 'callback_query'],
    max_connections: 20,
  });
  await api.setChatMenuButton({ menu_button: { type: 'web_app', text: '🌐 Sayt', web_app: { url: site } } });
  await api.setMyCommands(toCommands(COMMANDS.uz));
  for (const lang of ['uz', 'ru', 'en']) await api.setMyCommands(toCommands(COMMANDS[lang]), { language_code: lang });
  const me = await api.getMe();
  const info = await api.getWebhookInfo();
  console.log(`Bot: @${me.username}`);
  console.log(`Webhook: ${info.url} (kutilayotgan update: ${info.pending_update_count})`);
  if (info.last_error_message) console.log(`Oxirgi xato: ${info.last_error_message}`);
  if (process.env.TELEGRAM_BOT_USERNAME && process.env.TELEGRAM_BOT_USERNAME.replace(/^@/, '').toLowerCase() !== me.username.toLowerCase()) {
    console.warn(`Diqqat: TELEGRAM_BOT_USERNAME (${process.env.TELEGRAM_BOT_USERNAME}) bot nomiga (@${me.username}) mos emas.`);
  }
} catch (error) {
  // Token xabar matniga tushmasin.
  console.error('Telegram sozlamasi muvaffaqiyatsiz:', String(error?.description || error?.message || error).replace(/bot\d+:[\w-]+/g, 'bot[token]'));
  process.exit(1);
}
