import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiArrowRight, FiCalendar } from 'react-icons/fi'
import { MyNishon } from '../components/nishon/MyNishon'
import { SkeletonLines } from '../components/Skeleton'
import { StreakCard } from '../components/Sidebar'
import { useUserStore } from '../store/useUserStore'
import { loadChunk } from '../utils/loadChunk'

// Kurslar ro'yxati (mavzu nomlari) katta: bosh sahifa chizilgandan keyin alohida yuklanadi.
const plan = name => lazy(() => loadChunk(() => import('../components/StudyPlanCard')).then(module => ({ default: module[name] })))
const StudyPlanCard = plan('StudyPlanCard')
const NextLesson = plan('NextLesson')

function daysUntil(examDate) {
  if (!examDate) return null
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const target = new Date(`${examDate}T00:00:00`)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

function ExamCountdownCard() {
  const { t } = useTranslation()
  const examDate = useUserStore(state => state.profile.examDate)
  const days = daysUntil(examDate)
  if (!examDate) return <Link to="/profile" className="card-panel flex items-center gap-4 p-4 transition hover:border-blue-300 sm:p-5"><span className="icon-box bg-blue-50 text-blue-600 dark:bg-blue-500/10"><FiCalendar/></span><div className="min-w-0 flex-1"><h3 className="font-bold">{t('examCountdown')}</h3><p className="mt-1 text-sm text-slate-500">{t('examCountdownSet')}</p></div><FiArrowRight className="h-5 w-5 shrink-0 text-blue-500"/></Link>
  return <article className="card-panel flex items-center gap-4 p-4 sm:p-5"><span className="icon-box bg-blue-50 text-blue-600 dark:bg-blue-500/10"><FiCalendar/></span><div className="min-w-0 flex-1"><h3 className="font-bold">{t('examCountdown')}</h3><p className="mt-1 text-sm text-slate-500">{days > 0 ? t('examCountdownDays', { count: days }) : days === 0 ? t('examCountdownToday') : t('examCountdownPassed')}</p></div></article>
}

// Bitta asosiy tugma: reja bo'lsa keyingi darsning o'ziga, bo'lmasa fanlar ro'yxatiga.
function HeroAction({ row }) {
  const { t } = useTranslation()
  return <>
    <p className="mt-3 min-h-[3.25rem] max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">{row ? <>{t('home.next')}: <b className="font-semibold text-white">{t(`auth.onboarding.subjects.${row.subject}`)}. {row.topic.title}</b></> : t('todaySubject')}</p>
    <Link to={row ? row.to : '/subjects'} className="btn-primary mt-5 w-full bg-emerald-500 px-6 py-3.5 text-base text-[#020617] hover:bg-emerald-400 sm:w-auto">{t(row ? 'home.continue' : 'chooseSubject')} <FiArrowRight/></Link>
  </>
}

export function HomePage() {
  const { t } = useTranslation()
  const name = useUserStore(state => state.profile.name.split(' ')[0])
  return <div className="space-y-4 sm:space-y-6">
    <section className="snow-box relative flex items-center gap-6 overflow-hidden rounded-[28px] bg-slate-950 p-6 text-white sm:rounded-[32px] sm:p-10 lg:px-14">
      <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-emerald-500/25 blur-3xl"/>
      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-3"><h1 className="min-w-0 flex-1 text-3xl font-black leading-tight [overflow-wrap:anywhere] sm:text-5xl">{t('welcome',{name})}</h1><MyNishon className="h-24 w-auto shrink-0 sm:hidden"/></div>
        <Suspense fallback={<HeroAction/>}><NextLesson render={row => <HeroAction row={row}/>}/></Suspense>
      </div>
      <MyNishon className="relative hidden h-44 w-auto shrink-0 sm:block lg:h-60"/>
    </section>
    <Suspense fallback={<div className="card-panel p-6"><SkeletonLines/></div>}><StudyPlanCard/></Suspense>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"><StreakCard className="lg:hidden" /><ExamCountdownCard /></div>
  </div>
}
