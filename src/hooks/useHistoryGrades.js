import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { historyGrades, loadHistoryGrades } from '../data/historyCurriculum'

// 5-sinf tarixi interfeys tilida; tarjima yuklanguncha (yoki yuklanmasa) o'zbekcha matn turadi.
export function useHistoryGrades() {
  const { i18n } = useTranslation()
  const [grades, setGrades] = useState(historyGrades)
  useEffect(() => {
    let alive = true
    loadHistoryGrades(i18n.language).then(data => { if (alive) setGrades(data) }, () => { if (alive) setGrades(historyGrades) })
    return () => { alive = false }
  }, [i18n.language])
  return grades
}
