import { HiTranslate } from 'react-icons/hi'
import { useTranslation } from 'react-i18next'

/**
 * Interfeys o'zbek tilida bo'lmaganda kurs tarjimasi holatini bildiruvchi kichik belgi.
 * `translated`/`total` berilsa va hammasi tarjima qilinmagan bo'lsa — qisman tarjima;
 * `translated` 0 (yoki berilmagan) bo'lsa — "faqat o'zbek tilida".
 */
export function TranslationBadge({ translated = 0, total = 0, className = '' }) {
  const { t, i18n } = useTranslation()
  if ((i18n.language || 'uz').startsWith('uz')) return null
  if (total && translated >= total) return null
  const partial = translated > 0 && total > 0
  return <p role="note" className={`inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 ${className}`}>
    <HiTranslate aria-hidden="true" className="h-3.5 w-3.5 shrink-0"/>
    {partial ? t('courseLanguage.partial', { translated, total }) : t('courseLanguage.uzOnly')}
  </p>
}
