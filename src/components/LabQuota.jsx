import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { HiLockClosed } from 'react-icons/hi'
import { ProOffer } from './ProOffer'

/** "2/3 qoldi" belgisi. Cheklovsiz tarifda (`quota` null) hech narsa chiqmaydi. */
export function LabQuota({ quota, className = '' }) {
  const { t } = useTranslation()
  if (!quota) return null
  return <span className={`pill inline-flex items-center gap-1 whitespace-nowrap ${quota.left ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300'} ${className}`}>{!quota.open && <HiLockClosed/>}{t('limits.left', quota)}</span>
}

/** Laboratoriya kartasi: urinish qolgan bo'lsa havola, tugagan bo'lsa Pro taklifini ochadigan tugma. */
export function LabCardLink({ quota, to, className, children }) {
  const [offer, setOffer] = useState(false)
  if (!quota || quota.open) return <Link data-topic to={to} className={className}>{children}</Link>
  return <>
    <button data-topic type="button" onClick={() => setOffer(true)} className={`${className} text-left`}>{children}</button>
    <AnimatePresence>{offer && <ProOffer reason="lab" onClose={() => setOffer(false)}/>}</AnimatePresence>
  </>
}
