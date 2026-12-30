import { useTranslation } from 'react-i18next'
import { HiRefresh } from 'react-icons/hi'
import { apiErrorText } from '../utils/apiErrors'

// Ma'lumot serverdan yuklanayotganda yoki yuklanmay qolganda ko'rinadi. `text` — umumiy matn o'rniga sahifaning o'z matni.
export function ContentStatus({ error, retry, text, className = 'py-16' }) {
  const { t } = useTranslation()
  if (!error) return <p role="status" className={`${className} text-center text-sm font-semibold text-slate-500`}>{text || t('konspekt.loading')}</p>
  return <div role="alert" className={`${className} text-center`}><p className="text-sm font-semibold text-red-600 dark:text-red-300">{text || apiErrorText(error)}</p><button type="button" onClick={retry} className="btn-secondary mt-4"><HiRefresh/> {t('konspekt.retry')}</button></div>
}
