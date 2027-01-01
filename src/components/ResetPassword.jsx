import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { SOCIAL_LINKS } from '../config/social'
import { fetchJson } from '../utils/fetchJson'

const ERRORS = { invalid_code: 'reset.invalid', weak_password: 'auth.errPassword', rate_limited: 'auth.errRateLimited' }
const INPUT = 'form-input rounded-2xl bg-slate-50 py-3.5 dark:bg-slate-800/70'
const post = body => fetchJson('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

// Parolni tiklash: email → kod (Telegram yoki email) → yangi parol.
export function ResetPassword({ initialEmail = '', onBack }) {
  const { t, i18n } = useTranslation()
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const admin = SOCIAL_LINKS.find(item => item.id === 'admin')

  const submit = async event => {
    event.preventDefault()
    setLoading(true); setError('')
    try {
      if (!sent) { const { email: byEmail } = await post({ email, lang: i18n.language }); setSent(byEmail ? 'reset.sentEmail' : 'reset.sent') }
      else { await post({ email, code, newPassword: password }); toast.success(t('reset.done')); onBack() }
    } catch (failure) { setError(t(ERRORS[failure.message] || 'auth.errUnavailable')) } finally { setLoading(false) }
  }

  return <section className="mx-auto w-full max-w-md rounded-[32px] border border-white/60 bg-white/90 p-6 text-slate-950 shadow-xl dark:border-white/10 dark:bg-slate-900/90 dark:text-white sm:p-9">
    <h2 className="text-2xl font-black">{t('reset.title')}</h2>
    <p role="status" className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">{t(sent || 'reset.emailHint')}</p>
    <form onSubmit={submit} className="mt-5 space-y-3">
      <input required type="email" autoComplete="email" readOnly={Boolean(sent)} value={email} onChange={event => setEmail(event.target.value)} placeholder={t('auth.email')} aria-label={t('auth.email')} className={INPUT}/>
      {sent && <><input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" value={code} onChange={event => setCode(event.target.value)} placeholder={t('reset.code')} aria-label={t('reset.code')} className={INPUT}/>
        <input required type="password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} placeholder={t('reset.newPassword')} aria-label={t('reset.newPassword')} className={INPUT}/></>}
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
      <button aria-busy={loading} disabled={loading} className="btn-primary w-full rounded-2xl py-3.5 disabled:opacity-70">{t(sent ? 'reset.save' : 'reset.send')}</button>
    </form>
    <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-300">{t('reset.noTelegram')} <a href={admin.url} target="_blank" rel="noreferrer" className="font-bold text-emerald-600">{admin.handle}</a></p>
    <button type="button" onClick={onBack} className="mt-4 text-sm font-bold text-slate-500 underline">{t('reset.back')}</button>
  </section>
}
