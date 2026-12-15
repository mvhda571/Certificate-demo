import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FiAward, FiCheck, FiClock, FiCopy, FiCreditCard, FiMessageCircle, FiStar, FiUpload, FiX, FiZap } from 'react-icons/fi'
import { useUserStore } from '../store/useUserStore'
import { compressReceipt, isPremiumActive, premiumErrorText } from '../utils/premium'
import { formatLongDate, formatNumber } from '../utils/format'

const somFormatter = { format: formatNumber }

async function fetchPremiumInfo() {
  const response = await fetch('/api/premium', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(premiumErrorText(data.error))
  return data
}

const PRO_PERKS = [
  { icon: FiMessageCircle, title: 'Cheksiz AI Tutor', text: 'Kuniga 10 ta emas — xohlagancha savol, rasm va ovozli savollar.' },
  { icon: FiZap, title: 'Kengaytirilgan mashq', text: 'Zaif mavzular mashqi 12 emas, 24 ta savoldan iborat bo‘ladi.' },
  { icon: FiAward, title: 'PRO belgisi', text: 'Sayt menyusida ismingiz yonida PRO belgisi ko‘rinadi.' },
]


export function ProSubscriptionCard({ profile }) {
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
        // Admin tasdiqlagan bo'lsa, profil holatini ham yangilaymiz (sahifani qayta yuklamasdan PRO ko'rinadi).
        if ((data.premiumUntil || '') !== (useUserStore.getState().profile.premiumUntil || '')) {
          useUserStore.setState((state) => ({ profile: { ...state.profile, premiumUntil: data.premiumUntil || '' } }))
        }
      })
      .catch((error) => { if (!cancelled) setLoadError(error.message) })
    return () => { cancelled = true }
  }, [reloadKey])

  const load = () => setReloadKey((key) => key + 1)

  const active = isPremiumActive(profile.premiumUntil)
  const request = info?.request
  const pending = request?.status === 'pending'
  const rejected = request?.status === 'rejected' && !active

  return <section className="card-panel overflow-hidden p-0">
    <div className="bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-5 dark:from-amber-500/10 dark:via-slate-900 dark:to-emerald-500/10 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><FiStar className="text-amber-500"/><h2 className="font-bold">Certificate PRO</h2>{active && <ProBadge/>}</div>
        {info && <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{somFormatter.format(info.priceSom)} so‘m / {info.days} kun</p>}
      </div>

      {active && <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">PRO faol: {formatLongDate(profile.premiumUntil)} gacha.</p>}
      {!active && pending && <p className="mt-2 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200"><FiClock className="mt-0.5 shrink-0"/>To‘lovingiz tekshirilmoqda. Odatda 24 soat ichida javob beramiz — tasdiqlangach PRO o‘zi yoqiladi.</p>}
      {rejected && <p className="mt-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">Oldingi so‘rov rad etildi{request.adminNote ? `: ${request.adminNote}` : '.'} Qayta yuborishingiz mumkin.</p>}

      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {PRO_PERKS.map(({ icon: Icon, title, text }) => <li key={title} className="flex gap-3 rounded-xl bg-white/80 p-3 dark:bg-slate-900/60">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/15"><Icon className="h-4 w-4"/></span>
          <span><span className="block text-sm font-bold">{title}</span><span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</span></span>
        </li>)}
      </ul>

      {loadError && <p role="alert" className="mt-3 text-sm text-red-600">{loadError}</p>}
      {info && !pending && <div className="mt-4">
        {info.cards.length > 0
          ? <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full sm:w-auto">{active ? 'PRO muddatini uzaytirish' : 'PRO olish'}</button>
          : <p className="text-sm text-slate-500">To‘lov kartasi hali qo‘shilmagan. Tez orada PRO sotuvga chiqadi.</p>}
      </div>}
    </div>
    {open && info && <CheckoutDialog info={info} onClose={() => setOpen(false)} onSubmitted={() => { setOpen(false); load() }}/>}
  </section>
}

export function ProBadge({ className = '' }) {
  return <span className={`inline-flex items-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[10px] font-black tracking-wider text-white shadow-sm ${className}`}>PRO</span>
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

  return <div className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="pro-checkout-title">
    <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-5 text-slate-950 shadow-2xl dark:bg-slate-900 dark:text-white sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><h3 id="pro-checkout-title" className="text-lg font-black">PRO — {info.days} kun</h3><p className="text-2xl font-black text-emerald-600">{somFormatter.format(info.priceSom)} so‘m</p></div>
        <button type="button" onClick={onClose} aria-label="Yopish" className="icon-button"><FiX/></button>
      </div>

      <ol className="mt-4 space-y-4 text-sm">
        <li>
          <p className="font-bold">1. Quyidagi kartaga {somFormatter.format(info.priceSom)} so‘m o‘tkazing</p>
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
        <li className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><FiClock className="mt-0.5 shrink-0"/>Administrator chekni 24 soat ichida tekshiradi. Tasdiqlangach PRO avtomatik yoqiladi.</li>
      </ol>

      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <button disabled={!receipt || !cardId || sending || preparing} className="btn-primary mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">{sending ? 'Yuborilmoqda...' : <><FiCheck/> Chekni yuborish</>}</button>
    </form>
  </div>
}
