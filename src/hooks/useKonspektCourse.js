import { useThemeStore } from '../store/themeStore'
import { hasTranslation } from '../data/konspekt'
import { konspektUrl, useContent } from './useContent'

/**
 * Konspekt kursini joriy interfeys tilida qaytaradi (tarjimasi bo'lmasa — o'zbekcha).
 * `loading` paytida `course` faqat mavzular ro'yxatidan iborat: matn, karta va testlar hali yo'q.
 */
export function useKonspektCourse(entry) {
  const language = useThemeStore(state => state.language)
  const lang = hasTranslation(entry, language) ? language : 'uz'
  const { data, error, retry } = useContent(entry ? [konspektUrl(entry.key, lang)] : [])
  return { course: data?.[0] || entry?.course || null, lang, loading: Boolean(entry) && !data, error, retry }
}
