// Bot matnlari. {nom} o'rniga t() parametrlari qo'yiladi. Kalit tanlangan tilda bo'lmasa, o'zbekcha olinadi.
// Narx, kunlar va limitlar matnga yozilmaydi — ular koddan (premiumPriceSom, trialDays, dailyLimit) parametr bo'lib keladi.

const uz = {
  menuTest: '📝 Test',
  menuStats: '📊 Natijam',
  menuTutor: '🤖 AI Tutor',
  menuPremium: '💎 Obuna',
  menuReminder: '⏰ Eslatma',
  menuSettings: '⚙️ Sozlamalar',

  welcomeLinked: 'Assalomu alaykum, <b>{name}</b>! Akkauntingiz ulangan. Quyidagi menyudan tanlang.',
  welcomeGuest: 'Assalomu alaykum! Bu Certificate platformasining boti.\n\nAkkauntni ulash uchun saytda <b>Profil → Telegram botni ulash</b> tugmasini bosing. Hozircha 3 ta namuna savolni yechib ko‘rishingiz mumkin.',
  linkOk: '✅ Akkaunt ulandi: <b>{name}</b>.',
  linkInvalid: 'Ulash havolasi noto‘g‘ri. Saytda Profil → Telegram botni ulash tugmasini qayta bosing.',
  linkExpired: 'Ulash havolasi muddati tugagan (10 daqiqa). Saytda tugmani qayta bosing.',
  linkUsed: 'Bu ulash havolasi allaqachon ishlatilgan. Saytda tugmani qayta bosing.',
  linkFailed: 'Akkauntni ulab bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.',
  suspended: 'Akkauntingiz vaqtincha bloklangan. Savollar bo‘lsa, administratorga yozing.',
  needAccount: 'Bu bo‘lim uchun akkaunt kerak. Saytda bepul ro‘yxatdan o‘ting va Profil sahifasidan botni ulang.',
  startOnSite: '🌐 Saytda bepul boshlash',
  openSite: '🌐 Saytni ochish',
  soon: 'Bu bo‘lim tez orada ishga tushadi.',
  unknown: 'Tushunmadim. Quyidagi menyudan foydalaning.',
  error: 'Xatolik yuz berdi. Birozdan so‘ng qayta urinib ko‘ring.',
  help: '<b>Yordam</b>\n\n📝 Test — fan bo‘yicha savollar, kunlik test va xatolar ustida ishlash\n📊 Natijam — XP, streak, reyting\n🤖 AI Tutor — savolingizga javob\n💎 Obuna — holat va to‘lov\n⏰ Eslatma — har kuni o‘qishni eslatish\n⚙️ Sozlamalar — til, ulanish\n\nFikr yoki muammo bo‘lsa, /feedback buyrug‘ini yuboring.',
  settingsTitle: '<b>Sozlamalar</b>\nAkkaunt: {name}\nTil: {language}',
  settingsUnlink: '🔌 Botni uzish',
  settingsUnlinked: 'Bot akkauntdan uzildi. Qayta ulash uchun saytdagi Profil sahifasidan foydalaning.',
};

export const TEXTS = { uz };

export const LANGUAGES = ['uz', 'ru', 'en'];

export function normalizeLanguage(code) {
  const value = String(code || '').slice(0, 2).toLowerCase();
  return LANGUAGES.includes(value) ? value : 'uz';
}

export function t(lang, key, params = {}) {
  const template = TEXTS[lang]?.[key] ?? TEXTS.uz[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

// Asosiy menyu tugmasi qaysi tilda bosilgan bo'lsa ham bir xil amalni topish uchun.
export function menuAction(text) {
  for (const key of ['menuTest', 'menuStats', 'menuTutor', 'menuPremium', 'menuReminder', 'menuSettings']) {
    if (LANGUAGES.some((lang) => TEXTS[lang]?.[key] === text)) return key;
  }
  return null;
}
