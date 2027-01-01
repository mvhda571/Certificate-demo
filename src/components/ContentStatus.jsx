import { useTranslation } from 'react-i18next'
import { HiRefresh } from 'react-icons/hi'
import { apiErrorText } from '../utils/apiErrors'
import { SkeletonLines } from './Skeleton'

// Yuklanayotganda skelet, yuklanmay qolganda xato va «Qayta urinish». `text` — umumiy matn o'rniga sahifaning o'z matni.
export function ContentStatus({ error, retry, text, className = 'py-8' }) {
  const { t } = useTranslation()
  if (!error) return <SkeletonLines rows={8} className={className}/>
  return <div role="alert" className={`${className} text-center`}><p className="text-sm font-semibold text-red-600 dark:text-red-300">{text || apiErrorText(error)}</p><button type="button" onClick={retry} className="btn-secondary mt-4"><HiRefresh/> {t('konspekt.retry')}</button></div>
}
