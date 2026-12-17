import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FiCopy, FiGift, FiShare2 } from 'react-icons/fi'
import { fetchReferralSummary, referralLink } from '../utils/referral'

// Profil sahifasidagi "Do'stingni taklif qil" kartasi: shaxsiy havola, nusxalash/ulashish va hisob.
export function ReferralCard() {
  const { t } = useTranslation()
  const [state, setState] = useState({ status: 'loading', data: null })

  useEffect(() => {
    let cancelled = false
    fetchReferralSummary()
      .then(data => { if (!cancelled) setState({ status: 'ready', data }) })
      .catch(() => { if (!cancelled) setState({ status: 'error', data: null }) })
    return () => { cancelled = true }
  }, [])

  const data = state.data
  const link = data ? referralLink(data.code) : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast.success(t('referral.copied'))
    } catch {
      toast.error(t('referral.copyFailed'))
    }
  }

  const share = async () => {
    if (!navigator.share) return copy()
    try {
      await navigator.share({ title: 'Certificate Academy', text: t('referral.shareText', { days: data.bonusDays }), url: link })
    } catch {
      // Foydalanuvchi ulashish oynasini yopdi.
    }
  }

  return <section className="card-panel space-y-4 p-5 sm:p-6">
    <div className="flex items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-xl text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><FiGift/></span>
      <div>
        <h2 className="text-lg font-bold">{t('referral.title')}</h2>
        <p className="text-sm text-slate-500">{t('referral.description', { days: data?.bonusDays ?? 3 })}</p>
      </div>
    </div>

    {state.status === 'loading' && <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"/>}
    {state.status === 'error' && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{t('referral.unavailable')}</p>}

    {data && <>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input readOnly value={link} aria-label={t('referral.linkLabel')} onFocus={event => event.target.select()} className="form-input min-w-0 flex-1 font-mono text-sm"/>
        <div className="flex gap-2">
          <button type="button" onClick={copy} className="btn-secondary flex-1 justify-center sm:flex-none"><FiCopy/> {t('referral.copy')}</button>
          <button type="button" onClick={share} className="btn-primary flex-1 justify-center sm:flex-none"><FiShare2/> {t('referral.share')}</button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label={t('referral.invited')} value={data.invited}/>
        <Stat label={t('referral.active')} value={data.active}/>
        <Stat label={t('referral.earnedDays')} value={data.earnedDays}/>
      </div>
      {data.rewarded >= data.maxRewarded && <p className="text-xs text-slate-500">{t('referral.limitReached', { max: data.maxRewarded })}</p>}
    </>}
  </section>
}

function Stat({ label, value }) {
  return <div className="rounded-xl bg-slate-50 px-2 py-3 dark:bg-slate-800/70">
    <p className="text-xl font-black">{value}</p>
    <p className="mt-0.5 text-xs text-slate-500">{label}</p>
  </div>
}
