import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiErrorText } from '../utils/apiErrors'

// "Xato haqida xabar berish": savol (source=question) yoki AI Tutor javobi (source=tutor) uchun question_reports'ga yoziladi.
export function ReportQuestionButton({ questionId, source = 'question', context = '', label }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')

  const send = async () => {
    setState('sending'); setError('')
    try {
      const response = await fetch('/api/reports', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source, questionId: String(questionId), message, context: context.slice(0, 4000) }) })
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'internal_error')
      setState('sent')
    } catch (failure) { setState('idle'); setError(failure.message) }
  }

  if (state === 'sent') return <p className="mt-3 text-xs font-semibold text-emerald-600">{t('ui.report.sent')}</p>
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="mt-3 text-xs font-semibold text-slate-500 underline-offset-2 hover:text-red-600 hover:underline">⚑ {label || t('ui.report.label')}</button>
  return <div className="mt-3 space-y-2">
    <textarea value={message} onChange={event => setMessage(event.target.value)} maxLength={1000} rows={2} placeholder={t('ui.report.ph')} className="w-full rounded-xl border border-slate-200 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"/>
    {error && <p role="alert" className="text-xs text-red-600">{apiErrorText(error)}</p>}
    <div className="flex gap-2"><button type="button" disabled={state === 'sending'} onClick={send} className="btn-primary px-3 py-1.5 text-xs">{t('ui.send')}</button><button type="button" onClick={() => setOpen(false)} className="btn-secondary px-3 py-1.5 text-xs">{t('ui.cancel')}</button></div>
  </div>
}
