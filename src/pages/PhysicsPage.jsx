import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiBookOpen } from 'react-icons/hi'
import { findKonspektCourse, localize } from '../data/konspekt'
import { HistoryProgram } from './HistoryGradePage'

const PHYSICS_PATH = '/subjects/fizika'
const GRADES = ['6', '7', '8', '9', '10', '11']

export function PhysicsGradesPage() {
  const { t, i18n } = useTranslation()
  const grid = useRef(null)
  useEffect(() => { const context = gsap.context(() => gsap.fromTo('[data-grade]', { opacity: 0, y: 22 }, { opacity: 1, y: 0, stagger: .08, duration: .5 }), grid); return () => context.revert() }, [])
  return <div className="space-y-7">
    <Link to="/subjects" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('konspekt.backToSubjects')}</Link>
    <section className="hero-panel bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,.15),transparent_35%)]"><p className="eyebrow text-sky-600">{t('physics.subject')}</p><h1 className="page-title">{t('konspekt.chooseGrade')}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('physics.gradesInfo')}</p></section>
    <section ref={grid} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{GRADES.map(grade => {
      const entry = localize(findKonspektCourse(grade, null, 'fizika'), i18n.language)
      return <Link data-grade key={grade} to={`${PHYSICS_PATH}/grade/${grade}`} className="group card-panel p-6 transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-500/10"><HiBookOpen className="h-6 w-6"/></span>
        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-sky-500">{t('physics.chapters', { count: entry.course.topics.length })}</p>
        <h2 className="mt-2 text-2xl font-black">{t('konspekt.grade', { grade })}</h2>
        <p className="mt-2 min-h-10 text-sm text-slate-500">{entry.period}</p>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold text-sky-600 dark:border-slate-800">{t('konspekt.openLessons')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
      </Link>
    })}</section>
  </div>
}

export function PhysicsGradePage() {
  const { t } = useTranslation()
  const { gradeId } = useParams()
  const entry = findKonspektCourse(gradeId, null, 'fizika')
  if (!entry) return <Navigate to={PHYSICS_PATH} replace/>
  return <HistoryProgram key={entry.key} grade={gradeId} entry={entry} backTo={PHYSICS_PATH} eyebrow={t('physics.gradeEyebrow', { grade: gradeId })}/>
}
