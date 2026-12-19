import { useTranslation } from 'react-i18next'
import { HiRefresh } from 'react-icons/hi'
import { apiErrorText } from '../utils/apiErrors'

// Dars serverdan yuklanayotganda yoki yuklanmay qolganda ko'rinadi.
export function ContentStatus({ error, retry }) {
  const { t } = useTranslation()
  if (!error) return <p role="status" className="py-16 text-center text-sm font-semibold text-slate-500">{t('konspekt.loading')}</p>
  return <div role="alert" className="py-16 text-center"><p className="text-sm font-semibold text-red-600 dark:text-red-300">{apiErrorText(error)}</p><button type="button" onClick={retry} className="btn-secondary mt-4"><HiRefresh/> {t('konspekt.retry')}</button></div>
}
