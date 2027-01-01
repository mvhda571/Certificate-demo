import { Link, Navigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiBookOpen, HiCollection, HiLockClosed, HiPencilAlt } from 'react-icons/hi'
import { DavriyJadval } from '../components/DavriyJadval'
import { canOpenProTopic } from '../config/planLimits'
import { findKonspektCourse, isPro, konspektCourses, LAW_DIRECTIONS, localize } from '../data/konspekt'
import { useUserStore } from '../store/useUserStore'
import { getAccess } from '../utils/premium'
import { HistoryProgram } from './HistoryGradePage'

const PRO = Object.values(konspektCourses).filter(isPro)
const FANS = [...new Set(PRO.filter(entry => !entry.group).map(entry => entry.track))]
const KINDS = [['kitob', 'book', HiBookOpen], ['toplam', 'collection', HiCollection]]
const proCourse = (fan, kind) => findKonspektCourse(kind, fan, 'pro')
// Huquq: yo'nalish → kitob → mavzu. Bitta kitobli yo'nalishdan to'g'ridan-to'g'ri kitob ochiladi.
const lawBooks = direction => LAW_DIRECTIONS[direction].map(track => proCourse(track, 'kitob'))
const lawPath = direction => LAW_DIRECTIONS[direction].length === 1 ? `/pro/${LAW_DIRECTIONS[direction][0]}/kitob` : `/pro/huquq/${direction}`
// Butun kurs ochiqmi. Qulfli kursga ham kiriladi: 1-mavzusi hammaga ochiq, qolganini server yopadi.
const isOpen = (access, entry) => access.status === 'unknown' || canOpenProTopic(access, entry.key)
const cardClass = 'group card-panel p-4 transition sm:p-6 max-sm:grid max-sm:grid-cols-[3rem_1fr] max-sm:gap-x-4 max-sm:[&>*+*]:col-start-2 max-sm:[&>*+*]:mt-0 max-sm:[&>:first-child]:row-span-4 hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl'
const iconClass = 'grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-500/10'
const footClass = 'mt-5 hidden sm:flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold text-orange-600 dark:border-slate-800'

function Hero({ eyebrow, title, children }) {
  const { t } = useTranslation()
  const access = getAccess(useUserStore(state => state.profile))
  return <section className="hero-panel"><p className="eyebrow text-orange-600">{eyebrow}</p><h1 className="page-title">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{children}</p>
    {access.status !== 'unknown' && !access.pro && <p className="mt-4 text-sm font-semibold text-orange-700 dark:text-orange-300">{t('pro.freeNote')} <Link to="/subscription" className="underline">{t('pro.subscribe')}</Link></p>}
  </section>
}

