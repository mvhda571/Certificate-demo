// "Do'stingni taklif qil": ?ref=KOD havolasi bilan kelgan mehmonning kodi brauzerda 30 kun saqlanadi
// va ro'yxatdan o'tish (email yoki Google) so'roviga qo'shiladi. Bonusni server beradi (server/platform/referrals.mjs).
const STORAGE_KEY = 'certificate.referral'
const TTL_MS = 30 * 24 * 60 * 60 * 1000
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/

export function normalizeReferralCode(value) {
  const code = String(value ?? '').trim().toUpperCase()
  return CODE_PATTERN.test(code) ? code : ''
}

export function captureReferralFromUrl() {
  try {
    const url = new URL(window.location.href)
    const raw = url.searchParams.get('ref')
    if (raw === null) return
    const code = normalizeReferralCode(raw)
    if (code) localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, savedAt: Date.now() }))
    // Kod manzil satrida qolmasin (ulashilgan sahifa havolasiga tasodifan ilashmasligi uchun).
    url.searchParams.delete('ref')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // localStorage yoki history ishlamasa taklif shunchaki hisobga olinmaydi.
  }
}

export function readStoredReferral() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (!saved || Date.now() - Number(saved.savedAt) > TTL_MS) return ''
    return normalizeReferralCode(saved.code)
  } catch {
    return ''
  }
}

export function clearStoredReferral() {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* e'tiborsiz */ }
}

export function referralLink(code) {
  return `${window.location.origin}/?ref=${encodeURIComponent(code)}`
}

export async function fetchReferralSummary() {
  const response = await fetch('/api/auth/referral', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || !result.referral) throw new Error(result.error || 'referral_unavailable')
  return result.referral
}
