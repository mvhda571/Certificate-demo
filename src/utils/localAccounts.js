import { clearStoredReferral, readStoredReferral } from './referral'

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
    if (error === 'weak_password') return { error: 'errPassword' }
    if (error === 'invalid_credentials') return { error: 'errWrongPassword' }
    if (error === 'rate_limited') return { error: 'errRateLimited' }
    return { error: 'errUnavailable' }
  } catch {
    return { error: 'errUnavailable' }
  }
}

export async function registerAccount({ firstName, lastName, email, password }) {
  const referralCode = readStoredReferral()
  const result = await send('/api/auth/register', 'POST', { firstName, lastName, email, password, ...(referralCode ? { referralCode } : {}) })
  if (result.account) clearStoredReferral()
  return result
}

export async function verifyAccount({ email, password }) {
  return send('/api/auth/login', 'POST', { email, password })
}

export async function saveOnboarding(_email, answers) {
  return send('/api/auth/profile', 'PATCH', answers)
}
