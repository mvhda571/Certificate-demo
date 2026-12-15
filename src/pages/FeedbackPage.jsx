import { useEffect, useState } from 'react'
import { FiAlertCircle, FiBookOpen, FiCheckCircle, FiClock, FiCornerDownRight, FiHelpCircle, FiSend, FiZap } from 'react-icons/fi'
import { formatDateTime } from '../utils/format'

const categories = [
  { id: 'suggestion', label: 'Taklif / g‘oya', hint: 'Saytni qanday yaxshilasak bo‘ladi?', icon: FiZap },
  { id: 'technical', label: 'Texnik muammo', hint: 'Nimadir ishlamayapti yoki xato chiqyapti', icon: FiAlertCircle },
  { id: 'content', label: 'Dars mazmuni', hint: 'Konspekt yoki testda xato topdingiz', icon: FiBookOpen },
  { id: 'other', label: 'Boshqa savol', hint: 'To‘lov, obuna yoki boshqa masala', icon: FiHelpCircle },
]
const categoryLabel = Object.fromEntries(categories.map(item => [item.id, item.label]))

const STATUS = {
  new: { label: 'Yuborildi', icon: FiClock, className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  in_progress: { label: 'Ko‘rib chiqilmoqda', icon: FiClock, className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  resolved: { label: 'Javob berildi', icon: FiCheckCircle, className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
}

async function loadMessages() {
  const response = await fetch('/api/feedback', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error('load_failed')
  return result.feedback || []
}

export function FeedbackPage() {
  const [category, setCategory] = useState('suggestion')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState({ type: 'idle', text: '' })
  const [sending, setSending] = useState(false)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    loadMessages()
      .then(items => { if (!cancelled) setMessages(items) })
      .catch(() => { if (!cancelled) setMessages([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [reloadKey])

  const submit = async (event) => {
    event.preventDefault()
    setSending(true)
    setStatus({ type: 'idle', text: '' })
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ category, message }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        const errors = {
          feedback_rate_limited: 'Juda ko‘p xabar yuborildi. 15 daqiqadan keyin urinib ko‘ring.',
          unauthenticated: 'Sessiya tugagan. Sahifani yangilab, qayta kiring.',
          invalid_feedback: 'Xabar kamida 5 ta belgidan iborat bo‘lsin.',
        }
        throw new Error(errors[result.error] || 'Xabar yuborilmadi. Keyinroq urinib ko‘ring.')
      }
      setMessage('')
      setStatus({ type: 'success', text: 'Xabaringiz adminga yuborildi. Javob shu sahifada paydo bo‘ladi. Rahmat!' })
      setReloadKey(key => key + 1)
    } catch (error) {
      setStatus({ type: 'error', text: error.message })
    } finally {
      setSending(false)
    }
  }

  return <section className="mx-auto max-w-3xl space-y-5">
    <div className="hero-panel"><p className="eyebrow">Aloqa</p><h1 className="page-title">Adminga yozish</h1><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Taklif, g‘oya yoki muammoni yozing — saytni siz bilan birga yaxshilaymiz. Administrator javobi shu sahifada ko‘rinadi.</p></div>
    <form onSubmit={submit} className="card-panel space-y-4 p-5 sm:p-6">
      <div>
        <p className="mb-2 text-sm font-semibold">Nima haqida?</p>
        <div role="radiogroup" aria-label="Xabar turi" className="grid gap-2 sm:grid-cols-2">
          {categories.map(({ id, label, hint, icon: Icon }) => {
            const selected = category === id
            return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => setCategory(id)} className={`flex items-start gap-3 rounded-2xl border-2 p-3 text-left transition ${selected ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-slate-200 hover:border-emerald-300 dark:border-slate-700'}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}><Icon/></span>
              <span><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-slate-500">{hint}</span></span>
            </button>
          })}
        </div>
      </div>
      <label className="block"><span className="mb-2 block text-sm font-semibold">Xabaringiz</span><textarea value={message} onChange={event => setMessage(event.target.value)} required minLength={5} maxLength={2000} rows={6} className="form-input resize-y" placeholder="Masalan: “Matematikadan ham konspekt qo‘shilsa yaxshi bo‘lardi” yoki “Test natijasi saqlanmadi”..."/><span className="mt-1 block text-right text-xs text-slate-400">{message.length}/2000</span></label>
      {status.text && <p role="status" className={`text-sm ${status.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{status.text}</p>}
      <button disabled={sending || message.trim().length < 5} className="btn-primary w-full justify-center disabled:opacity-60"><FiSend/> {sending ? 'Yuborilmoqda...' : 'Adminga yuborish'}</button>
    </form>

    <div className="card-panel p-5 sm:p-6">
      <h2 className="font-bold">Mening xabarlarim</h2>
      <div className="mt-4 space-y-3">
        {messages.map(item => {
          const state = STATUS[item.admin_reply ? 'resolved' : item.status] || STATUS.new
          const StateIcon = state.icon
          return <article key={item.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">{categoryLabel[item.category] || item.category} · {formatDateTime(item.created_at)}</p>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${state.className}`}><StateIcon/> {state.label}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{item.message}</p>
            {item.admin_reply && <div className="mt-3 flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm dark:bg-emerald-500/10">
              <FiCornerDownRight className="mt-0.5 shrink-0 text-emerald-600"/>
              <div><p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Administrator javobi · {formatDateTime(item.replied_at)}</p><p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-200">{item.admin_reply}</p></div>
            </div>}
          </article>
        })}
        {loading && <p role="status" className="py-4 text-center text-sm text-slate-500">Yuklanmoqda...</p>}
        {!loading && messages.length === 0 && <p className="py-4 text-center text-sm text-slate-500">Hali xabar yubormagansiz.</p>}
      </div>
    </div>
  </section>
}
