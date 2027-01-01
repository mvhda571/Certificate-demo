import { useEffect, useState } from 'react'
import { SkeletonLines } from '../components/Skeleton'
import { useTranslation } from 'react-i18next'
import { FiAlertCircle, FiBookOpen, FiCheckCircle, FiClock, FiCornerDownRight, FiHelpCircle, FiSend, FiZap } from 'react-icons/fi'
import { formatDateTime } from '../utils/format'

const categories = [
  { id: 'suggestion', icon: FiZap },
  { id: 'technical', icon: FiAlertCircle },
  { id: 'content', icon: FiBookOpen },
  { id: 'other', icon: FiHelpCircle },
]

const STATUS = {
  new: { icon: FiClock, className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  in_progress: { icon: FiClock, className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  resolved: { icon: FiCheckCircle, className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
}

async function loadMessages() {
  const response = await fetch('/api/feedback', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error('load_failed')
  return result.feedback || []
}

export function FeedbackPage() {
  const { t } = useTranslation()
  const [category, setCategory] = useState(() => new URLSearchParams(window.location.search).get('category') === 'payment' ? 'other' : 'suggestion')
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
        throw new Error(t(`ui.feedback.errors.${result.error}`, { defaultValue: t('ui.feedback.errors.default') }))
      }
      setMessage('')
      setStatus({ type: 'success', text: t('ui.feedback.success') })
      setReloadKey(key => key + 1)
    } catch (error) {
      setStatus({ type: 'error', text: error.message })
    } finally {
      setSending(false)
    }
  }

  return <section className="mx-auto max-w-3xl space-y-5">
    <div className="hero-panel"><p className="eyebrow">{t('ui.feedback.eyebrow')}</p><h1 className="page-title">{t('ui.writeAdmin')}</h1><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('ui.feedback.intro')}</p></div>
    <form onSubmit={submit} className="card-panel space-y-4 p-5 sm:p-6">
      <div>
        <p className="mb-2 text-sm font-semibold">{t('ui.feedback.about')}</p>
        <div role="radiogroup" aria-label={t('ui.feedback.type')} className="grid gap-2 sm:grid-cols-2">
          {categories.map(({ id, icon: Icon }) => {
            const selected = category === id
            return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => setCategory(id)} className={`flex items-start gap-3 rounded-2xl border-2 p-3 text-left transition ${selected ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-slate-200 hover:border-emerald-300 dark:border-slate-700'}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}><Icon/></span>
              <span><span className="block text-sm font-bold">{t(`ui.feedback.cat.${id}`)}</span><span className="block text-xs text-slate-500">{t(`ui.feedback.hint.${id}`)}</span></span>
            </button>
          })}
        </div>
      </div>
      <label className="block"><span className="mb-2 block text-sm font-semibold">{t('ui.feedback.message')}</span><textarea value={message} onChange={event => setMessage(event.target.value)} required minLength={5} maxLength={2000} rows={6} className="form-input resize-y" placeholder={t('ui.feedback.ph')}/><span className="mt-1 block text-right text-xs text-slate-400">{message.length}/2000</span></label>
      {status.text && <p role="status" className={`text-sm ${status.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{status.text}</p>}
      <button aria-busy={sending} disabled={sending || message.trim().length < 5} className="btn-primary w-full justify-center disabled:opacity-60"><FiSend/> {sending ? t('ui.sending') : t('ui.feedback.submit')}</button>
    </form>

    <div className="card-panel p-5 sm:p-6">
      <h2 className="font-bold">{t('ui.feedback.mine')}</h2>
      <div className="mt-4 space-y-3">
        {messages.map(item => {
          const statusId = item.admin_reply ? 'resolved' : STATUS[item.status] ? item.status : 'new'
          const state = STATUS[statusId]
          const StateIcon = state.icon
          return <article key={item.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">{t(`ui.feedback.cat.${item.category}`, { defaultValue: item.category })} · {formatDateTime(item.created_at)}</p>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${state.className}`}><StateIcon/> {t(`ui.feedback.status.${statusId}`)}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{item.message}</p>
            {item.admin_reply && <div className="mt-3 flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm dark:bg-emerald-500/10">
              <FiCornerDownRight className="mt-0.5 shrink-0 text-emerald-600"/>
              <div><p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{t('ui.feedback.reply')} · {formatDateTime(item.replied_at)}</p><p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-200">{item.admin_reply}</p></div>
            </div>}
          </article>
        })}
        {loading && <SkeletonLines className="py-4"/>}
        {!loading && messages.length === 0 && <p className="py-4 text-center text-sm text-slate-500">{t('ui.feedback.empty')}</p>}
      </div>
    </div>
  </section>
}