export function ProSubjectsPage() {
  const { t } = useTranslation()
  const access = getAccess(useUserStore(state => state.profile))
  return <div className="space-y-7">
    <Hero eyebrow="Pro" title={t('pro.title')}>{t('pro.info')}</Hero>
    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{FANS.map(fan => <Link key={fan} to={`/pro/${fan}`} className={cardClass}>
      <span className={iconClass}><HiBookOpen className="h-6 w-6"/></span>
      <h2 className="mt-5 text-2xl font-black">{t(`pro.subjects.${fan}`)}</h2>
      <ul className="mt-2 space-y-1 text-sm text-slate-500">{KINDS.map(([kind, label]) => <li key={kind} className="flex items-center gap-1.5">{t(`pro.${label}`)}: {t('pro.topics', { count: proCourse(fan, kind).course.topics.length })}{!isOpen(access, proCourse(fan, kind)) && <HiLockClosed role="img" aria-label={t('limits.withPro')} className="text-orange-500"/>}</li>)}</ul>
      <div className={footClass}>{t('pro.open')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
    </Link>)}<Link to="/pro/huquq" className={cardClass}>
      <span className={iconClass}><HiBookOpen className="h-6 w-6"/></span>
      <h2 className="mt-5 text-2xl font-black">{t('pro.law')}</h2>
      <ul className="mt-2 space-y-1 text-sm text-slate-500">{Object.keys(LAW_DIRECTIONS).map(direction => <li key={direction} className="flex items-center gap-1.5">{t(`pro.lawDirections.${direction}`)}: {t('pro.books', { count: LAW_DIRECTIONS[direction].length })}{!lawBooks(direction).some(entry => isOpen(access, entry)) && <HiLockClosed role="img" aria-label={t('limits.withPro')} className="shrink-0 text-orange-500"/>}</li>)}</ul>
      <div className={footClass}>{t('pro.open')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
    </Link></section>
  </div>
}

export function ProLawPage() {
  const { t, i18n } = useTranslation()
  const { direction } = useParams()
  const access = getAccess(useUserStore(state => state.profile))
  if (direction && !Object.hasOwn(LAW_DIRECTIONS, direction)) return <Navigate to="/pro/huquq" replace/>
  return <div className="space-y-7">
    <Link to={direction ? '/pro/huquq' : '/pro'} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t(direction ? 'pro.backToLaw' : 'pro.back')}</Link>
    <Hero eyebrow={`${t('pro.title')}${direction ? ` · ${t('pro.law')}` : ''}`} title={direction ? t(`pro.lawDirections.${direction}`) : t('pro.law')}>{t(direction ? `pro.lawDirectionText.${direction}` : 'pro.lawInfo')}</Hero>
    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{direction ? lawBooks(direction).map(course => { const entry = localize(course, i18n.language); const open = isOpen(access, entry); return <Link key={entry.key} to={`/pro/${entry.track}/${entry.grade}`} className={cardClass}>
      <span className={iconClass}>{open ? <HiBookOpen className="h-6 w-6"/> : <HiLockClosed role="img" aria-label={t('limits.withPro')} className="h-6 w-6"/>}</span>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-orange-500">{t('pro.topics', { count: entry.course.topics.length })}</p>
      <h2 className="mt-2 text-2xl font-black">{entry.title}</h2>
      <p className="mt-2 min-h-10 text-sm text-slate-500">{entry.period}</p>
      <div className={footClass}>{t(open ? 'konspekt.openLessons' : 'limits.firstTopic')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
    </Link> }) : Object.keys(LAW_DIRECTIONS).map(key => <Link key={key} to={lawPath(key)} className={cardClass}>
      <span className={iconClass}><HiCollection className="h-6 w-6"/></span>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-orange-500">{t('pro.books', { count: LAW_DIRECTIONS[key].length })}</p>
      <h2 className="mt-2 text-2xl font-black">{t(`pro.lawDirections.${key}`)}</h2>
      <p className="mt-2 min-h-10 text-sm text-slate-500">{t(`pro.lawDirectionText.${key}`)}</p>
      <div className={footClass}>{t('pro.open')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
    </Link>)}</section>
  </div>
}

export function ProSubjectPage() {
  const { t } = useTranslation()
  const { fan } = useParams()
  const access = getAccess(useUserStore(state => state.profile))
  if (!FANS.includes(fan)) return <Navigate to="/pro" replace/>
  return <div className="space-y-7">
    <Link to="/pro" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('pro.back')}</Link>
    <Hero eyebrow={t('pro.title')} title={t(`pro.subjects.${fan}`)}/>
    <section className="grid gap-5 sm:grid-cols-2">{KINDS.map(([kind, label, Icon]) => { const open = isOpen(access, proCourse(fan, kind)); return <Link key={kind} to={`/pro/${fan}/${kind}`} className={cardClass}>
      <span className={iconClass}>{open ? <Icon className="h-6 w-6"/> : <HiLockClosed className="h-6 w-6"/>}</span>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-orange-500">{t('pro.topics', { count: proCourse(fan, kind).course.topics.length })}</p>
      <h2 className="mt-2 text-2xl font-black">{t(`pro.${label}`)}</h2>
      <p className="mt-2 min-h-10 text-sm text-slate-500">{t(`pro.${label}Text`)}</p>
      <div className={footClass}>{t(open ? 'konspekt.openLessons' : 'limits.firstTopic')} <HiArrowRight className="transition group-hover:translate-x-1"/></div>
    </Link> })}</section>
    {fan === 'kimyo' && <section className="card-panel p-5 sm:p-6"><h2 className="mb-4 text-xl font-black">{t('pro.periodicTable')}</h2><DavriyJadval/></section>}
  </div>
}

export function ProCoursePage() {
  const { t } = useTranslation()
  const { fan, kind } = useParams()
  const entry = proCourse(fan, kind)
  if (!entry) return <Navigate to={FANS.includes(fan) ? `/pro/${fan}` : '/pro'} replace/>
  const direction = entry.group && Object.keys(LAW_DIRECTIONS).find(key => LAW_DIRECTIONS[key].includes(fan))
  const backTo = !direction ? `/pro/${fan}` : LAW_DIRECTIONS[direction].length > 1 ? lawPath(direction) : '/pro/huquq'
  return <div className="space-y-6">
    {kind === 'toplam' && <section className="card-panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div className="max-w-2xl"><h2 className="text-xl font-black">{t('pro.practice.title')}</h2><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">{t('pro.practice.info')}</p></div>
      <Link to={`/pro/${fan}/mashq`} className="btn-primary bg-orange-700 hover:bg-orange-800"><HiPencilAlt/> {t('pro.practice.start')}</Link>
    </section>}
    <HistoryProgram key={entry.key} grade={kind} entry={entry} backTo={backTo} backLabel={t(direction ? 'pro.backToLaw' : 'pro.backToSubject')} eyebrow={`${t('pro.title')} · ${t(entry.group ? 'pro.law' : `pro.subjects.${fan}`)}`}/>
  </div>
}
