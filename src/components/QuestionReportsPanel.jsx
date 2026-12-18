import { useEffect, useState } from 'react'
import { formatDateTime } from '../utils/format'
import { apiErrorText } from '../utils/apiErrors'

// Admin: savollardagi xatolar, AI Tutor'ning yomon javoblari va "Fan so'rash" so'rovlari.
export function QuestionReportsPanel() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = () => fetch('/api/admin/reports', { credentials: 'same-origin' })
    .then(async response => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error || 'internal_error'); setData(body) })
    .catch(failure => setError(failure.message))
  useEffect(() => { void load() }, [])
  const resolve = async id => {
    const response = await fetch('/api/admin/reports', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    if (response.ok) void load(); else setError((await response.json().catch(() => ({}))).error || 'internal_error')
  }

  if (error) return <p role="alert" className="card-panel p-5 text-sm text-red-600">{apiErrorText(error)}</p>
  if (!data) return <p className="card-panel p-5 text-sm text-slate-500">Yuklanmoqda…</p>
  return <div className="space-y-5">
    <section className="card-panel p-5"><h2 className="text-lg font-bold">Xato xabarlari ({data.reports.filter(r => r.status === 'new').length} yangi)</h2>
      {data.reports.length === 0 ? <p className="mt-2 text-sm text-slate-500">Hozircha xabar yo‘q.</p> : <ul className="mt-3 space-y-2">{data.reports.map(report => <li key={report.id} className={`rounded-xl border p-3 text-sm ${report.status === 'new' ? 'border-amber-300' : 'border-slate-200 opacity-60 dark:border-slate-700'}`}>
        <div className="flex flex-wrap items-center gap-2"><b>{report.source === 'tutor' ? 'AI Tutor javobi' : 'Savol'} · {report.question_id}</b><span className="text-xs text-slate-500">{formatDateTime(report.created_at)} · {report.email || '—'}</span>{report.status === 'new' && <button type="button" onClick={() => resolve(report.id)} className="btn-secondary ml-auto px-3 py-1 text-xs">Hal qilindi</button>}</div>
        {report.message && <p className="mt-1">{report.message}</p>}
        {report.context && <details className="mt-1 text-xs text-slate-500"><summary>Kontekst</summary><p className="whitespace-pre-wrap">{report.context}</p></details>}
      </li>)}</ul>}
    </section>
    <section className="card-panel p-5"><h2 className="text-lg font-bold">Fan so‘rovlari</h2>
      {data.subjects.length === 0 ? <p className="mt-2 text-sm text-slate-500">Hozircha so‘rov yo‘q.</p> : <ul className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">{data.subjects.map(item => <li key={item.id} className="py-2"><b>{item.subject}</b> <span className="text-xs text-slate-500">{formatDateTime(item.created_at)}{item.contact && ` · ${item.contact}`}</span>{item.note && <p>{item.note}</p>}</li>)}</ul>}
    </section>
  </div>
}
