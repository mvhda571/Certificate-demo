import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { FiAlertTriangle, FiAward, FiCheck, FiClock, FiCopy, FiCreditCard, FiGift, FiMessageSquare, FiSend, FiStar, FiUpload, FiX } from 'react-icons/fi'
import { SOCIAL_LINKS } from '../config/social'
import { useUserStore } from '../store/useUserStore'
import { overlayMotion, panelMotion } from '../utils/modalMotion'
import { compressReceipt, getAccess, premiumErrorText } from '../utils/premium'
import { formatLocalizedDate, formatNumber } from '../utils/format'

// Server javobi kelguncha ko'rsatiladigan narxlar (server: payments.mjs planOffers).
const ADMIN = SOCIAL_LINKS.find(link => link.id === 'admin')
const FALLBACK = { standard: { id: 'standard', priceSom: 39000, oldPriceSom: null }, pro: { id: 'pro', priceSom: 99000, oldPriceSom: 120000 } }

async function fetchPremiumInfo() {
  const response = await fetch('/api/premium', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(premiumErrorText(data.error))
  return data
}

// Holat qatori: sinov (qolgan kunlar), faol obuna yoki tugagan.
export function AccessStatus({ access, compact = false }) {
  const { t, i18n } = useTranslation()
  if (access.status === 'trial') {
    const total = access.trialDays || 10
    const percent = Math.max(4, Math.min(100, (access.daysLeft / total) * 100))
    return <div className={`rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10 ${compact ? '' : 'sm:p-5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200"><FiGift/> {t('sub.trialLeft', { count: access.daysLeft })}</p>
        <p className="text-xs text-emerald-700 dark:text-emerald-300">{t('sub.until', { date: formatLocalizedDate(access.endsAt, i18n.language) })}</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white dark:bg-slate-800"><span className="block h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }}/></div>
    </div>
  }
  if (access.status === 'paid') {
    return <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/30 dark:bg-blue-500/10">
      <p className="flex items-center gap-2 font-bold text-blue-800 dark:text-blue-200"><FiCheck/> {t('sub.active', { plan: access.pro ? t('sub.pro') : t('sub.standard'), date: formatLocalizedDate(access.endsAt, i18n.language) })}</p>
      <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">{t('sub.activeText', { count: access.daysLeft })}{access.pro && access.proUntil !== access.endsAt && ` ${t('sub.proUntil', { date: formatLocalizedDate(access.proUntil, i18n.language) })}`}</p>
    </div>
  }
  if (access.status === 'expired') {
    return <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
      <p className="flex items-center gap-2 font-bold text-red-700 dark:text-red-300"><FiAlertTriangle/> {t('sub.ended')}</p>
      <p className="mt-1 text-sm text-red-700/90 dark:text-red-200/90">{t('sub.endedText')}</p>
    </div>
  }
  return null
}

// Header'dagi kichik belgi: sinovda qolgan kunlar yoki tugaganini ko'rsatadi.
export function AccessChip() {
  const { t } = useTranslation()
  const profile = useUserStore(state => state.profile)
  const access = getAccess(profile)
  if (access.status === 'trial') return <Link to="/subscription" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 sm:inline-flex"><FiGift/> {t('sub.trialChip', { count: access.daysLeft })}</Link>
  if (access.status === 'expired') return <Link to="/subscription" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300"><FiAlertTriangle/><span className="sr-only sm:not-sr-only">{t('sub.needed')}</span></Link>
  return null
}

export function SubscriptionPanel() {
  const { t } = useTranslation()
  const profile = useUserStore(state => state.profile)
  const refreshUser = useUserStore(state => state.refreshUser)
  const [info, setInfo] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [openPlan, setOpenPlan] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchPremiumInfo()
      .then((data) => {
        if (cancelled) return
        setInfo(data)
        setLoadError('')
        // Admin tasdiqlagan bo'lsa, profil holati ham yangilanadi (sahifani qayta yuklamasdan).
        const current = useUserStore.getState().profile
        if ((data.premiumUntil || '') !== (current.premiumUntil || '') || (data.proUntil || '') !== (current.access?.proUntil || '')) refreshUser()
      })
      .catch((error) => { if (!cancelled) setLoadError(error.message) })
    return () => { cancelled = true }
  }, [reloadKey, refreshUser])

  const access = getAccess(profile)
  const request = info?.request
  const pending = request?.status === 'pending'
  const rejected = request?.status === 'rejected' && access.status !== 'paid'
  const offer = (id) => info?.plans?.find(plan => plan.id === id) || FALLBACK[id]
  const standard = offer('standard')
  const pro = offer('pro')
  const discount = pro.oldPriceSom ? Math.floor((1 - pro.priceSom / pro.oldPriceSom) * 100) : 0
  const days = info?.days ?? 30

  const footer = (plan, active) => {
    if (pending) return <p className="text-center text-xs font-semibold text-amber-700 dark:text-amber-300">{t('sub.checking')}</p>
    if (!info) return null
    if (!info.cards.length) return <p className="text-center text-xs text-slate-500">{t('sub.noCard')}</p>
    return <button type="button" onClick={() => setOpenPlan(plan)} className={`btn-primary w-full justify-center ${plan === 'pro' ? 'bg-orange-700 hover:bg-orange-800' : ''}`}>{active ? t('sub.extend') : t(plan === 'pro' ? 'sub.buyPro' : 'sub.buy')}</button>
  }

  return <section className="space-y-4">
    <AccessStatus access={access}/>
    {pending && <p className="flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200"><FiClock className="mt-0.5 shrink-0"/>{t('sub.pending')}</p>}
    {rejected && <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{t('sub.rejected', { note: request.adminNote ? `: ${request.adminNote}` : '', interpolation: { escapeValue: false } })}</p>}
    {loadError && <p role="alert" className="text-sm text-red-600">{loadError}</p>}

    <div className="grid gap-4 lg:grid-cols-3">
      <PlanCard
        icon={FiGift} tone="emerald" title={t('sub.trialName')} price={t('sub.som', { price: 0 })} period={t('sub.daysCount', { count: access.trialDays || 10 })}
        badge={access.status === 'trial' ? t('sub.current') : ''}
        features={t('sub.trialFeatures', { returnObjects: true })}
        footer={<p className="text-center text-xs text-slate-500">{t('sub.trialFoot')}</p>}
      />
      <PlanCard
        icon={FiStar} tone="blue" title={t('sub.standard')} price={t('sub.som', { price: formatNumber(standard.priceSom) })} period={t('sub.daysCount', { count: days })}
        badge={access.status === 'paid' && !access.pro ? t('sub.activeBadge') : access.pro ? '' : t('sub.recommended')} highlighted
        features={t('sub.standardFeatures', { returnObjects: true })}
        footer={footer('standard', access.status === 'paid' && !access.pro)}
      />
      <PlanCard
        icon={FiAward} tone="orange" title={t('sub.pro')} price={t('sub.som', { price: formatNumber(pro.priceSom) })} period={t('sub.daysCount', { count: days })}
        oldPrice={pro.oldPriceSom ? t('sub.som', { price: formatNumber(pro.oldPriceSom) }) : ''}
        badge={access.pro && access.status === 'paid' ? t('sub.activeBadge') : discount > 0 ? t('sub.discount', { percent: discount }) : ''}
        features={t('sub.proFeatures', { returnObjects: true })}
        footer={footer('pro', access.pro)}
      />
    </div>

    <div className="card-panel p-5">
      <h3 className="font-bold">{t('sub.how')}</h3>
      <ol className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        {t('sub.steps', { returnObjects: true }).map((text, index) => <li key={text} className="flex gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500 text-xs font-black text-white">{index + 1}</span><span className="text-slate-600 dark:text-slate-300">{text}</span></li>)}
      </ol>
    </div>
    <PaymentHelp className="card-panel p-5"/>
    <AnimatePresence>{openPlan && info && <CheckoutDialog info={info} plan={offer(openPlan)} onClose={() => setOpenPlan('')} onSubmitted={() => { setOpenPlan(''); setReloadKey(key => key + 1) }}/>}</AnimatePresence>
  </section>
}

// To'lov muammosi yoki pulni qaytarish: admin Telegram'i va saytdagi murojaat sahifasi.
function PaymentHelp({ className }) {
  const { t } = useTranslation()
  return <div className={className}>
    <h3 className="font-bold">{t('sub.help.title')}</h3>
    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('sub.help.text')}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <a href={ADMIN.url} target="_blank" rel="noreferrer" className="btn-primary"><FiSend/> {t('sub.help.telegram')} · {ADMIN.handle}</a>
      <Link to="/feedback?category=payment" className="btn-secondary"><FiMessageSquare/> {t('ui.writeAdmin')}</Link>
    </div>
  </div>
}

const TONES = {
  orange: 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300',
  emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
}

function PlanCard({ icon: Icon, tone, title, price, oldPrice = '', period, badge, features, footer, highlighted = false, muted = false }) {
  const { t } = useTranslation()
  return <article className={`relative flex flex-col rounded-3xl border-2 bg-white p-5 dark:bg-slate-900 ${highlighted ? 'border-blue-500 shadow-lg shadow-blue-500/10' : tone === 'orange' ? 'border-orange-400 dark:border-orange-500/60' : 'border-slate-200 dark:border-slate-700'} ${muted ? 'opacity-80' : ''}`}>
    {badge && <span className={`absolute right-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-black ${highlighted ? 'bg-blue-600 text-white' : tone === 'orange' ? 'bg-orange-500 text-white' : muted ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'}`}>{badge}</span>}
    <span className={`grid h-11 w-11 place-items-center rounded-xl ${TONES[tone]}`}><Icon className="h-5 w-5"/></span>
    <h3 className="mt-4 text-lg font-black">{title}</h3>
    {oldPrice && <p className="mt-1 text-sm text-slate-500"><span className="sr-only">{t('sub.oldPrice')} </span><s>{oldPrice}</s></p>}
    <p className="mt-1"><span className="text-2xl font-black">{price}</span>{period && <span className="text-sm text-slate-500"> / {period}</span>}</p>
    <ul className="mt-4 flex-1 space-y-2 text-sm">
      {features.map(feature => <li key={feature} className="flex items-start gap-2"><FiCheck className="mt-0.5 shrink-0 text-emerald-500"/><span>{feature}</span></li>)}
    </ul>
    <div className="mt-5">{footer}</div>
  </article>
}

function CheckoutDialog({ info, plan, onClose, onSubmitted }) {
  const { t } = useTranslation()
  const [cardId, setCardId] = useState(info.cards[0]?.id || '')
  const [receipt, setReceipt] = useState('')
  const [preparing, setPreparing] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value.replace(/\s/g, ''))
      toast.success(t('ui.checkout.copied'))
    } catch {
      toast.error(t('ui.checkout.copyFailed'))
    }
  }

  const pickFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPreparing(true)
    setError('')
    try {
      setReceipt(await compressReceipt(file))
    } catch (err) {
      setError(premiumErrorText(err.message))
    } finally {
      setPreparing(false)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!receipt || !cardId) return
    setSending(true)
    setError('')
    try {
      const response = await fetch('/api/premium/request', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ cardId, receipt, plan: plan.id }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(premiumErrorText(data.error))
      toast.success(t('ui.checkout.sent'))
      onSubmitted()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return <motion.div {...overlayMotion} className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
    <motion.form {...panelMotion} onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-5 text-slate-950 shadow-2xl dark:bg-slate-900 dark:text-white sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><h3 id="checkout-title" className="text-lg font-black">{t('ui.checkout.title', { count: info.days, plan: t(`sub.${plan.id}`) })}</h3><p className="text-2xl font-black text-emerald-600">{t('sub.som', { price: formatNumber(plan.priceSom) })}</p></div>
        <button type="button" onClick={onClose} aria-label={t('ui.close')} className="icon-button"><FiX/></button>
      </div>

      <ol className="mt-4 space-y-4 text-sm">
        <li>
          <p className="font-bold">{t('ui.checkout.step1', { price: formatNumber(plan.priceSom) })}</p>
          <div role="radiogroup" aria-label={t('ui.checkout.cards')} className="mt-2 space-y-2">
            {info.cards.map(card => <label key={card.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition ${cardId === card.id ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700'}`}>
              <input type="radio" name="card" value={card.id} checked={cardId === card.id} onChange={() => setCardId(card.id)} className="sr-only"/>
              <FiCreditCard className="h-5 w-5 shrink-0 text-blue-600"/>
              <span className="min-w-0 flex-1"><span className="block font-mono text-base font-bold">{card.cardNumber}</span><span className="block text-xs text-slate-500">{card.holderName}{card.bank ? ` · ${card.bank}` : ''}</span></span>
              <button type="button" onClick={(event) => { event.preventDefault(); copy(card.cardNumber) }} aria-label={t('ui.checkout.copyCard')} title={t('ui.copy')} className="icon-button"><FiCopy/></button>
            </label>)}
          </div>
        </li>
        <li>
          <p className="font-bold">{t('ui.checkout.step2')}</p>
          <label className={`mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center transition ${receipt ? 'border-emerald-400' : 'border-slate-300 hover:border-emerald-400 dark:border-slate-600'}`}>
            <input type="file" accept="image/*" onChange={pickFile} className="sr-only"/>
            {receipt
              ? <><img loading="lazy" src={receipt} alt={t('ui.checkout.chosen')} className="max-h-48 rounded-lg"/><span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{t('ui.checkout.other')}</span></>
              : <><FiUpload className="h-6 w-6 text-slate-400"/><span className="font-semibold">{preparing ? t('ui.checkout.preparing') : t('ui.checkout.choose')}</span><span className="text-xs text-slate-500">{t('ui.checkout.formats')}</span></>}
          </label>
        </li>
        <li className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><FiClock className="mt-0.5 shrink-0"/>{t('ui.checkout.note')}</li>
      </ol>
      <p className="mt-3 text-xs text-slate-500">{t('sub.help.title')} <a href={ADMIN.url} target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline dark:text-emerald-300">{ADMIN.handle}</a></p>

      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <button disabled={!receipt || !cardId || sending || preparing} className="btn-primary mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">{sending ? t('ui.sending') : <><FiCheck/> {t('ui.checkout.submit')}</>}</button>
    </motion.form>
  </motion.div>
}
