import { useMemo } from 'react'
import { useAcademyStore } from '../store/academyStore'
import { useLearningStore } from '../store/useLearningStore'
import { useTestStore } from '../store/useTestStore'
import { useThemeStore } from '../store/themeStore'
import { useHistoryGrades } from './useHistoryGrades'
import { useContent } from './useContent'
import { buildAllCards, cardSources } from './flashcardCards'
import { daysUntilNextDue, isCardDue } from '../utils/cardSchedule'

export { daysUntilNextDue, isCardDue }

/**
 * Butun ilova bo'ylab bitta manba: foydalanuvchining barcha flesh-kartalari
 * (dars/konspekt faktlari + test xatolari) va ularning takrorlash jadvali.
 */
export function useFlashcardDeck() {
  const completed = useLearningStore(state => state.completed)
  const errorLog = useTestStore(state => state.errorLog)
  const cardSchedule = useAcademyStore(state => state.cardSchedule)
  const lang = useThemeStore(state => state.language)
  const history = useHistoryGrades()
  const sources = useMemo(() => cardSources(completed, lang), [completed, lang])
  const { data, error, retry } = useContent(sources.map(source => source.url))

  const allCards = useMemo(() => (data ? buildAllCards({ completed, errorLog, loaded: Object.fromEntries(sources.map((source, index) => [source.key, data[index]])), lang, history }) : []), [completed, errorLog, sources, data, lang, history])

  const dueCards = useMemo(() => allCards.filter(card => isCardDue(cardSchedule[card.id])), [allCards, cardSchedule])
  const nextDueInDays = useMemo(() => daysUntilNextDue(allCards, cardSchedule), [allCards, cardSchedule])

  return { loading: !data, error, retry, allCards, cardSchedule, dueCards, nextDueInDays }
}
