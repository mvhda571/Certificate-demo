import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertCircle, BookOpenCheck } from '../components/AppIcons'
import { HiArrowLeft, HiRefresh } from 'react-icons/hi'
import { useMistakesStore } from '../store/useMistakesStore'
import { useUserStore } from '../store/useUserStore'
import { isPremiumActive } from '../utils/premium'

const DRILL_SIZE = 12
const PRO_DRILL_SIZE = 24
const MIN_MISTAKES = 3

// Mavzu bo'yicha eng ko'p xato qilingan guruhlarni tanlab, shulardan savollar yig'amiz.
function pickDrillQuestions(mistakes, size) {
  const usable = mistakes.filter(item => Array.isArray(item.options) && item.options.length >= 2 && item.correct)
  const groups = new Map()
  usable.forEach(item => {
    const key = `${item.subject}:${item.topic || ''}`
    const group = groups.get(key) || { key, subject: item.subject, topic: item.topic, weight: 0, items: [] }
    group.weight += item.missCount || 1
    group.items.push(item)
    groups.set(key, group)
  })
  const ranked = [...groups.values()].sort((a, b) => b.weight - a.weight)
  const picked = []
  for (const group of ranked) {
    if (picked.length >= size) break
    const sorted = [...group.items].sort((a, b) => b.missedAt - a.missedAt)
    for (const item of sorted) {
      if (picked.length >= size) break
      picked.push(item)
    }
  }
  return { questions: picked, topics: ranked }
}

export function WeakTopicsDrillPage() {
  const { t } = useTranslation()
  const { mistakes, removeMistake } = useMistakesStore()
  // PRO obunachilar uchun mashq ikki baravar uzun.
  const premiumUntil = useUserStore(state => state.profile.premiumUntil)
  const drillSize = isPremiumActive(premiumUntil) ? PRO_DRILL_SIZE : DRILL_SIZE
  const [attemptKey, setAttemptKey] = useState(0)
  const { questions, topics } = useMemo(() => { void attemptKey; return pickDrillQuestions(mistakes, drillSize) }, [mistakes, attemptKey, drillSize])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  const retry = () => { setAnswers({}); setResult(null); setAttemptKey(value => value + 1) }

  const submit = () => {
    let correct = 0
    questions.forEach((question, index) => {
      const isCorrect = answers[index] === question.correct
      if (isCorrect) { correct += 1; removeMistake(question.key) }
    })
    setResult({ correct, total: questions.length })
  }

  if (mistakes.length < MIN_MISTAKES || questions.length === 0) {
    return <div className="space-y-6">
      <Link to="/mistakes" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('mistakes.drill.back')}</Link>
      <section className="card-panel p-10 text-center sm:p-12">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-500/10"><BookOpenCheck className="h-8 w-8"/></span>
        <h2 className="mt-5 text-xl font-bold">{t('mistakes.drill.emptyTitle')}</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{t('mistakes.drill.emptyText')}</p>
      </section>
    </div>
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link to="/mistakes" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('mistakes.drill.back')}</Link>
      <button onClick={retry} className="btn-secondary"><HiRefresh/> {t('mistakes.drill.retry')}</button>
    </div>
    <section className="hero-panel bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,.14),transparent_36%)]">
      <p className="eyebrow text-amber-500">{t('mistakes.drill.eyebrow')}</p>
      <h1 className="page-title">{t('mistakes.drill.title')}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('mistakes.drill.subtitle', { count: questions.length })}</p>
      <div className="mt-4 flex flex-wrap gap-2">{topics.slice(0, drillSize).map(group => <span key={group.key} className="pill bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">{t(`mistakes.subjects.${group.subject}`)}{group.topic ? ` · ${group.topic}` : ''}</span>)}</div>
    </section>

    {questions.map((question, index) => <article key={question.key} className="card-panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold leading-7">{index + 1}. {question.question}</h2>
        <span className="pill shrink-0 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t(`mistakes.subjects.${question.subject}`)}</span>
      </div>
      {question.imageUrl && <img src={question.imageUrl} alt="" className="mt-3 max-h-72 w-full rounded-xl object-contain"/>}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {question.options.map((option, optionIndex) => {
          const selected = answers[index] === option
          const showState = Boolean(result)
          const isCorrectOption = option === question.correct
          const stateClass = showState
            ? isCorrectOption ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : selected ? 'border-red-400 bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300' : 'border-slate-200 dark:border-slate-700'
            : selected ? 'border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-500/10 dark:text-blue-200' : 'border-slate-200 dark:border-slate-700'
          return <button key={`${option}-${optionIndex}`} disabled={showState} onClick={() => setAnswers({ ...answers, [index]: option })} className={`rounded-xl border p-3 text-left text-sm ${stateClass}`}>{String.fromCharCode(65 + optionIndex)}. {option}</button>
        })}
      </div>
      {result && question.explanation && <div className="mt-3 rounded-xl bg-blue-50 p-4 text-sm leading-6 dark:bg-blue-500/10"><b className="text-blue-700 dark:text-blue-300">{t('mistakes.explanation')}</b><p className="mt-1 text-slate-600 dark:text-slate-300">{question.explanation}</p></div>}
    </article>)}

    <div className="flex justify-end">
      {result
        ? <div className="card-panel flex items-center gap-5 p-5">
          <div><p className="text-sm text-slate-500">{t('mistakes.drill.resultTitle')}</p><b className="text-2xl">{t('mistakes.drill.resultText', { correct: result.correct, total: result.total })}</b>{result.correct > 0 && <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-600"><AlertCircle className="h-3.5 w-3.5"/>{t('mistakes.drill.learnedNote')}</p>}</div>
          <button onClick={retry} className="btn-primary"><HiRefresh/> {t('mistakes.drill.retry')}</button>
        </div>
        : <button disabled={Object.keys(answers).length < questions.length} onClick={submit} className="btn-primary disabled:opacity-40">{t('mistakes.drill.finish')}</button>}
    </div>
  </div>
}
