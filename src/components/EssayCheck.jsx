import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiErrorText } from '../utils/apiErrors'
import { fetchJson } from '../utils/fetchJson'

// Yakunlangan testdagi essening taxminiy AI bahosi. Natija serverda saqlanadi, imtihon foiziga qo'shilmaydi.
export function EssayCheck({ sessionId }) {
  const { t } = useTranslation()
  const [check, setCheck] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async () => {
    setBusy(true)
    setError('')
    try {
      setCheck(await fetchJson('/api/tests/essay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId }) }))
    } catch (failure) { setError(failure.message) } finally { setBusy(false) }
  }

  if (!check) return <div className="mt-3">
    <button type="button" onClick={run} aria-busy={busy} disabled={busy} className="btn-primary bg-orange-700 hover:bg-orange-800 disabled:opacity-60">{t('essay.button')} <span className="rounded-md bg-white/20 px-1.5 text-xs font-semibold">{t('essay.beta')}</span></button>
    {busy && <p role="status" className="mt-2 text-sm text-slate-500">{t('essay.checking')}</p>}
    {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{apiErrorText(error)}</p>}
  </div>

  return <section aria-live="polite" className="mt-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <p className="text-lg font-black">{t('essay.title')}: {check.points}/{check.max}</p>
      <span className="text-xs text-slate-500">{t('essay.words', { count: check.words })}</span>
    </div>
    {check.status !== 'checked' ? <p className="mt-2 text-sm leading-6">{t(`essay.${check.status}`, { count: check.words })}</p> : <>
      <p className="mt-1 text-xs leading-5 text-slate-500">{t('essay.note')}</p>
      {check.errors.length > 0 && <><h4 className="mt-5 text-sm font-bold">{t('essay.errors')}</h4>
        <ul className="mt-2 space-y-2">{check.errors.map((item, i) => <li key={i} className="break-words rounded-xl bg-slate-50 p-3 text-sm leading-6 dark:bg-slate-800/60">
          <span className="block text-xs font-bold text-slate-500">{t(`essay.kinds.${item.kind}`)}</span>
          <del className="text-red-600 dark:text-red-300">{item.quote}</del> → <b className="text-emerald-700 dark:text-emerald-300">{item.fix}</b>
          {item.why && <span className="block text-slate-600 dark:text-slate-300">{item.why}</span>}
        </li>)}</ul></>}
      {check.tips.length > 0 && <><h4 className="mt-5 text-sm font-bold">{t('essay.tips')}</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6">{check.tips.map((tip, i) => <li key={i}>{tip}</li>)}</ul></>}
      <h4 className="mt-5 text-sm font-bold">{t('essay.criteria')}</h4>
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">{check.criteria.map(item => <li key={item.id} className="py-2 text-sm">
        <div className="flex justify-between gap-3"><span>{item.id}. {item.name}</span><b className="shrink-0">{item.points}/2</b></div>
        <p className="text-xs leading-5 text-slate-500">{item.noParagraphs ? t('essay.noParagraphs') : item.comment ?? (item.errors ? t('essay.errorCount', { count: item.errors }) : t('essay.noErrors'))}</p>
      </li>)}</ul>
    </>}
  </section>
}
