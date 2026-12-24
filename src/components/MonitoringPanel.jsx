import { useEffect, useState } from 'react'
import { apiErrorText } from '../utils/apiErrors'
import { formatDateTime, formatNumber } from '../utils/format'

// Admin: oxirgi 7 kunlik sahifa ko'rishlari va brauzer xatolari (/api/admin/events).
export function MonitoringPanel() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/admin/events', { credentials: 'same-origin' })
      .then(async response => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error || 'internal_error'); if (active) setData(body) })
      .catch(failure => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [])

  if (error) return <p role="alert" className="card-panel p-5 text-sm text-red-600">{apiErrorText(error)}</p>
  if (!data) return <p className="card-panel p-5 text-sm text-slate-500">Yuklanmoqda…</p>
  return <div className="grid gap-5 lg:grid-cols-2">
    <section className="card-panel p-5">
      <h2 className="text-lg font-bold">Sahifalar · 7 kun</h2>
      <p className="text-sm text-slate-500">Jami {formatNumber(data.totals?.views || 0)} ta ko‘rish</p>
      {data.pages.length === 0 ? <p className="mt-4 text-sm text-slate-500">Hali ma’lumot yo‘q.</p> : <ul className="mt-4 divide-y divide-slate-100 text-sm dark:divide-slate-800">{data.pages.map(page => <li key={page.path} className="flex justify-between gap-3 py-2"><code className="truncate">{page.path}</code><b>{formatNumber(page.views)}</b></li>)}</ul>}
    </section>
    <section className="card-panel p-5">
      <h2 className="text-lg font-bold">Xatolar · 7 kun</h2>
      <p className="text-sm text-slate-500">Jami {formatNumber(data.totals?.errors || 0)} ta brauzer xatosi</p>
      {data.errors.length === 0 ? <p className="mt-4 text-sm text-slate-500">Xato qayd etilmagan.</p> : <ul className="mt-4 space-y-3 text-sm">{data.errors.map(item => <li key={item.message} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
        <p className="font-semibold text-red-600 break-words">{item.message}</p>
        <p className="mt-1 text-xs text-slate-500">{item.count} marta · oxirgisi {formatDateTime(item.lastSeen)} · <code>{item.path}</code>{item.release ? ` · ${item.release}` : ''}</p>
        {item.stack && <details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-slate-500">Stack</summary><pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-[11px] text-slate-600 dark:text-slate-300">{item.stack}</pre></details>}
      </li>)}</ul>}
    </section>
  </div>
}
