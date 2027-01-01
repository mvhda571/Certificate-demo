import { useEffect, useState } from 'react'
import { MathText } from './MathText'
import { apiErrorText } from '../utils/apiErrors'

const LETTERS = 'ABCDEFGH'
const STATUS = { needs_review: ['Tekshiruvda', 'bg-amber-50 text-amber-700'], rejected: ['Rad etilgan', 'bg-red-50 text-red-700'] }
const FILTERS = [['new', 'Yangi savollar'], ['audit', 'Audit topgan'], ['all', 'Hammasi']]

// Admin: tasdiqlanmagan savollar (yangi yozilgan + audit shubhali deb topgan). Tasdiqlangach o'quvchiga chiqadi.
export function QuestionReviewPanel() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('new')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    fetch('/api/admin/questions', { credentials: 'same-origin' })
      .then(async response => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error || 'internal_error'); if (active) setItems(body.questions) })
      .catch(failure => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [reloadKey])

  const decide = async (id, status, note) => {
    const response = await fetch('/api/admin/questions', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status, note }) })
    if (response.ok) setReloadKey(key => key + 1)
    else setError((await response.json().catch(() => ({}))).error || 'internal_error')
  }

  if (error) return <p role="alert" className="card-panel p-5 text-sm text-red-600">{apiErrorText(error)}</p>
  if (!items) return <p className="card-panel p-5 text-sm text-slate-500">Yuklanmoqda…</p>
  const shown = items.filter(item => filter === 'all' || item.origin === filter)
  return <section className="card-panel space-y-4 p-5">
    <div className="flex flex-wrap items-center gap-3">
      <div><h2 className="text-lg font-bold">Savollarni tekshirish</h2><p className="text-sm text-slate-500">Bu savollar o‘quvchiga ko‘rinmaydi. Javob va izohni tekshirib, “Tasdiqlash”ni bosing.</p></div>
      <div className="ml-auto flex gap-1">{FILTERS.map(([id, label]) => <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filter === id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>{label} ({items.filter(item => id === 'all' || item.origin === id).length})</button>)}</div>
    </div>
    {shown.length === 0 ? <p className="text-sm text-slate-500">Tekshiriladigan savol yo‘q.</p> : <ul className="space-y-3">{shown.slice(0, 100).map(item => <ReviewItem key={item.id} item={item} onDecide={decide}/>)}</ul>}
    {shown.length > 100 && <p className="text-xs text-slate-500">Birinchi 100 tasi ko‘rsatildi ({shown.length} ta).</p>}
  </section>
}

function Answer({ item }) {
  if (item.type === 'matching') return <ol className="mt-2 space-y-1 text-sm">{item.prompts.map((prompt, i) => <li key={i}><MathText text={prompt}/> → <b className="text-emerald-700"><MathText text={item.options[item.answer[i]]}/></b></li>)}</ol>
  if (item.type === 'open') {
    const parts = item.parts?.length ? item.parts : [{ label: '', text: '', answer: item.answer }]
    return <ul className="mt-2 space-y-1 text-sm">{parts.map((part, i) => <li key={i}>{part.label && <b>{part.label}) </b>}<MathText text={part.text}/> — javob: <b className="text-emerald-700">{part.answer.join(' / ')}</b></li>)}</ul>
  }
  return <ol className="mt-2 space-y-1 text-sm">{(item.options || []).map((option, i) => <li key={i} className={i === item.answer ? 'font-bold text-emerald-700' : ''}>{LETTERS[i]}) <MathText text={option}/>{i === item.answer && ' ✓'}</li>)}</ol>
}

function ReviewItem({ item, onDecide }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [label, tone] = STATUS[item.status] || STATUS.needs_review
  const act = async status => { setBusy(true); await onDecide(item.id, status, note); setBusy(false) }
  return <li className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <b>{item.id}</b>
      <span className={`rounded-full px-2 py-0.5 font-bold ${tone}`}>{label}</span>
      <span className="text-slate-500">{[item.subject, item.grade && `${item.grade}-sinf`, item.topic, item.source].filter(Boolean).join(' · ')}</span>
    </div>
    {item.reasons?.length > 0 && <p className="mt-2 text-xs text-amber-700">Sabab: {item.reasons.join('; ')}</p>}
    <p className="mt-2 font-semibold"><MathText text={item.text}/></p>
    <Answer item={item}/>
    {item.explanation && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Izoh: <MathText text={item.explanation}/></p>}
    {(item.source_url || item.source_note) && <p className="mt-1 text-xs text-slate-500">Manba: {item.source_url || '—'}{item.source_note && ` · ${item.source_note}`}</p>}
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <input value={note} onChange={event => setNote(event.target.value)} maxLength={500} placeholder="Izoh (ixtiyoriy)" aria-label={`${item.id} uchun izoh`} className="form-input min-w-0 flex-1 py-1.5 text-sm"/>
      <button type="button" aria-busy={busy} disabled={busy} onClick={() => act('approved')} className="btn-primary px-3 py-1.5 text-xs">Tasdiqlash</button>
      <button type="button" aria-busy={busy} disabled={busy} onClick={() => act('rejected')} className="btn-secondary px-3 py-1.5 text-xs">Rad etish</button>
    </div>
  </li>
}
