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
  menuHint: 'Quyidagi menyudan tanlang.',
  accessExpired: 'Bepul sinov muddati tugagan. Davom etish uchun obunani faollashtiring.',

  subject_math: 'Matematika',
  'subject_ona-tili': 'Ona tili',
  subject_adabiyot: 'Adabiyot',
  subject_tarix: 'Tarix',
  sampleButton: '🧪 3 ta namuna savol',
  sampleEnd: 'Ko‘proq savollar, kunlik test, streak va AI Tutor uchun saytda bepul ro‘yxatdan o‘ting va botni ulang.',
  testMenu: 'Fan tanlang yoki kunlik testni boshlang:',
  dailyButton: '📅 Kunlik test (5 savol)',
  mistakesButton: '🔁 Xatolarim ({count})',
  chooseCount: '{subject}: nechta savol?',
  count: '{n} ta',
  questionOf: 'Savol {n}/{total}',
  questionsUzOnly: 'Eslatma: savollar hozircha faqat o‘zbek tilida.',
  yourAnswer: 'Javobingiz: {letter}',
  answerCorrect: '✅ To‘g‘ri!',
  answerWrong: '❌ Noto‘g‘ri. To‘g‘ri javob: <b>{letter}) {option}</b>',
  alreadyAnswered: 'Bu savolga javob berilgan.',
  quizResult: '🏁 <b>Natija: {correct}/{total}</b> ({percent}%)',
  quizSkipped: 'Rasmi ochilmagan {count} ta savol o‘tkazib yuborildi.',
  wrongList: 'Xato qilingan savollar:',
  dailyDone: '🔥 Kunlik test bajarildi! Streak: {streak} kun.',
  dailyAlready: 'Bugungi kunlik test bajarilgan. Streak: {streak} kun. Ertaga yangi savollar!',
  noMistakes: 'Xato savollar yo‘q. Zo‘r!',
  noQuestions: 'Savollar topilmadi.',

  statsTitle: '📊 Natijam',
  statsXp: '⭐ XP: {xp}',
  statsStreak: '🔥 Streak: {streak} kun',
  statsRank: '🏆 Reytingdagi o‘rin: {place}',
  statsExam: '📅 Imtihongacha: {days} kun',
  statsNoExam: '📅 Imtihon sanasi kiritilmagan (saytda Profil → Maqsad).',
  statsExamPassed: '📅 Imtihon sanasi o‘tib ketgan.',
  statsBot: 'Botdagi to‘g‘ri javoblar:',
  statsBotEmpty: 'Hali botda test yechilmagan.',

  premiumTitle: '💎 Obuna',
  premiumAdmin: 'Siz administratorsiz — barcha bo‘limlar ochiq.',
  premiumPaid: '✅ Obuna faol: {until} gacha.',
  premiumTrial: '🎁 Bepul sinov ({days} kun): {until} gacha.',
  premiumExpired: '⛔ Sinov muddati tugagan, obuna faol emas.',
  premiumPrice: 'Narx: <b>{price} so‘m</b> / {days} kun.',
  payToCard: 'Quyidagi kartaga o‘tkazing va chek skrinshotini yuboring:',
  sendReceiptFor: '📤 Chek yuborish (*{last4})',
  noCards: 'Hozircha to‘lov kartasi qo‘shilmagan. Birozdan so‘ng urinib ko‘ring.',
  lastRejected: 'Oldingi so‘rov rad etilgan: {reason}',
  sendReceipt: 'Chek rasmini (skrinshot) shu yerga yuboring.',
  receiptAccepted: '✅ Chek qabul qilindi. Administrator tekshirgach, xabar beramiz.',
  receiptInvalid: 'Chek rasmi o‘qilmadi. JPG yoki PNG skrinshot yuboring.',
  receiptSize: 'Chek rasmi juda kichik yoki juda katta. Boshqa skrinshot yuboring.',
  receiptPending: '⏳ Oldingi so‘rovingiz hali ko‘rib chiqilmoqda.',
  receiptTooMany: 'Bugun juda ko‘p so‘rov yubordingiz. Ertaga qayta urinib ko‘ring.',
  receiptCard: 'Bu karta endi faol emas. 💎 Obuna bo‘limini qayta oching.',
  receiptApproved: '🎉 To‘lovingiz tasdiqlandi! Obuna {until} gacha faol.',
  receiptRejected: '❌ To‘lov so‘rovingiz rad etildi.\nSabab: {reason}\n\nSavollar bo‘lsa, /feedback orqali yozing.',

  receiptCaption: '🧾 <b>Yangi chek</b>\n{name} ({email})\nSumma: {amount} so‘m\nKarta: {card}',
  approve: '✅ Tasdiqlash',
  reject: '❌ Rad etish',
  forbidden: 'Bu amal faqat administrator uchun.',
  approvedToast: 'Tasdiqlandi',
  approvedBy: '✅ Tasdiqlandi. Obuna {until} gacha.',
  alreadyReviewed: 'Bu so‘rov allaqachon ko‘rib chiqilgan.',
  rejectReasonAsk: 'Rad etish sababini yozing (o‘quvchiga yuboriladi):',
  rejectedDone: '❌ Rad etildi, o‘quvchiga sabab yuborildi.',

  reminderTitle: '⏰ Kunlik eslatma (Toshkent vaqti)',
  reminderOn: 'Hozir: har kuni {time} da. Bugun o‘qib bo‘lgan bo‘lsangiz, eslatma kelmaydi.',
  reminderDisabled: 'Hozir: o‘chirilgan.',
  reminderOff: 'O‘chirish',

  autoReminder: '📚 Bugun hali o‘qimadingiz. 5 daqiqalik kunlik test bilan boshlang!',
  autoStreakRisk: '🔥 {streak} kunlik streakingiz bugun uzilishi mumkin! Kunlik testni yeching.',
  autoTrial2d: '⏳ Bepul sinov {until} da tugaydi (2 kun qoldi). Darslar to‘xtamasligi uchun obunani faollashtiring.',
  autoTrialEnd: '⏳ Bepul sinov bugun tugaydi. Davom etish uchun obunani faollashtiring.',
  autoSub3d: '💎 Obunangiz {until} da tugaydi (3 kun qoldi). Uzaytirishni unutmang.',
  autoExam: '📅 Imtihongacha {days} kun qoldi! Bugun ham bir oz tayyorlaning.',

  statsAdmin: '<b>📈 Statistika</b>\nJami o‘quvchilar: {students}\nBugun yangi: {newToday}\nBugun faol: {activeToday}\nSinovda: {onTrial}\nObunachilar: {subscribers}\nOylik tushum: {month} so‘m\nBotga ulanganlar: {linked}\nKutilayotgan cheklar: {pending}',
  dailyReportTitle: '🗓 <b>Kunlik hisobot</b>',
  dailyReportToday: 'Bugungi tushum: {today} so‘m',

  broadcastAudience: 'Xabar kimga yuborilsin?',
  audience_all: 'Hamma',
  audience_trial: 'Sinovdagilar',
  audience_expired: 'Muddati tugaganlar',
  broadcastAskText: 'Qabul qiluvchilar: {audience}. Xabar matnini yozing:',
  broadcastPreview: '<b>Ko‘rib chiqish</b> — {audience}, {count} ta qabul qiluvchi:',
  broadcastSend: '📤 Yuborish',
  broadcastConfirmHint: 'Yuborish yoki bekor qilish tugmasini bosing.',
  broadcastQueued: '⏳ Yuborilmoqda. Tugagach natijani yozaman.',
  broadcastDone: '✅ Ommaviy xabar tugadi. Yetdi: {delivered}, yetmadi: {failed}.',
  cancel: 'Bekor qilish',
  cancelled: 'Bekor qilindi.',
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
