import { useEffect, useMemo, useState } from 'react'
import { useAcademyStore } from '../store/academyStore'
import { useLearningStore } from '../store/useLearningStore'
import { useTestStore } from '../store/useTestStore'
import { isCardDue } from '../utils/cardSchedule'

/**
 * Sidebar va BottomNav'dagi "bugun takrorlanadigan kartalar soni" belgisi uchun.
 * Kurslar ma'lumoti juda katta (bir necha MB), shuning uchun u asosiy JS faylga kirmaydi:
 * o'quvchi kamida bitta mavzuni tugatgan bo'lsa, import() bilan fon rejimida yuklanadi.
 * Yuklanguncha faqat test xatolari kartalari sanaladi.
 */
export function useDueCardCount() {
  const completed = useLearningStore(state => state.completed)
  const errorLog = useTestStore(state => state.errorLog)
  const cardSchedule = useAcademyStore(state => state.cardSchedule)
  const [buildAllCards, setBuildAllCards] = useState(null)
  const hasProgress = Object.keys(completed || {}).length > 0

  useEffect(() => {
    if (!hasProgress || buildAllCards) return undefined
    let alive = true
    import('./flashcardCards').then(module => { if (alive) setBuildAllCards(() => module.buildAllCards) })
    return () => { alive = false }
  }, [hasProgress, buildAllCards])

  return useMemo(() => {
    const ids = buildAllCards
      ? buildAllCards({ completed, errorLog }).map(card => card.id)
      : [...new Set(errorLog.map((item, i) => `mistake-${item.id || i}`))]
    return ids.filter(id => isCardDue(cardSchedule[id])).length
  }, [buildAllCards, completed, errorLog, cardSchedule])
}
