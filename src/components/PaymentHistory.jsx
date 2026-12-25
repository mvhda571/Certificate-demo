import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDateTime, formatNumber } from '../utils/format'
import { apiErrorText } from '../utils/apiErrors'

const STATUS_TONE = { approved: 'text-emerald-600', pending: 'text-amber-600', rejected: 'text-red-600' }

// Profil → Obuna: joriy tarif, qachongacha faol va to'lovlar tarixi (server ma'lumoti).
export function PaymentHistory() {
  const { t } = useTranslation()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/me/payments', { credentials: 'same-origin' })
      .then(async response => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error || 'internal_error'); setData(body) })
      .catch(failure => setError(failure.message))
  }, [])

  if (error) return <p role="alert" className="text-sm text-red-600">{apiErrorText(error)}</p>
  if (!data) return <p className="text-sm text-slate-500">{t('ui.loading')}</p>
  const { access, payments } = data
  return <div className="space-y-4">
    <dl className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><dt className="text-xs text-slate-500">{t('ui.payments.plan')}</dt><dd className="font-bold">{t(`ui.payments.plans.${access.status === 'paid' && access.pro ? 'pro' : access.status}`)}</dd></div>
      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><dt className="text-xs text-slate-500">{t('ui.payments.until')}</dt><dd className="font-bold">{access.endsAt ? formatDateTime(access.endsAt) : access.status === 'admin' ? t('ui.payments.unlimited') : t('ui.payments.ended')}</dd></div>
    </dl>
    <div>
      <h3 className="font-bold">{t('ui.payments.history')}</h3>
      {payments.length === 0 ? <p className="mt-2 text-sm text-slate-500">{t('ui.payments.empty')}</p> : <ul className="mt-2 divide-y divide-slate-100 text-sm dark:divide-slate-800">
        {payments.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>{formatDateTime(item.created_at)}</span><b>{t('sub.som', { price: formatNumber(item.amount_som) })}</b><span className={`font-semibold ${STATUS_TONE[item.status] || ''}`}>{t(`ui.payments.status.${item.status}`, { defaultValue: item.status })}</span>
          {item.status === 'rejected' && item.admin_note && <span className="w-full text-xs text-slate-500">{t('ui.payments.reason', { note: item.admin_note })}</span>}
        </li>)}
      </ul>}
    </div>
  </div>
}
