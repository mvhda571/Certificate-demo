import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchJson } from '../utils/fetchJson'

const ERRORS = { invalid_code: 'verify.invalid', invalid_email: 'verify.badEmail', rate_limited: 'auth.errRateLimited' }
const post = body => fetchJson('/api/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

// Ro'yxatdan o'tgach: emailga kelgan 6 xonali kod. Email xizmati ishlamasa server `skipped` qaytaradi va o'quvchi kutib qolmaydi.
export function VerifyEmail({ email, onVerified, onSkipped, onChangeEmail }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [wait, setWait] = useState(0)
  const [loading, setLoading] = useState(false)
  const [round, setRound] = useState(0)

  // Ota komponent funksiyalari har renderda yangilanadi, kod esa faqat ochilganda va tugma bosilganda yuboriladi.
  const send = useEffectEvent(() => post({ lang }).then(({ skipped, resendSeconds, user }) => {
    if (user) onVerified(user)
    else if (skipped) onSkipped()
    else { setSent(true); setWait(resendSeconds) }
  }, failure => setError(ERRORS[failure.message] || 'auth.errUnavailable')))
  useEffect(() => { send() }, [round])
  useEffect(() => {
    if (wait <= 0) return undefined
    const timer = window.setTimeout(() => setWait(wait - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [wait])

  const submit = async event => {
    event.preventDefault()
    setLoading(true); setError('')
    try { onVerified((await post({ code })).user) } catch (failure) { setError(ERRORS[failure.message] || 'auth.errUnavailable'); setLoading(false) }
  }

  return <section className="w-full max-w-md rounded-[32px] border border-white/60 bg-white/90 p-6 text-slate-950 shadow-xl dark:border-white/10 dark:bg-slate-900/90 dark:text-white sm:p-9">
    <h2 className="text-2xl font-black">{t('verify.title')}</h2>
    {(sent || !error) && <p role="status" className="mt-2 break-words text-sm leading-6 text-slate-500 dark:text-slate-300">{sent ? t('verify.sent', { email, interpolation: { escapeValue: false } }) : t('verify.sending')}</p>}
    <form onSubmit={submit} className="mt-5 space-y-3">
      <input required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" value={code} onChange={event => { setCode(event.target.value); setError('') }} placeholder={t('verify.code')} aria-label={t('verify.code')} className="form-input rounded-2xl bg-slate-50 py-3.5 text-center text-xl font-bold tracking-widest placeholder:text-base placeholder:font-normal placeholder:tracking-normal dark:bg-slate-800/70"/>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">{t(error)}</p>}
      <button aria-busy={loading} disabled={loading} className="btn-primary w-full rounded-2xl py-3.5 disabled:opacity-70">{t('verify.confirm')}</button>
    </form>
    <button type="button" disabled={wait > 0} onClick={() => { setError(''); setRound(round + 1) }} className="mt-4 block text-sm font-bold text-emerald-700 disabled:text-slate-500 dark:text-emerald-400">{wait > 0 ? t('verify.wait', { seconds: wait }) : t('verify.resend')}</button>
    <button type="button" onClick={onChangeEmail} className="mt-3 block text-left text-sm font-semibold text-slate-500 underline dark:text-slate-300">{t('verify.change')}</button>
  </section>
}
