import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AnimatePresence, motion } from 'framer-motion'
import { FiCheck, FiCreditCard, FiEdit2, FiImage, FiPlus, FiTrash2, FiX } from 'react-icons/fi'
import { premiumErrorText } from '../utils/premium'
import { overlayMotion, panelMotion } from '../utils/modalMotion'
import { formatDateTime, formatNumber } from '../utils/format'

const formatDate = formatDateTime
const somFormatter = { format: formatNumber }

const PLAN_NAMES = { standard: 'Standart', pro: 'Pro' }
const STATUS = {
  pending: { label: 'Kutilmoqda', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  approved: { label: 'Tasdiqlangan', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
  rejected: { label: 'Rad etilgan', className: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300' },
}

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(premiumErrorText(result.error))
  return result
}

export function PremiumRequestsPanel() {
  const [status, setStatus] = useState('pending')
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [receipt, setReceipt] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    requestJson(`/api/admin/premium/requests?status=${status}`)
      .then(result => { if (!cancelled) setRequests(result.requests || []) })
      .catch(error => { if (!cancelled) toast.error(error.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [status, reloadKey])

  const reload = () => { setLoading(true); setReloadKey(key => key + 1) }
  const changeStatus = (value) => { setLoading(true); setStatus(value) }

  const review = async (item, action) => {
    let note = ''
    if (action === 'reject') {
      note = window.prompt('Rad etish sababini yozing (o‘quvchi uni ko‘radi):', 'Chek topilmadi yoki summa mos emas.') || ''
      if (!note.trim()) return
    } else if (!window.confirm(`${item.user.displayName || item.user.email} uchun 30 kunlik ${PLAN_NAMES[item.plan] || 'Standart'} obunani tasdiqlaysizmi?`)) {
      return
    }
    setBusyId(item.id)
    try {
      await requestJson('/api/admin/premium/requests', { method: 'PATCH', body: JSON.stringify({ id: item.id, action, note }) })
      toast.success(action === 'approve' ? 'Obuna yoqildi.' : 'So‘rov rad etildi.')
      setReceipt(null)
      reload()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusyId('')
    }
  }

  return <section className="card-panel p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">To‘lov cheklari</h2><p className="text-sm text-slate-500">O‘quvchi kartaga to‘lab, chek yuboradi. 24 soat ichida ko‘rib chiqing.</p></div>
      <select value={status} onChange={event => changeStatus(event.target.value)} className="form-input w-auto py-2" aria-label="So‘rov holati">
        <option value="pending">Kutilmoqda</option><option value="approved">Tasdiqlangan</option><option value="rejected">Rad etilgan</option><option value="all">Hammasi</option>
      </select>
    </div>
    <div className="mt-4 space-y-3">
      {requests.map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold">{item.user.displayName || 'Nomsiz'} <span className="font-normal text-slate-500">· {item.user.email}</span></p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300"><b className={item.plan === 'pro' ? 'text-orange-600' : ''}>{PLAN_NAMES[item.plan] || 'Standart'}</b> · {somFormatter.format(item.amountSom)} so‘m · {item.cardSnapshot}</p>
            <p className="mt-1 text-xs text-slate-400">Yuborildi: {formatDate(item.createdAt)}{item.reviewedAt ? ` · Ko‘rildi: ${formatDate(item.reviewedAt)}` : ''}</p>
            {item.adminNote && <p className="mt-1 text-xs text-slate-500">Izoh: {item.adminNote}</p>}
          </div>
          <span className={`pill ${STATUS[item.status]?.className}`}>{STATUS[item.status]?.label || item.status}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setReceipt(item)} className="btn-secondary px-3 py-2 text-sm"><FiImage/> Chekni ko‘rish</button>
          {item.status === 'pending' && <>
            <button type="button" disabled={busyId === item.id} onClick={() => review(item, 'approve')} className="btn-primary px-3 py-2 text-sm disabled:opacity-60"><FiCheck/> Tasdiqlash</button>
            <button type="button" disabled={busyId === item.id} onClick={() => review(item, 'reject')} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-500/30 dark:hover:bg-red-500/10"><FiX/> Rad etish</button>
          </>}
        </div>
      </article>)}
      {loading && <p role="status" className="py-4 text-center text-sm text-slate-500">Yuklanmoqda...</p>}
      {!loading && requests.length === 0 && <p className="py-5 text-center text-sm text-slate-500">Bu holatda so‘rov yo‘q.</p>}
    </div>
    <AnimatePresence>{receipt && <motion.div {...overlayMotion} className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-label="To‘lov cheki" onClick={() => setReceipt(null)}>
      <motion.div {...panelMotion} className="max-h-full w-full max-w-lg overflow-auto rounded-3xl bg-white p-4 dark:bg-slate-900" onClick={event => event.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm font-bold">{receipt.user.email} · {PLAN_NAMES[receipt.plan] || 'Standart'} · {somFormatter.format(receipt.amountSom)} so‘m</p><button type="button" onClick={() => setReceipt(null)} aria-label="Yopish" className="icon-button"><FiX/></button></div>
        <img loading="lazy" src={`/api/admin/premium/receipt?id=${receipt.id}`} alt="O‘quvchi yuborgan to‘lov cheki" className="w-full rounded-xl border border-slate-200 dark:border-slate-700"/>
        {receipt.status === 'pending' && <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" disabled={busyId === receipt.id} onClick={() => review(receipt, 'approve')} className="btn-primary justify-center disabled:opacity-60"><FiCheck/> Tasdiqlash</button>
          <button type="button" disabled={busyId === receipt.id} onClick={() => review(receipt, 'reject')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-500/30"><FiX/> Rad etish</button>
        </div>}
      </motion.div>
    </motion.div>}</AnimatePresence>
  </section>
}

const emptyCard = { id: '', cardNumber: '', holderName: '', bank: '', isActive: true }

export function PaymentCardsPanel() {
  const [cards, setCards] = useState([])
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    requestJson('/api/admin/premium/cards')
      .then(result => { if (!cancelled) setCards(result.cards || []) })
      .catch(error => { if (!cancelled) toast.error(error.message) })
    return () => { cancelled = true }
  }, [reloadKey])

  const load = () => setReloadKey(key => key + 1)

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      await requestJson('/api/admin/premium/cards', { method: form.id ? 'PATCH' : 'POST', body: JSON.stringify(form) })
      toast.success(form.id ? 'Karta yangilandi.' : 'Karta qo‘shildi.')
      setForm(null)
      load()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async (card) => {
    if (!window.confirm(`${card.cardNumber} kartasini o‘chirasizmi?`)) return
    try {
      await requestJson(`/api/admin/premium/cards?id=${card.id}`, { method: 'DELETE' })
      toast.success('Karta o‘chirildi.')
      load()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const update = (key) => (event) => setForm(current => ({ ...current, [key]: key === 'isActive' ? event.target.checked : event.target.value }))

  return <section className="card-panel p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">To‘lov kartalari</h2><p className="text-sm text-slate-500">O‘quvchilar obuna uchun shu kartalarga pul o‘tkazadi. Faqat faol kartalar ko‘rsatiladi.</p></div>
      <button type="button" onClick={() => setForm({ ...emptyCard })} className="btn-primary px-3 py-2 text-sm"><FiPlus/> Karta qo‘shish</button>
    </div>
    <div className="mt-4 space-y-2">
      {cards.map(card => <div key={card.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <div className="flex min-w-0 items-center gap-3">
          <span className="icon-box bg-blue-50 text-blue-600 dark:bg-blue-500/10"><FiCreditCard/></span>
          <div className="min-w-0"><p className="font-mono font-bold">{card.cardNumber}</p><p className="text-sm text-slate-500">{card.holderName}{card.bank ? ` · ${card.bank}` : ''}</p></div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`pill ${card.isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{card.isActive ? 'Faol' : 'O‘chiq'}</span>
          <button type="button" onClick={() => setForm({ ...card })} aria-label="Tahrirlash" title="Tahrirlash" className="icon-button"><FiEdit2/></button>
          <button type="button" onClick={() => remove(card)} aria-label="O‘chirish" title="O‘chirish" className="icon-button text-red-500"><FiTrash2/></button>
        </div>
      </div>)}
      {cards.length === 0 && <p className="py-5 text-center text-sm text-slate-500">Hali karta qo‘shilmagan — o‘quvchilar obunani to‘lay olmaydi. “Karta qo‘shish”ni bosing.</p>}
    </div>
    {form && <form onSubmit={save} className="mt-4 grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/5 sm:grid-cols-2">
      <label className="block text-sm font-semibold">Karta raqami<input required autoFocus inputMode="numeric" value={form.cardNumber} onChange={update('cardNumber')} className="form-input mt-1.5 font-mono" placeholder="8600 1234 5678 9012"/></label>
      <label className="block text-sm font-semibold">Karta egasi<input required value={form.holderName} onChange={update('holderName')} className="form-input mt-1.5" placeholder="Ism Familiya"/></label>
      <label className="block text-sm font-semibold">Bank (ixtiyoriy)<input value={form.bank} onChange={update('bank')} className="form-input mt-1.5" placeholder="Uzcard / Humo / Kapitalbank"/></label>
      <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold"><input type="checkbox" checked={form.isActive} onChange={update('isActive')} className="h-4 w-4 accent-emerald-500"/> O‘quvchilarga ko‘rsatilsin</label>
      <div className="flex gap-2 sm:col-span-2">
        <button aria-busy={saving} disabled={saving} className="btn-primary disabled:opacity-60">{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
        <button type="button" onClick={() => setForm(null)} className="btn-secondary">Bekor qilish</button>
      </div>
    </form>}
  </section>
}
