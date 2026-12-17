import { safeEqual } from '../platform/payments.mjs';

// Telegram bot uchun umumiy yordamchilar: env, sirlarni solishtirish, HTML escape, matnni bo'lish.

export const botToken = () => String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
export const webhookSecret = () => String(process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
export const internalSecret = () => String(process.env.TELEGRAM_INTERNAL_SECRET || '').trim();
export const botUsername = () => String(process.env.TELEGRAM_BOT_USERNAME || '').trim().replace(/^@/, '');
// Netlify `URL` ni o'zi beradi (asosiy domen). Lokal sinovda SITE_URL bilan almashtirish mumkin.
export const siteUrl = () => String(process.env.SITE_URL || process.env.URL || 'https://certificate-demoo.netlify.app').replace(/\/+$/, '');

// Bo'sh sir hech qachon "to'g'ri" deb hisoblanmaydi.
export function secretMatches(expected, given) {
  return Boolean(expected) && safeEqual(expected, given);
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Telegram xabari 4096 belgidan oshmasligi kerak: avval paragraf, keyin qator, keyin bo'sh joy bo'yicha bo'linadi.
export function splitMessage(text, limit = 4096) {
  const parts = [];
  let rest = String(text || '');
  while (rest.length > limit) {
    const slice = rest.slice(0, limit);
    const cut = Math.max(slice.lastIndexOf('\n\n'), slice.lastIndexOf('\n'), slice.lastIndexOf(' '));
    const at = cut > limit * 0.5 ? cut : limit;
    parts.push(rest.slice(0, at).trimEnd());
    rest = rest.slice(at).trimStart();
  }
  if (rest.trim()) parts.push(rest);
  return parts;
}

// Tokendagi bot id (`<id>:<sir>`): grammy har sovuq ishga tushishda getMe so'ramasligi uchun.
export function botInfo() {
  return {
    id: Number(botToken().split(':')[0]) || 0,
    is_bot: true,
    first_name: 'Certificate',
    username: botUsername() || 'certificate_bot',
    can_join_groups: false,
    can_read_all_group_messages: false,
    supports_inline_queries: false,
    can_connect_to_business: false,
    has_main_web_app: false,
  };
}

export function redact(message) {
  return String(message ?? '')
    .replace(/bot\d+:[\w-]+/g, 'bot[token]')
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>)]*/gi, '[database URL redacted]');
}
