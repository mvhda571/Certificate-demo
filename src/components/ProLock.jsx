import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiLockClosed } from 'react-icons/hi'

// Yopiq Pro darslik mavzusi: matn serverdan kelmaydi, o'rniga qulf va obuna tugmasi.
export function ProLock({ title, text }) {
  const { t } = useTranslation()
  return <div className="py-12 text-center">
    <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-500/10"><HiLockClosed className="h-8 w-8"/></span>
    {title && <p className="mt-5 text-sm font-bold text-slate-500">{title}</p>}
    <h2 className="mt-2 text-2xl font-black">{t('pro.lockedTitle')}</h2>
    <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-300">{text || t('pro.lockedText')}</p>
    <Link to="/subscription" className="btn-primary mt-6 inline-flex bg-orange-700 hover:bg-orange-800">{t('pro.subscribe')}</Link>
  </div>
}
