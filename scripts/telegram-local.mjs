// npm run telegram:local — botni lokal (long polling) rejimida ishga tushiradi, deploy va webhook'siz demo uchun.
// Kerakli env: .env dagi TELEGRAM_* va .env.demo dagi DATABASE_URL (test branch bazasi).
// shortcut: cron/background funksiyalar (eslatmalar, kunlik hisobot) lokal ishlamaydi; production uchun webhook (telegram:setup) ishlating.
import { existsSync } from 'node:fs';
import { getDatabase } from '../server/platform/db.mjs';
import { createBot } from '../server/telegram/bot.mjs';
import { siteUrl } from '../server/telegram/util.mjs';

for (const f of ['.env', '.env.demo']) if (existsSync(f)) process.loadEnvFile(f);

const bot = createBot({ sql: getDatabase() });
bot.catch((err) => console.error('[telegram] xato:', err.error?.message || err.message));
await bot.api.deleteWebhook();
// Xabar maydoni yonidagi doimiy tugma: saytni Telegram ichida ochadi.
const site = siteUrl();
await bot.api.setChatMenuButton({ menu_button: { type: 'web_app', text: '🌐 Sayt', web_app: { url: site } } });
await bot.start({ onStart: (me) => console.log(`Bot ishlayapti: https://t.me/${me.username}  (to'xtatish: Ctrl+C)`) });
