import { premiumErrorText } from './premium'

// Har bir xato matni o'quvchiga keyin nima qilishni aytadi.
const TEXT = {
  unauthenticated: 'Sessiya tugagan. Sahifani yangilab, qayta kiring.',
  subscription_required: 'Bepul sinov muddati tugagan. Profil → Obuna bo‘limida obunani yangilang — progressingiz saqlanib qoladi.',
  rate_limited: 'Juda ko‘p urinish bo‘ldi. 1 soatdan keyin qayta urinib ko‘ring.',
  invalid_input: 'Ma’lumot noto‘g‘ri to‘ldirilgan. Maydonlarni tekshirib, qayta yuboring.',
  not_found: 'Topilmadi. Ro‘yxatga qaytib, boshqasini tanlang.',
  origin_not_allowed: 'So‘rov rad etildi. Sahifani yangilab, qayta urinib ko‘ring.',
  backend_not_configured: 'Xizmat vaqtincha ishlamayapti. Bir necha daqiqadan keyin qayta urinib ko‘ring.',
  internal_error: 'Kutilmagan xato. Sahifani yangilang; takrorlansa, “Adminga yozish” orqali xabar bering.',
  'Failed to fetch': 'Internet aloqasi yo‘q. Ulanishni tekshirib, qayta urinib ko‘ring.',
}

export const apiErrorText = (code) => TEXT[code] || premiumErrorText(code)
