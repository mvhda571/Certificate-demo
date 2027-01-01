import { useState } from 'react'
import { AlertCircle, BarChart3, BookOpenCheck, Clock as Clock3, Target } from '../components/AppIcons'
import { examMood } from '../components/nishon/examMood'
import { MyNishon } from '../components/nishon/MyNishon'
import { SubjectProgressCharts } from '../components/SubjectProgressCharts'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { attemptDate, useTestStore } from '../store/useTestStore'
import { estimateGrade, forecastBySubject, isLevelTest, splitAttempts, testTitle } from '../utils/examResult'
import { subjectOf } from '../utils/testSubject'
import { syncNow, useCloudStatus } from '../utils/cloudState'
import { GlideGroup } from '../components/GlideGroup'
import { ContentStatus } from '../components/ContentStatus'
import { isSkipped } from '../utils/skipped'
import { useUserStore } from '../store/useUserStore'
import { formatLocalizedDate } from '../utils/format'
import { useLearningStore } from '../store/useLearningStore'
import { MathText } from '../components/MathText'

export function ResultsPage() {
  const { t, i18n } = useTranslation()
  const attempts = useTestStore(state => state.attempts)
  const syncFailed = useCloudStatus(state => state.failed)
  const completed = useLearningStore(state => state.completed)
  const points = useUserStore(state => state.points)
  const forecasts = forecastBySubject(attempts)
  const { topics, exams } = splitAttempts(attempts)
  const lessonCount = Object.keys(completed).length
  const locale = i18n.language === 'ru' ? 'ru-RU' : i18n.language === 'en' ? 'en-US' : 'uz-UZ'
  const cards = [[BarChart3,t('resultsPage.testCount'),attempts.length],[BookOpenCheck,t('resultsPage.completedLessons'),lessonCount],[Target,t('resultsPage.totalXp'),points]]
  return <div className="space-y-6">
    <section className="hero-panel"><h1 className="page-title mt-0">{t('myResults')}</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-300">{t('resultsPage.intro')}</p></section>
    {syncFailed && <section className="card-panel p-5"><ContentStatus error="sync" text={t('resultsPage.syncError')} retry={syncNow} className=""/></section>}
    <SubjectForecasts rows={forecasts} t={t}/>
    <div className="grid grid-cols-3 gap-3 sm:gap-4">{cards.map(([Icon,label,value])=><div key={label} className="card-panel min-w-0 p-4 sm:p-5"><Icon className="h-5 w-5 text-blue-600"/><p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-300 sm:mt-5 sm:text-sm">{label}</p><p className="mt-1 break-words text-2xl font-black sm:text-3xl">{value}</p></div>)}</div>
    <SubjectProgressCharts/>
    <AttemptSection kind="topics" attempts={topics} locale={locale} t={t}/>
    <AttemptSection kind="exams" attempts={exams} locale={locale} t={t}/>
  </div>
}

// Fanlar aralashtirilmaydi: tarix va matematika mock'lari alohida prognoz beradi.
function SubjectForecasts({ rows, t }) {
  // Sarlavhadagi Nishon umumiy darajani, har fandagisi o'sha fan prognozini ko'rsatadi.
  const average = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.percent, 0) / rows.length) : null
  return <section className="card-panel p-5 sm:p-6">
    <div className="flex items-center gap-4"><MyNishon mood={average === null ? 'oyla' : examMood(average)} className="h-24 w-auto shrink-0"/><div className="min-w-0"><h2 className="text-xl font-bold">{t('resultsPage.forecastTitle')}</h2><p className="mt-1 text-sm text-slate-500">{t('resultsPage.forecastHint')}</p></div></div>
    {rows.length
      ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map(row => <li key={row.subject} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"><div className="min-w-0">
        <p className="text-sm font-semibold">{t(`mock.subjects.${row.subject}`)}</p>
        <p className="mt-1 text-2xl font-black">{row.percent}% <span className={`text-base ${row.grade ? 'text-emerald-600' : 'text-slate-500'}`}>{row.grade || t('resultsPage.belowC')}</span></p>
        <p className="mt-1 text-xs text-slate-500">{t('resultsPage.mockBasis', { count: row.count })}</p>
      </div><MyNishon mood={examMood(row.percent)} className="h-20 w-auto shrink-0"/></li>)}</ul>
      : <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60">{t('resultsPage.noMocks')} <Link to="/tests" className="font-bold text-emerald-600 underline">{t('resultsPage.startTest')}</Link></p>}
  </section>
}

