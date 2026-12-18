// Pro obuna (karta orqali to'lov) uchun umumiy yordamchilar: server xato kodlari matni va chek rasmini siqish.

const ERROR_TEXT = {
  unauthenticated: 'Avval tizimga kiring.',
  forbidden: 'Bu amal faqat administrator uchun.',
  origin_not_allowed: 'So‘rov boshqa saytdan yuborilgan.',
  invalid_card: 'Karta tanlanmagan yoki u endi faol emas.',
  invalid_receipt: 'Chek rasmi o‘qilmadi. JPG yoki PNG skrinshot yuboring.',
  invalid_receipt_size: 'Chek rasmi juda kichik yoki juda katta.',
  request_too_large: 'Rasm juda katta. Boshqa skrinshot yuboring.',
  request_pending: 'Oldingi so‘rovingiz hali ko‘rib chiqilmoqda.',
  too_many_requests: 'Bugun juda ko‘p so‘rov yubordingiz. Ertaga qayta urinib ko‘ring.',
  request_not_pending: 'Bu so‘rov allaqachon ko‘rib chiqilgan.',
  reject_reason_required: 'Rad etish sababini yozing.',
  invalid_card_number: 'Karta raqami 16 ta raqamdan iborat bo‘lishi kerak.',
  invalid_holder_name: 'Karta egasining ismini to‘liq yozing.',
  invalid_bank: 'Bank nomi juda uzun.',
  card_not_found: 'Karta topilmadi. Sahifani yangilab, boshqa kartani tanlang.',
  backend_not_configured: 'Xizmat vaqtincha ishlamayapti. Bir necha daqiqadan keyin qayta urinib ko‘ring.',
  invalid_avatar: 'Rasm o‘qilmadi. JPG yoki PNG rasm tanlang.',
  invalid_access_update: 'Kunlar soni noto‘g‘ri.',
  user_not_found: 'Foydalanuvchi topilmadi. Ro‘yxatni yangilang.',
  invalid_feedback_update: 'Javob matni juda qisqa yoki juda uzun.',
}

export function premiumErrorText(code) {
  return ERROR_TEXT[code] || 'Amalni bajarib bo‘lmadi. Sahifani yangilab qayta urinib ko‘ring; takrorlansa, “Adminga yozish” orqali xabar bering.'
}

const MAX_SIDE = 1400
const MAX_DATA_URL_CHARS = 1_500_000

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => { URL.revokeObjectURL(url); resolve(image) }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('invalid_receipt')) }
    image.src = url
  })
}

// Skrinshotni JPEG'ga siqadi (uzun tomoni ≤1400px), shunda u serverning ~1.2 MB chegarasiga sig'adi.
export async function compressReceipt(file) {
  if (!file?.type?.startsWith('image/')) throw new Error('invalid_receipt')
  const image = await loadImage(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  for (const quality of [0.85, 0.7, 0.55]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrl.length <= MAX_DATA_URL_CHARS) return dataUrl
  }
  throw new Error('request_too_large')
}

// PRO hozir faolmi (premium_until kelajakda bo'lsa).
export function isPremiumActive(premiumUntil) {
  return Boolean(premiumUntil) && new Date(premiumUntil).getTime() > Date.now()
}

const DAY_MS = 24 * 60 * 60 * 1000

// Profil (server'dan kelgan access) asosida joriy holat: sinov/obuna/tugagan va qolgan kunlar.
// Vaqt o'tishi bilan sinov tugashini ham hisobga oladi (sahifa ochiq turganda ham).
export function getAccess(profile, now = Date.now()) {
  const access = profile?.access
  if (profile?.role === 'admin' || access?.status === 'admin') return { status: 'admin', active: true, daysLeft: null, endsAt: null }
  if (!access) return { status: 'unknown', active: true, daysLeft: null, endsAt: null }
  const paidUntil = access.paidUntil ? new Date(access.paidUntil).getTime() : 0
  const trialEnds = access.trialEndsAt ? new Date(access.trialEndsAt).getTime() : 0
  const daysLeft = (end) => Math.max(0, Math.ceil((end - now) / DAY_MS))
  if (paidUntil > now) return { status: 'paid', active: true, daysLeft: daysLeft(paidUntil), endsAt: access.paidUntil, trialDays: access.trialDays }
  if (trialEnds > now) return { status: 'trial', active: true, daysLeft: daysLeft(trialEnds), endsAt: access.trialEndsAt, trialDays: access.trialDays }
  return { status: 'expired', active: false, daysLeft: 0, endsAt: null, trialDays: access.trialDays }
}

// Profil rasmini 256x256 kvadrat JPEG ga qirqib siqadi (markazdan).
export async function compressAvatar(file) {
  if (!file?.type?.startsWith('image/')) throw new Error('invalid_avatar')
  const image = await loadImage(file)
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, 256, 256)
  context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 256, 256)
  return canvas.toDataURL('image/jpeg', 0.85)
}
