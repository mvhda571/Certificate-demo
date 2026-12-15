// O'zbekcha sana va raqam formatlari. Brauzerlarning ko'pida 'uz-UZ' Intl ma'lumoti to'liq emas
// ("2026 M12 15", "29,000" chiqadi), shuning uchun formatni qo'lda yig'amiz. Vaqt — Toshkent bo'yicha.

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tashkent',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function tashkentParts(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return Object.fromEntries(partsFormatter.formatToParts(date).map(part => [part.type, part.value]))
}

// "15.12.2026, 19:14"
export function formatDateTime(value) {
  const parts = value ? tashkentParts(value) : null
  return parts ? `${parts.day}.${parts.month}.${parts.year}, ${parts.hour}:${parts.minute}` : '—'
}

// "14-yanvar 2027"
export function formatLongDate(value) {
  const parts = value ? tashkentParts(value) : null
  return parts ? `${Number(parts.day)}-${MONTHS[Number(parts.month) - 1]} ${parts.year}` : '—'
}

// 29000 → "29 000" (bo'shliq bilan, o'zbek yozuviga mos)
export function formatNumber(value) {
  const number = Math.round(Number(value) || 0)
  return String(Math.abs(number)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ').replace(/^/, number < 0 ? '−' : '')
}

// Interfeys tiliga mos sana: o'zbekchada qo'lda ("14-yanvar 2027"), ru/en da brauzer formati.
export function formatLocalizedDate(value, language) {
  const lang = String(language || 'uz').slice(0, 2)
  if (lang === 'uz') return formatLongDate(value)
  return new Date(value).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US')
}