function AttemptSection({ kind, attempts, locale, t }) {
  const [subject, setSubject] = useState('all')
  const counts = attempts.reduce((map, item) => ({ ...map, [subjectOf(item.testId)]: (map[subjectOf(item.testId)] || 0) + 1 }), {})
  const active = counts[subject] ? subject : 'all'
  const visible = active === 'all' ? attempts : attempts.filter(item => subjectOf(item.testId) === active)
  return <section className="card-panel overflow-hidden">
    <div className="border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">
      <h2 className="text-xl font-bold">{t(`resultsPage.${kind}.title`)} <span className="text-slate-400">· {attempts.length}</span></h2><p className="mt-1 text-sm text-slate-500">{t('resultsPage.historyHint')}</p>
      {attempts.length > 0 && <GlideGroup active={active} pill="rounded-xl bg-emerald-700" className="mt-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">{['all', ...Object.keys(counts)].map(key => <button key={key} type="button" aria-pressed={active === key} data-on={active === key ? '' : undefined} onClick={() => setSubject(key)} className={`relative min-h-10 shrink-0 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition-colors ${active === key ? 'text-white' : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'}`}>{key === 'all' ? t('mistakes.all') : t(`mistakes.subjects.${key}`)} · {key === 'all' ? attempts.length : counts[key]}</button>)}</GlideGroup>}
    </div>
    {attempts.length
      ? <div className="divide-y divide-slate-100 dark:divide-slate-800">{visible.map(attempt => <AttemptHistory key={attempt.id} attempt={attempt} locale={locale} t={t}/>)}</div>
      : <div className="p-8 text-center sm:p-12"><BookOpenCheck className="mx-auto h-10 w-10 text-slate-300"/><h3 className="mt-4 font-bold">{t(`resultsPage.${kind}.empty`)}</h3><p className="mt-2 text-sm text-slate-500">{t(`resultsPage.${kind}.emptyHint`)}</p><Link to={kind === 'exams' ? '/tests' : '/subjects'} className="btn-primary mt-5">{t(`resultsPage.${kind}.action`)}</Link></div>}
  </section>
}

function AttemptHistory({ attempt, locale, t }) {
  const [open, setOpen] = useState(false)
  const errors = (attempt.errors || []).filter(item => !isSkipped(item))
  const skipped = (attempt.errors || []).length - errors.length
  const level = isLevelTest(attempt)
  return <article>
    <button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <div><p className="font-semibold">{testTitle(t, attempt)}{level && <span className="ml-2 pill inline-block whitespace-nowrap bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">{t('resultsPage.levelBadge')}</span>}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Clock3 className="h-3 w-3"/>{formatLocalizedDate(attemptDate(attempt), locale)} · {t('resultsPage.mistakeCount',{count:errors.length})}{skipped > 0 && ` · ${t('resultsPage.skippedCount',{count:skipped})}`}</p></div>
      <div className="flex items-center gap-3"><div className="text-right"><b className="text-xl">{attempt.percent}%</b><span className="ml-3 pill bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10">{estimateGrade(attempt.percent) || t('resultsPage.belowC')}</span></div><span className={`text-xl transition ${open?'rotate-180':''}`}>⌄</span></div>
    </button>
    {open && <div className="border-t border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/30">{errors.length?<div className="space-y-3">{errors.map((error,index)=><ErrorAccordion key={error.id||`${attempt.id}-${index}`} error={error} index={index} t={t}/>)}</div>:<div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10">{t(skipped ? 'resultsPage.onlySkipped' : 'resultsPage.noMistakes')}</div>}</div>}
  </article>
}

function ErrorAccordion({ error, index, t }) {
  const [open, setOpen] = useState(false)
  const selected = error.selectedText ?? (error.selectedOption == null ? t('resultsPage.unanswered') : error.options?.[error.selectedOption])
  const correct = error.back || error.options?.[error.correctOption]
  return <article className="overflow-hidden rounded-2xl border border-red-200 bg-white dark:border-red-500/20 dark:bg-slate-900">
    <button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} className="flex w-full items-start justify-between gap-4 p-4 text-left">
      <div className="flex min-w-0 gap-3"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500"/><div><p className="text-xs font-bold uppercase tracking-wider text-red-500">{error.id || `${t('resultsPage.question')} ${index+1}`}</p><p className="mt-1 font-semibold leading-6"><MathText text={error.front || error.question || error.text}/></p></div></div><span className={`shrink-0 text-xl transition ${open?'rotate-180':''}`}>⌄</span>
    </button>
    {open && <div className="border-t border-red-100 p-4 dark:border-red-500/10">{error.questionImageUrl&&<img loading="lazy" src={error.questionImageUrl} alt={error.questionImageAlt||t('resultsPage.questionImage')} className="mb-4 max-h-80 w-full rounded-xl object-contain"/>}<dl className="grid gap-3 text-sm sm:grid-cols-2"><div className="rounded-xl bg-red-50 p-3 dark:bg-red-500/10"><dt className="font-bold text-red-600">{t('resultsPage.yourAnswer')}</dt><dd className="mt-1"><MathText text={selected||t('resultsPage.unanswered')}/></dd></div><div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10"><dt className="font-bold text-emerald-600">{t('resultsPage.correctAnswer')}</dt><dd className="mt-1"><MathText text={correct}/></dd></div></dl><div className="mt-3 rounded-xl bg-blue-50 p-4 text-sm leading-6 dark:bg-blue-500/10"><b className="text-blue-700 dark:text-blue-300">{t('resultsPage.analysis')}</b><p className="mt-1 text-slate-600 dark:text-slate-300"><MathText text={error.explanation||t('resultsPage.noAnalysis')}/></p></div></div>}
  </article>
}
