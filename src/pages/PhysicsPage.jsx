import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiBookOpen, HiCube } from 'react-icons/hi'
import { findKonspektCourse, localize } from '../data/konspekt'
import { HistoryProgram } from './HistoryGradePage'

const GRADES = ['6', '7', '8', '9', '10', '11']
// Bir sinfga bitta konspekt kursi bo'lgan fanlar (fizika, biologiya, kimyo, huquq). Tailwind klasslari to'liq yozilgan — purge ularni topishi uchun.
const SUBJECTS = {
  fizika: { path: '/subjects/fizika', i18n: 'physics', count: 'chapters', hero: 'bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,.15),transparent_35%)]', accent: 'text-sky-600', countColor: 'text-sky-500', icon: 'bg-sky-100 text-sky-600 dark:bg-sky-500/10', hover: 'hover:border-sky-300', lab: '/subjects/fizika/laboratoriya', labI18n: 'fizlab', labIcon: 'from-sky-500 to-blue-600' },
  biologiya: { path: '/subjects/biologiya', i18n: 'biology', count: 'topics', hero: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,.15),transparent_35%)]', accent: 'text-emerald-600', countColor: 'text-emerald-500', icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10', hover: 'hover:border-emerald-300', lab: '/subjects/biologiya/laboratoriya', labI18n: 'biolab', labIcon: 'from-emerald-500 to-teal-600' },
  kimyo: { path: '/subjects/kimyo', i18n: 'chemistry', count: 'topics', hero: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,.15),transparent_35%)]', accent: 'text-emerald-600', countColor: 'text-emerald-500', icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10', hover: 'hover:border-emerald-300', lab: '/subjects/kimyo/laboratoriya', labI18n: 'lab', labIcon: 'from-emerald-500 to-teal-600' },
  huquq: { path: '/subjects/huquq', i18n: 'law', count: 'topics', hero: 'bg-[radial-gradient(circle_at_top_right,rgba(217,119,6,.15),transparent_35%)]', accent: 'text-amber-700 dark:text-amber-400', countColor: 'text-amber-600', icon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10', hover: 'hover:border-amber-300' },
}

function KonspektGradesPage({ subject }) {
  const { t, i18n } = useTranslation()
  const grid = useRef(null)
  const ui = SUBJECTS[subject]
  // Kursi hali qo'shilmagan sinflar ko'rsatilmaydi.
  const courses = GRADES.map(grade => findKonspektCourse(grade, null, subject)).filter(Boolean)
  useEffect(() => { const context = gsap.context(() => gsap.fromTo('[data-grade]', { opacity: 0, y: 22 }, { opacity: 1, y: 0, stagger: .08, duration: .5 }), grid); return () => context.revert() }, [])
  return <div className="space-y-7">
    <Link to="/subjects" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('konspekt.backToSubjects')}</Link>
    <section className={`hero-panel ${ui.hero}`}><p className={`eyebrow ${ui.accent}`}>{t(`${ui.i18n}.subject`)}</p><h1 className="page-title">{t('konspekt.chooseGrade')}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t(`${ui.i18n}.gradesInfo`)}</p></section>
    <section ref={grid} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{ui.lab && <Link data-grade to={ui.lab} className={`group card-panel p-6 transition hover:-translate-y-1 ${ui.hover} hover:shadow-xl`}>
        <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${ui.labIcon} text-white`}><HiCube className="h-6 w-6"/></span>
        <p className={`mt-5 text-xs font-bold uppercase tracking-widest ${ui.countColor}`}>{t(`${ui.labI18n}.labCount`)}</p>
        <h2 className="mt-2 text-2xl font-black">{t(`${ui.labI18n}.labCard`)}</h2>
        <p className="mt-2 min-h-10 text-sm text-slate-500">{t(`${ui.labI18n}.labCardText`)}</p>
        <div className={`mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold ${ui.accent} dark:border-slate-800`}>{t(`${ui.labI18n}.enter`)} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
      </Link>}{courses.map(course => {
      const entry = localize(course, i18n.language)
      return <Link data-grade key={entry.grade} to={`${ui.path}/grade/${entry.grade}`} className={`group card-panel p-6 transition hover:-translate-y-1 ${ui.hover} hover:shadow-xl`}>
        <span className={`grid h-12 w-12 place-items-center rounded-2xl ${ui.icon}`}><HiBookOpen className="h-6 w-6"/></span>
        <p className={`mt-5 text-xs font-bold uppercase tracking-widest ${ui.countColor}`}>{t(`${ui.i18n}.${ui.count}`, { count: entry.course.topics.length })}</p>
        <h2 className="mt-2 text-2xl font-black">{t('konspekt.grade', { grade: entry.grade })}</h2>
        <p className="mt-2 min-h-10 text-sm text-slate-500">{entry.period}</p>
        <div className={`mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold ${ui.accent} dark:border-slate-800`}>{t('konspekt.openLessons')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
      </Link>
    })}</section>
  </div>
}

function KonspektGradePage({ subject }) {
  const { t } = useTranslation()
  const { gradeId } = useParams()
  const ui = SUBJECTS[subject]
  const entry = findKonspektCourse(gradeId, null, subject)
  if (!entry) return <Navigate to={ui.path} replace/>
  return <HistoryProgram key={entry.key} grade={gradeId} entry={entry} backTo={ui.path} eyebrow={t(`${ui.i18n}.gradeEyebrow`, { grade: gradeId })}/>
}

export const PhysicsGradesPage = () => <KonspektGradesPage subject="fizika"/>
export const PhysicsGradePage = () => <KonspektGradePage subject="fizika"/>
export const BiologyGradesPage = () => <KonspektGradesPage subject="biologiya"/>
export const BiologyGradePage = () => <KonspektGradePage subject="biologiya"/>
export const ChemistryGradesPage = () => <KonspektGradesPage subject="kimyo"/>
export const ChemistryGradePage = () => <KonspektGradePage subject="kimyo"/>
export const LawGradesPage = () => <KonspektGradesPage subject="huquq"/>
export const LawGradePage = () => <KonspektGradePage subject="huquq"/>
