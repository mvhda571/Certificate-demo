// Email yuborish (Brevo, bepul tarifi kuniga 300 ta xat). Kalit yoki jo'natuvchi manzil yozilmagan bo'lsa, email funksiyalari o'chiq turadi.
const ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 8_000;
const settings = () => ({ key: process.env.BREVO_API_KEY?.trim(), from: process.env.EMAIL_FROM?.trim() });

export const emailEnabled = () => { const { key, from } = settings(); return Boolean(key && from); };

const TEXTS = {
  uz: { subject: 'Tasdiqlash kodi', lead: 'Certificate Academy uchun kodingiz:', note: (m) => `Kod ${m} daqiqa amal qiladi. Uni hech kimga aytmang. Agar kodni siz so‘ramagan bo‘lsangiz, bu xatga e’tibor bermang.` },
  ru: { subject: 'Код подтверждения', lead: 'Ваш код для Certificate Academy:', note: (m) => `Код действует ${m} минут. Никому его не сообщайте. Если вы не запрашивали код, просто не обращайте внимания на это письмо.` },
  en: { subject: 'Verification code', lead: 'Your Certificate Academy code:', note: (m) => `The code is valid for ${m} minutes. Do not share it with anyone. If you did not ask for it, ignore this email.` },
};

// 'sent' | 'invalid' (manzil noto'g'ri) | 'failed' (kunlik limit, sozlama yoki tarmoq xatosi)
export async function sendCodeEmail({ to, code, minutes, lang = 'uz' }) {
  const { key, from } = settings();
  const text = TEXTS[lang] || TEXTS.uz;
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Certificate Academy', email: from },
        to: [{ email: to }],
        subject: `${code} — ${text.subject}`,
        textContent: `${text.lead} ${code}\n\n${text.note(minutes)}`,
        htmlContent: `<div style="font-family:Arial,sans-serif;max-width:440px;margin:0 auto;padding:24px;color:#0f172a"><p style="font-size:16px">${text.lead}</p><p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:16px 0">${code}</p><p style="font-size:14px;line-height:1.6;color:#475569">${text.note(minutes)}</p></div>`,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return 'sent';
    const reason = String((await response.json().catch(() => ({}))).message || '');
    if (response.status === 400 && /valid in to\b/i.test(reason)) return 'invalid';
    console.error('[mail] Brevo rejected the email:', response.status, reason.slice(0, 200));
  } catch (error) {
    console.error('[mail] Brevo request failed:', error?.name || 'error');
  }
  return 'failed';
}
