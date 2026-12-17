import { useMemo } from 'react'
import { useAcademyStore } from '../store/academyStore'
import { useLearningStore } from '../store/useLearningStore'
import { useTestStore } from '../store/useTestStore'
import { useThemeStore } from '../store/themeStore'
import { useKonspektCourses } from './useKonspektCourse'
import { buildAllCards } from './flashcardCards'
import { daysUntilNextDue, isCardDue } from '../utils/cardSchedule'

export { daysUntilNextDue, isCardDue }

/**
 * Butun ilova bo'ylab bitta manba: foydalanuvchining barcha flesh-kartalari
 * (dars/konspekt faktlari + test xatolari) va ularning takrorlash jadvali.
 * FlashcardsPage to'liq to'plamni ko'rsatish uchun, Sidebar esa faqat
 * "bugun nechta karta takrorlash kerak" belgisini chiqarish uchun ishlatadi.
 * `localized` — kartalar matnini joriy tilda yuklash (Sidebar'ga faqat soni kerak, unga shart emas).
 */
export function useFlashcardDeck({ localized = false } = {}) {
  const completed = useLearningStore(state => state.completed)
  const errorLog = useTestStore(state => state.errorLog)
  const cardSchedule = useAcademyStore(state => state.cardSchedule)
  const language = useThemeStore(state => state.language)
  const courses = useKonspektCourses(localized)
  const lang = localized ? language : 'uz'

  const allCards = useMemo(() => buildAllCards({ completed, errorLog, courses, lang }), [completed, errorLog, courses, lang])

  const dueCards = useMemo(() => allCards.filter(card => isCardDue(cardSchedule[card.id])), [allCards, cardSchedule])
  const nextDueInDays = useMemo(() => daysUntilNextDue(allCards, cardSchedule), [allCards, cardSchedule])

  return { allCards, cardSchedule, dueCards, nextDueInDays }
}
