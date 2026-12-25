import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useUserStore } from '../../store/useUserStore'
import { getAccess } from '../../utils/premium'
import { MyNishon } from './MyNishon'

// Pro'ga taklif: Pro faol bo'lsa va adminda ko'rinmaydi.
export function ProCard({ className = '' }) {
  const { t } = useTranslation()
  const profile = useUserStore(state => state.profile)
  if (getAccess(profile).pro) return null
  return <Link to="/subscription" className={`flex shrink-0 items-center gap-3 rounded-2xl bg-violet-900 p-3 text-white transition hover:bg-violet-800 ${className}`}>
    <MyNishon animated={false} className="h-[68px] w-[58px] shrink-0"/>
    <span className="min-w-0"><b className="block text-sm">{t('landing.pricing.pro.name')} · {t('landing.pricing.pro.price')}</b><span className="mt-2 inline-block rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-violet-950">{t('pro.subscribe')}</span></span>
  </Link>
}
