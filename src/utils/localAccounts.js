async function send(path, method, payload) {
  try {
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok && result.user) return { account: result.user }

    const error = result.error
    if (error === 'email_exists') return { error: 'errExists' }
    if (error === 'name_not_allowed') return { error: 'errName' }
    if (error === 'weak_password') return { error: 'errPassword' }
    if (error === 'invalid_credentials') return { error: 'errWrongPassword' }
    if (error === 'rate_limited') return { error: 'errRateLimited' }
    if (error === 'invalid_referral_code') return { error: 'errReferralCode' }
    if (error === 'referral_not_allowed') return { error: 'errReferralNotAllowed' }
    return { error: 'errUnavailable' }
  } catch {
    return { error: 'errUnavailable' }
  }
}

export async function registerAccount({ firstName, lastName, email, password, referralCode }) {
  return send('/api/auth/register', 'POST', { firstName, lastName, email, password, referralCode: referralCode?.trim() || undefined })
}

// Taklif havolasidagi promokod (?ref=KOD → main.jsx cert_ref cookie'ga yozadi) — formaga oldindan qo'yiladi.
export function referralCodeFromLink() {
  const value = document.cookie.match(/(?:^|;\s*)cert_ref=([^;]+)/)?.[1] || ''
  return /^[A-Za-z0-9]{4,12}$/.test(value) ? value.toUpperCase() : ''
}

export async function verifyAccount({ email, password }) {
  return send('/api/auth/login', 'POST', { email, password })
}

export async function saveOnboarding(_email, answers) {
  return send('/api/auth/profile', 'PATCH', answers)
}
