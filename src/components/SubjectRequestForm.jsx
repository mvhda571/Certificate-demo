import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiErrorText } from '../utils/apiErrors'

// "Fan so'rash": qaysi fan kerakligini yozadi, natija subject_requests jadvaliga tushadi (login shart emas).
export function SubjectRequestForm() {
  const { t } = useTranslation()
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
    <h2 className="text-lg font-black">{t('landing.request.title')}</h2>
    <p className="mt-1 text-sm text-slate-500">{t('landing.request.text')}</p>
    {state === 'sent' ? <p role="status" className="mt-4 font-semibold text-emerald-600">{t('landing.request.sent')}</p> : <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input required minLength={2} maxLength={80} value={form.subject} onChange={set('subject')} placeholder={t('landing.request.subject')} aria-label={t('landing.request.subjectLabel')} className={input}/>
      <input maxLength={120} value={form.contact} onChange={set('contact')} placeholder={t('landing.request.contact')} aria-label={t('landing.request.contactLabel')} className={input}/>
      <textarea maxLength={500} rows={2} value={form.note} onChange={set('note')} placeholder={t('landing.request.note')} aria-label={t('landing.request.noteLabel')} className={`${input} sm:col-span-2`}/>
      {error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{apiErrorText(error)}</p>}
      <button type="submit" disabled={state === 'sending'} className="btn-primary justify-center sm:col-span-2">{state === 'sending' ? t('landing.request.sending') : t('landing.request.submit')}</button>
    </form>}
  </section>
}
