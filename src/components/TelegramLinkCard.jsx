import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useUserStore } from '../store/useUserStore'
import { formatLocalizedDate } from '../utils/format'
import { ContentStatus } from './ContentStatus'
import { FiCheckCircle, FiSend, FiXCircle } from 'react-icons/fi'

// Profil → "Telegram botni ulash": server 10 daqiqalik bir martalik havola beradi, bot uni tekshirib ulaydi.
async function request(method) {
  const response = await fetch('/api/telegram/link', {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'request_failed')
  return data
}

export function TelegramLinkCard() {
  const { t, i18n } = useTranslation()
  const isAdmin = useUserStore(state => state.profile.role === 'admin')
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(false)

  const refresh = useCallback(() => request('GET').then(data => {
    setStatus(data)
    if (data.linked) setWaiting(false)
  }, () => {
    setStatus(current => current && !current.unavailable ? current : { linked: false, unavailable: true })
  }), [])

  useEffect(() => {
    const timer = setTimeout(refresh, 0)
    window.addEventListener('focus', refresh)
    return () => { clearTimeout(timer); window.removeEventListener('focus', refresh) }
  }, [refresh])

  // Havola ochilgach, bot ulaguncha (ko'pi bilan 10 daqiqa) holat tekshirib turiladi.
  useEffect(() => {
    if (!waiting) return undefined
    const timer = setInterval(refresh, 4000)
    const stop = setTimeout(() => setWaiting(false), 10 * 60 * 1000)
    return () => { clearInterval(timer); clearTimeout(stop) }
  }, [waiting, refresh])

  async function connect() {
    // Brauzer popup'ni bloklamasligi uchun oyna bosish paytida ochiladi, manzil keyin beriladi.
    const tab = window.open('', '_blank')
    setBusy(true)
    try {
      const { url } = await request('POST')
      if (tab) {
        tab.opener = null
        tab.location.href = url
      } else {
        window.location.href = url
      }
      setWaiting(true)
    } catch (error) {
      tab?.close()
      toast.error(t(`ui.telegram.errors.${error.message}`, { defaultValue: t('ui.telegram.linkFailed') }))
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    setBusy(true)
    try {
      await request('DELETE')
      setStatus(current => ({ ...current, linked: false, linkedAt: null }))
      toast.success(t('ui.telegram.unlinked'))
    } catch {
      toast.error(t('ui.telegram.unlinkFailed'))
    } finally {
      setBusy(false)
    }
  }

  const linked = Boolean(status?.linked)
  return <section className="card-panel space-y-4 p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold">Telegram bot</h2>
        <p className="text-sm text-slate-500">{t('ui.telegram.text')}</p>
      </div>
      {status && !status.unavailable && <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${linked ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
        {linked ? <><FiCheckCircle/> {t('ui.telegram.linked')}</> : <><FiXCircle/> {t('ui.telegram.notLinked')}</>}
      </span>}
    </div>
    {linked && status.blocked && <p className="text-sm text-amber-600">{t('ui.telegram.blocked')}</p>}
    {linked && status.linkedAt && <p className="text-sm text-slate-500">{t('ui.telegram.linkedAt', { date: formatLocalizedDate(status.linkedAt, i18n.language) })}</p>}
    {!linked && waiting && <p className="text-sm text-slate-500">{t('ui.telegram.waitA')} <b>Start</b> {t('ui.telegram.waitB')}</p>}
    {!isAdmin && status?.referral && <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
      <p className="font-bold">👥 {t('ui.telegram.invite')}</p>
      <p className="text-slate-500">{t('ui.telegram.refA')} <b>{t('ui.telegram.refDays')}</b>{t('ui.telegram.refB').startsWith('.') ? '' : ' '}{t('ui.telegram.refB')} <b>{status.referral.invited}</b>, {t('ui.telegram.refC')} <b>{status.referral.rewarded}</b>.</p>
      {status.referral.code && <div className="flex items-center gap-2">
        <span className="text-slate-500">{t('ui.telegram.promo')}:</span>
        <b className="rounded-lg bg-white px-3 py-1.5 font-mono text-base tracking-[.2em] text-emerald-700 ring-1 ring-emerald-200 dark:bg-slate-900 dark:text-emerald-300 dark:ring-emerald-500/30">{status.referral.code}</b>
        <button type="button" className="btn-secondary px-3 py-2" onClick={() => navigator.clipboard?.writeText(status.referral.code).then(() => toast.success(t('ui.telegram.promoCopied')), () => {})}>{t('ui.copy')}</button>
      </div>}
      <div className="flex gap-2">
        <input readOnly value={status.referral.siteLink} onFocus={event => event.target.select()} className="form-input min-w-0 flex-1 text-xs" aria-label={t('ui.telegram.linkLabel')}/>
        <button type="button" className="btn-secondary" onClick={() => navigator.clipboard?.writeText(status.referral.siteLink).then(() => toast.success(t('ui.telegram.linkCopied')), () => {})}>{t('ui.copy')}</button>
      </div>
    </div>}
    {status?.botUsername === null && <p className="text-sm text-slate-500">{t('ui.telegram.botMissing')}</p>}
    {status?.unavailable ? <ContentStatus error="telegram" text={t('ui.telegram.statusError')} retry={() => { setStatus(null); void refresh() }} className="py-2"/> : <div className="flex flex-wrap gap-2">
      {linked
        ? <button type="button" aria-busy={busy} disabled={busy} onClick={disconnect} className="btn-secondary disabled:opacity-60">{t('ui.telegram.unlink')}</button>
        : <button type="button" aria-busy={busy} disabled={busy || !status || status.botUsername === null} onClick={connect} className="btn-primary disabled:opacity-60"><FiSend/> {t('ui.telegram.link')}</button>}
      {linked && status.botUsername && <a href={`https://t.me/${status.botUsername}`} target="_blank" rel="noreferrer" className="btn-secondary"><FiSend/> {t('ui.telegram.openBot')}</a>}
    </div>}
  </section>
}
