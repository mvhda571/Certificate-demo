import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useUserStore } from '../../store/useUserStore'
import { formatLocalizedDate } from '../../utils/format'
import { getAccess } from '../../utils/premium'
import { MyNishon } from './MyNishon'

// Obuna kartasi Nishon bilan: Pro'ga taklif, Pro faol bo'lsa esa qachongacha ochiqligi. Adminda ko'rinmaydi.
export function ProCard({ className = '' }) {
  const { t, i18n } = useTranslation()
  const profile = useUserStore(state => state.profile)
  const access = getAccess(profile)
  return <Link to="/subscription" className={`flex shrink-0 items-center gap-3 rounded-2xl bg-violet-900 p-3 text-white transition hover:bg-violet-800 ${className}`}>
    <MyNishon animated={false} className="h-[68px] w-[58px] shrink-0 lg:[@media(max-height:800px)]:h-[52px] lg:[@media(max-height:800px)]:w-[44px]"/>
    <span className="min-w-0">{access.pro
      ? <><b className="block text-sm">{t('landing.pricing.pro.name')} <span className="ml-1 rounded-md bg-emerald-400 px-1.5 py-0.5 text-[11px] font-bold text-emerald-950">{t('sub.activeBadge')}</span></b><span className="mt-1.5 block text-xs text-violet-100">{t('sub.until', { date: formatLocalizedDate(access.proUntil || access.endsAt, i18n.language) })}</span></>
      : <><b className="block text-sm">{t('landing.pricing.pro.name')} · {t('landing.pricing.pro.price')}</b><span className="mt-2 inline-block rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-violet-950">{t('pro.subscribe')}</span></>}</span>
  </Link>
}
