import { useEffect, useState } from 'react'
import { formatDateTime, formatNumber } from '../utils/format'
import { apiErrorText } from '../utils/apiErrors'

const STATUS = { approved: ['Tasdiqlangan', 'text-emerald-600'], pending: ['Tekshirilmoqda', 'text-amber-600'], rejected: ['Rad etilgan', 'text-red-600'] }
const PLAN = { admin: 'Administrator', paid: 'Standart (oylik)', trial: 'Bepul sinov', expired: 'Faol tarif yo‘q' }

// Profil → Obuna: joriy tarif, qachongacha faol va to'lovlar tarixi (server ma'lumoti).
export function PaymentHistory() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/me/payments', { credentials: 'same-origin' })
      .then(async response => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error || 'internal_error'); setData(body) })
      .catch(failure => setError(failure.message))
  }, [])

  if (error) return <p role="alert" className="text-sm text-red-600">{apiErrorText(error)}</p>
  if (!data) return <p className="text-sm text-slate-500">Yuklanmoqda…</p>
  const { access, payments } = data
  return <div className="space-y-4">
    <dl className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><dt className="text-xs text-slate-500">Tarif</dt><dd className="font-bold">{PLAN[access.status]}</dd></div>
      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><dt className="text-xs text-slate-500">Qachongacha faol</dt><dd className="font-bold">{access.endsAt ? formatDateTime(access.endsAt) : access.status === 'admin' ? 'Cheklovsiz' : 'Tugagan — obunani yangilang'}</dd></div>
    </dl>
    <div>
      <h3 className="font-bold">To‘lovlar tarixi</h3>
      {payments.length === 0 ? <p className="mt-2 text-sm text-slate-500">Hali to‘lov qilinmagan.</p> : <ul className="mt-2 divide-y divide-slate-100 text-sm dark:divide-slate-800">
        {payments.map(item => { const [label, tone] = STATUS[item.status] || [item.status, '']; return <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>{formatDateTime(item.created_at)}</span><b>{formatNumber(item.amount_som)} so‘m</b><span className={`font-semibold ${tone}`}>{label}</span>
          {item.status === 'rejected' && item.admin_note && <span className="w-full text-xs text-slate-500">Sabab: {item.admin_note}. Chekni tekshirib, qayta yuboring.</span>}
        </li> })}
      </ul>}
    </div>
  </div>
}
