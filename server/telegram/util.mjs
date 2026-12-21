import { safeEqual } from '../platform/payments.mjs';

// Telegram bot uchun umumiy yordamchilar: env, sirlarni solishtirish, HTML escape, matnni bo'lish.

export const botToken = () => String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
export const webhookSecret = () => String(process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
export const internalSecret = () => String(process.env.TELEGRAM_INTERNAL_SECRET || '').trim();
export const botUsername = () => String(process.env.TELEGRAM_BOT_USERNAME || '').trim().replace(/^@/, '');
// Netlify `URL` ni o'zi beradi (asosiy domen) — u birinchi: eski SITE_URL qolib ketsa ham bot tugmalari
// asosiy domenni ochadi. SITE_URL faqat URL yo'q joyda (lokal sinov) ishlatiladi.
export const siteUrl = () => String(process.env.URL || process.env.SITE_URL || 'https://certificate-academy.uz').replace(/\/+$/, '');

// Bo'sh sir hech qachon "to'g'ri" deb hisoblanmaydi.
export function secretMatches(expected, given) {
  return Boolean(expected) && safeEqual(expected, given);
}

// Telegram faylini yuklab oladi; hajmi `maxBytes` dan oshsa null. Manzilda token bor: u hech qayerga yozilmaydi.
export async function downloadTelegramFile(api, fileId, maxBytes) {
  const file = await api.getFile(fileId);
  if (!file.file_path || (file.file_size && file.file_size > maxBytes)) return null;
  const response = await fetch(`https://api.telegram.org/file/bot${botToken()}/${file.file_path}`);
  if (!response.ok) throw new Error(`file download failed (${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  return bytes.length > maxBytes ? null : bytes;
}

// Rasm xabari: hajmi chegaradan oshmaydigan eng katta o'lcham yoki rasm-hujjat. { fileId, mime } | { tooBig } | null.
export function pickImage(message, maxBytes) {
  if (message.photo) {
    const photo = message.photo.filter((item) => !item.file_size || item.file_size <= maxBytes).at(-1);
    return photo ? { fileId: photo.file_id, mime: 'image/jpeg' } : { tooBig: true };
  }
  const doc = message.document;
  if (doc && ['image/jpeg', 'image/png', 'image/webp'].includes(doc.mime_type)) {
    return doc.file_size > maxBytes ? { tooBig: true } : { fileId: doc.file_id, mime: doc.mime_type };
  }
  return null;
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

// Telegram LaTeX'ni ko'rsatmaydi: AI javobidagi formulalar va Markdown belgilarini o'qiladigan oddiy matnga aylantiradi.
const LATEX_SYMBOLS = {
  cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠',
  approx: '≈', infty: '∞', pi: 'π', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ',
  lambda: 'λ', mu: 'μ', sigma: 'σ', Sigma: 'Σ', phi: 'φ', omega: 'ω', Omega: 'Ω', circ: '°', degree: '°',
  to: '→', rightarrow: '→', Rightarrow: '⇒', leftarrow: '←', Leftrightarrow: '⇔', in: '∈', notin: '∉',
  cup: '∪', cap: '∩', subset: '⊂', emptyset: '∅', forall: '∀', exists: '∃', angle: '∠', perp: '⊥',
  parallel: '∥', sim: '∼', equiv: '≡', ldots: '…', cdots: '⋯', dots: '…', quad: ' ', qquad: '  ',
};
const SUPERSCRIPT = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', n: 'ⁿ', '-': '⁻', '+': '⁺' };

function latexExpression(source) {
  let text = source;
  // Ichma-ich \frac{\frac{a}{b}}{c} uchun bir necha marta.
  for (let pass = 0; pass < 4; pass += 1) {
    text = text
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (match, a, b) => `(${a})/(${b})`)
      .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (match, n, x) => `${n}√(${x})`)
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (match, x) => `√(${x})`)
      .replace(/\\(?:text|mathrm|mathbf|textbf|operatorname|mathit)\s*\{([^{}]*)\}/g, '$1');
  }
  return text
    .replace(/\\left|\\right|\\displaystyle|\\,|\\;|\\!|\\:/g, '')
    .replace(/\^\{([^{}]+)\}/g, (match, power) => ([...power].every((char) => SUPERSCRIPT[char]) ? [...power].map((char) => SUPERSCRIPT[char]).join('') : `^(${power})`))
    .replace(/\^([0-9n])/g, (match, power) => SUPERSCRIPT[power])
    .replace(/_\{([^{}]+)\}/g, '_$1')
    .replace(/\\([A-Za-z]+)/g, (match, name) => LATEX_SYMBOLS[name] ?? name)
    .replace(/\\\\/g, '\n')
    .replace(/[{}]/g, '');
}

export function latexToText(markdown) {
  return String(markdown || '')
    .replace(/\$\$([\s\S]+?)\$\$/g, (match, expr) => latexExpression(expr.trim()))
    .replace(/\\\[([\s\S]+?)\\\]/g, (match, expr) => latexExpression(expr.trim()))
    .replace(/\\\(([\s\S]+?)\\\)/g, (match, expr) => latexExpression(expr.trim()))
    .replace(/\$([^$\n]+?)\$/g, (match, expr) => latexExpression(expr.trim()))
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/【\d+[^】]*】/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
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
