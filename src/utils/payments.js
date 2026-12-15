// Premium obuna uchun Click/Payme "pay by link" havolalari. Haqiqiy to'lov server/platform/payments.mjs
// dagi webhook orqali tasdiqlanadi; shu yerdagi narx faqat ko'rsatish uchun va PAYMENTS_PREMIUM_PRICE_SOM
// server muhit o'zgaruvchisi bilan mos kelishi kerak (standart qiymat: 29 000 so'm).
export const PREMIUM_PRICE_SOM = 29000

export function clickCheckoutUrl(userId) {
  const merchantId = import.meta.env.VITE_CLICK_MERCHANT_ID
  const serviceId = import.meta.env.VITE_CLICK_SERVICE_ID
  if (!merchantId || !serviceId || !userId) return null
  const params = new URLSearchParams({
    service_id: serviceId,
    merchant_id: merchantId,
    amount: String(PREMIUM_PRICE_SOM),
    transaction_param: userId,
  })
  return `https://my.click.uz/services/pay?${params.toString()}`
}

export function paymeCheckoutUrl(userId) {
  const merchantId = import.meta.env.VITE_PAYME_MERCHANT_ID
  if (!merchantId || !userId) return null
  const amountTiyin = PREMIUM_PRICE_SOM * 100
  const payload = `m=${merchantId};ac.user_id=${userId};a=${amountTiyin}`
  return `https://checkout.paycom.uz/${btoa(payload)}`
}
