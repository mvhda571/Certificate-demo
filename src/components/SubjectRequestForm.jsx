import { useState } from 'react'
import { apiErrorText } from '../utils/apiErrors'

// "Fan so'rash": qaysi fan kerakligini yozadi, natija subject_requests jadvaliga tushadi (login shart emas).
export function SubjectRequestForm() {
  const [form, setForm] = useState({ subject: '', contact: '', note: '' })
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const set = key => event => setForm(value => ({ ...value, [key]: event.target.value }))

  const submit = async event => {
    event.preventDefault()
    setState('sending'); setError('')
    try {
      const response = await fetch('/api/subject-requests', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'internal_error')
      setState('sent')
    } catch (failure) { setState('idle'); setError(failure.message) }
  }

  const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900'
  return <section className="card-panel p-5 sm:p-6">
    <h2 className="text-lg font-black">Kerakli fan yo‘qmi?</h2>
    <p className="mt-1 text-sm text-slate-500">Qaysi fan yoki sinf kerakligini yozing — eng ko‘p so‘ralganlarini birinchi qo‘shamiz.</p>
    {state === 'sent' ? <p role="status" className="mt-4 font-semibold text-emerald-600">Rahmat! So‘rovingiz qabul qilindi.</p> : <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input required minLength={2} maxLength={80} value={form.subject} onChange={set('subject')} placeholder="Fan (masalan: Fizika, 8-sinf)" aria-label="Fan nomi" className={input}/>
      <input maxLength={120} value={form.contact} onChange={set('contact')} placeholder="Telefon yoki Telegram (ixtiyoriy)" aria-label="Aloqa" className={input}/>
      <textarea maxLength={500} rows={2} value={form.note} onChange={set('note')} placeholder="Izoh (ixtiyoriy)" aria-label="Izoh" className={`${input} sm:col-span-2`}/>
      {error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{apiErrorText(error)}</p>}
      <button type="submit" disabled={state === 'sending'} className="btn-primary justify-center sm:col-span-2">{state === 'sending' ? 'Yuborilmoqda…' : 'Fan so‘rash'}</button>
    </form>}
  </section>
}
