import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { FiAlertTriangle, FiCheck, FiClock, FiCopy, FiCreditCard, FiGift, FiStar, FiUpload, FiX, FiZap } from 'react-icons/fi'
import { useUserStore } from '../store/useUserStore'
import { compressReceipt, getAccess, premiumErrorText } from '../utils/premium'
import { formatLongDate, formatNumber } from '../utils/format'

async function fetchPremiumInfo() {
  const response = await fetch('/api/premium', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(premiumErrorText(data.error))
  return data
}

const BASE_FEATURES = ['Barcha fanlar konspekti', 'Mavzu testlari, oraliq va yakuniy test', 'Flashcardlar va xatolar daftari', 'AI Tutor — kuniga 10 ta savol']
const PRO_FEATURES = ['Cheksiz AI Tutor (rasm va ovozli savol)', 'Zaif mavzular mashqi — 24 savol', 'Shaxsiy o‘quv reja', 'PRO belgisi']

// Holat qatori: sinov (qolgan kunlar), faol obuna yoki tugagan.
export function AccessStatus({ access, compact = false }) {
  if (access.status === 'trial') {
    const total = access.trialDays || 10
    const percent = Math.max(4, Math.min(100, (access.daysLeft / total) * 100))
    return <div className={`rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10 ${compact ? '' : 'sm:p-5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200"><FiGift/> Bepul sinov: {access.daysLeft} kun qoldi</p>
        <p className="text-xs text-emerald-700 dark:text-emerald-300">{formatLongDate(access.endsAt)} gacha</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white dark:bg-slate-800"><span className="block h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }}/></div>
    </div>
  }
  if (access.status === 'paid') {
    return <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/30 dark:bg-blue-500/10">
      <p className="flex items-center gap-2 font-bold text-blue-800 dark:text-blue-200"><FiCheck/> Obuna faol — {formatLongDate(access.endsAt)} gacha</p>
      <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">Yana {access.daysLeft} kun. Muddat tugashidan oldin uzaytirsangiz, kunlar qo‘shilib ketadi.</p>
    </div>
  }
  if (access.status === 'expired') {
    return <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
      <p className="flex items-center gap-2 font-bold text-red-700 dark:text-red-300"><FiAlertTriangle/> Bepul sinov muddati tugadi</p>
      <p className="mt-1 text-sm text-red-700/90 dark:text-red-200/90">Darslar, testlar va AI Tutor’dan foydalanishni davom ettirish uchun oylik obunani faollashtiring. Natijalaringiz va XP saqlanib qoladi.</p>
    </div>
  }
  return null
}

// Header'dagi kichik belgi: sinovda qolgan kunlar yoki tugaganini ko'rsatadi.
export function AccessChip() {
  const profile = useUserStore(state => state.profile)
  const access = getAccess(profile)
  if (access.status === 'trial') return <Link to="/subscription" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 sm:inline-flex"><FiGift/> Sinov: {access.daysLeft} kun</Link>
  if (access.status === 'expired') return <Link to="/subscription" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300"><FiAlertTriangle/> Obuna kerak</Link>
  return null
}

export function SubscriptionPanel() {
  const profile = useUserStore(state => state.profile)
  const refreshUser = useUserStore(state => state.refreshUser)
  const [info, setInfo] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [open, setOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchPremiumInfo()
      .then((data) => {
        if (cancelled) return
        setInfo(data)
        setLoadError('')
        // Admin tasdiqlagan bo'lsa, profil holati ham yangilanadi (sahifani qayta yuklamasdan).
        if ((data.premiumUntil || '') !== (useUserStore.getState().profile.premiumUntil || '')) refreshUser()
      })
      .catch((error) => { if (!cancelled) setLoadError(error.message) })
    return () => { cancelled = true }
  }, [reloadKey, refreshUser])

  const access = getAccess(profile)
  const request = info?.request
  const pending = request?.status === 'pending'
  const rejected = request?.status === 'rejected' && access.status !== 'paid'
  const price = info?.priceSom ?? 30000
  const days = info?.days ?? 30

  return <section className="space-y-4">
    <AccessStatus access={access}/>
    {pending && <p className="flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200"><FiClock className="mt-0.5 shrink-0"/>To‘lovingiz tekshirilmoqda. Odatda 24 soat ichida javob beramiz — tasdiqlangach obuna o‘zi yoqiladi.</p>}
    {rejected && <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">Oldingi so‘rov rad etildi{request.adminNote ? `: ${request.adminNote}` : '.'} Qayta yuborishingiz mumkin.</p>}
    {loadError && <p role="alert" className="text-sm text-red-600">{loadError}</p>}

    <div className="grid gap-4 lg:grid-cols-3">
      <PlanCard
        icon={FiGift} tone="emerald" title="Bepul sinov" price="0 so‘m" period={`${access.trialDays || 10} kun`}
        badge={access.status === 'trial' ? 'Hozirgi' : ''}
        features={BASE_FEATURES}
        footer={<p className="text-center text-xs text-slate-500">Ro‘yxatdan o‘tganda avtomatik boshlanadi. Karta kerak emas.</p>}
      />
      <PlanCard
        icon={FiStar} tone="blue" title="Standart" price={`${formatNumber(price)} so‘m`} period={`${days} kun`}
        badge={access.status === 'paid' ? 'Faol' : 'Tavsiya'} highlighted
        features={['Sinovdagi hamma narsa', ...BASE_FEATURES.slice(1, 3), 'Har kuni cheklovsiz o‘qish']}
        footer={info && !pending
          ? info.cards.length > 0
            ? <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full justify-center">{access.status === 'paid' ? 'Muddatni uzaytirish' : 'Obuna bo‘lish'}</button>
            : <p className="text-center text-xs text-slate-500">To‘lov kartasi hali qo‘shilmagan. Administrator tez orada qo‘shadi.</p>
          : pending ? <p className="text-center text-xs font-semibold text-amber-700 dark:text-amber-300">Chek tekshirilmoqda…</p> : null}
      />
      <PlanCard
        icon={FiZap} tone="amber" title="PRO" price="Tez orada" period=""
        badge="Tez orada" muted
        features={PRO_FEATURES}
        footer={<button type="button" disabled className="w-full cursor-not-allowed rounded-xl bg-slate-100 px-4 py-3 text-sm font-bold text-slate-400 dark:bg-slate-800">Yaqinda qo‘shiladi</button>}
      />
    </div>

    <div className="card-panel p-5">
      <h3 className="font-bold">To‘lov qanday ishlaydi?</h3>
      <ol className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        {['“Obuna bo‘lish” tugmasini bosing va ko‘rsatilgan kartaga pul o‘tkazing.', 'To‘lov chekining skrinshotini yuklang.', 'Administrator 24 soat ichida tekshiradi — tasdiqlangach obuna o‘zi yoqiladi.'].map((text, index) => <li key={text} className="flex gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500 text-xs font-black text-white">{index + 1}</span><span className="text-slate-600 dark:text-slate-300">{text}</span></li>)}
      </ol>
    </div>
    {open && info && <CheckoutDialog info={info} onClose={() => setOpen(false)} onSubmitted={() => { setOpen(false); setReloadKey(key => key + 1) }}/>}
  </section>
}

const TONES = {
  emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
}

function PlanCard({ icon: Icon, tone, title, price, period, badge, features, footer, highlighted = false, muted = false }) {
  return <article className={`relative flex flex-col rounded-3xl border-2 bg-white p-5 dark:bg-slate-900 ${highlighted ? 'border-blue-500 shadow-lg shadow-blue-500/10' : 'border-slate-200 dark:border-slate-700'} ${muted ? 'opacity-80' : ''}`}>
    {badge && <span className={`absolute right-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-black ${highlighted ? 'bg-blue-600 text-white' : muted ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'}`}>{badge}</span>}
    <span className={`grid h-11 w-11 place-items-center rounded-xl ${TONES[tone]}`}><Icon className="h-5 w-5"/></span>
    <h3 className="mt-4 text-lg font-black">{title}</h3>
    <p className="mt-1"><span className="text-2xl font-black">{price}</span>{period && <span className="text-sm text-slate-500"> / {period}</span>}</p>
    <ul className="mt-4 flex-1 space-y-2 text-sm">
      {features.map(feature => <li key={feature} className="flex items-start gap-2"><FiCheck className="mt-0.5 shrink-0 text-emerald-500"/><span>{feature}</span></li>)}
    </ul>
    <div className="mt-5">{footer}</div>
  </article>
}

function CheckoutDialog({ info, onClose, onSubmitted }) {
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
      toast.success('Karta raqami nusxalandi.')
    } catch {
      toast.error('Nusxalab bo‘lmadi — raqamni qo‘lda yozing.')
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
        body: JSON.stringify({ cardId, receipt }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(premiumErrorText(data.error))
      toast.success('Chek yuborildi! 24 soat ichida tekshiramiz.')
      onSubmitted()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return <div className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
    <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-5 text-slate-950 shadow-2xl dark:bg-slate-900 dark:text-white sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><h3 id="checkout-title" className="text-lg font-black">Standart obuna — {info.days} kun</h3><p className="text-2xl font-black text-emerald-600">{formatNumber(info.priceSom)} so‘m</p></div>
        <button type="button" onClick={onClose} aria-label="Yopish" className="icon-button"><FiX/></button>
      </div>

      <ol className="mt-4 space-y-4 text-sm">
        <li>
          <p className="font-bold">1. Quyidagi kartaga {formatNumber(info.priceSom)} so‘m o‘tkazing</p>
          <div role="radiogroup" aria-label="To‘lov kartasi" className="mt-2 space-y-2">
            {info.cards.map(card => <label key={card.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition ${cardId === card.id ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700'}`}>
              <input type="radio" name="card" value={card.id} checked={cardId === card.id} onChange={() => setCardId(card.id)} className="sr-only"/>
              <FiCreditCard className="h-5 w-5 shrink-0 text-blue-600"/>
              <span className="min-w-0 flex-1"><span className="block font-mono text-base font-bold">{card.cardNumber}</span><span className="block text-xs text-slate-500">{card.holderName}{card.bank ? ` · ${card.bank}` : ''}</span></span>
              <button type="button" onClick={(event) => { event.preventDefault(); copy(card.cardNumber) }} aria-label="Karta raqamini nusxalash" title="Nusxalash" className="icon-button"><FiCopy/></button>
            </label>)}
          </div>
        </li>
        <li>
          <p className="font-bold">2. To‘lov chekining skrinshotini yuklang</p>
          <label className={`mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center transition ${receipt ? 'border-emerald-400' : 'border-slate-300 hover:border-emerald-400 dark:border-slate-600'}`}>
            <input type="file" accept="image/*" onChange={pickFile} className="sr-only"/>
            {receipt
              ? <><img src={receipt} alt="Tanlangan chek" className="max-h-48 rounded-lg"/><span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Boshqa rasm tanlash</span></>
              : <><FiUpload className="h-6 w-6 text-slate-400"/><span className="font-semibold">{preparing ? 'Tayyorlanmoqda...' : 'Rasmni tanlang'}</span><span className="text-xs text-slate-500">JPG yoki PNG, telefon skrinshoti</span></>}
          </label>
        </li>
        <li className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><FiClock className="mt-0.5 shrink-0"/>Administrator chekni 24 soat ichida tekshiradi. Tasdiqlangach obuna avtomatik yoqiladi.</li>
      </ol>

      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <button disabled={!receipt || !cardId || sending || preparing} className="btn-primary mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">{sending ? 'Yuborilmoqda...' : <><FiCheck/> Chekni yuborish</>}</button>
    </form>
  </div>
}
