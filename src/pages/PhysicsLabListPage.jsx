import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiBeaker, HiCog, HiLightningBolt } from 'react-icons/hi'
import { LabCardLink, LabQuota } from '../components/LabQuota'
import { fetchJson } from '../utils/fetchJson'

// 3D sahna bu sahifada yuklanmaydi: mavzu tanlangandagina laboratoriya ochiladi.
export const FIZLAB_PATH = '/subjects/fizika/laboratoriya'

const ICONS = { circuit: HiLightningBolt, exp: HiBeaker, device: HiCog }

function Stars({ n }) {
  return <span className="text-sm tracking-wider" aria-label={`${n}/3`}><span className="text-amber-400">{'★'.repeat(n)}</span><span className="text-slate-300 dark:text-slate-600">{'★'.repeat(3 - n)}</span></span>
}

function TypeIcon({ type }) {
  const Icon = ICONS[type] || HiBeaker
  return <Icon className="h-6 w-6" />
}

export function PhysicsLabListPage() {
  const { t } = useTranslation()
  const grid = useRef(null)
  const [catalog, setCatalog] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [results, setResults] = useState({})

  useEffect(() => {
    let alive = true
    fetchJson('/api/fizlab/list', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then((data) => { if (alive) setCatalog(data) })
      .catch((error) => { if (alive) setLoadError(error.message) })
    fetchJson('/api/fizlab/attempts', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then((data) => { if (alive) setResults(Object.fromEntries(data.results.map((r) => [r.topicId, r]))) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  // Mavzular sinflar bo'yicha guruhlanadi (katalogdagi tartib saqlanadi).
  const grades = useMemo(() => {
    const map = new Map()
    for (const topic of catalog?.topics || []) map.set(topic.gradeLabel, [...(map.get(topic.gradeLabel) || []), topic])
    return [...map.entries()]
  }, [catalog])

  useEffect(() => {
    if (!catalog) return undefined
    const context = gsap.context(() => gsap.fromTo('[data-topic]', { opacity: 0, y: 22 }, { opacity: 1, y: 0, stagger: .04, duration: .45 }), grid)
    return () => context.revert()
  }, [catalog])

  const card = 'group card-panel flex flex-col p-5 transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl'
  return <div className="space-y-7">
    <Link to="/subjects/fizika" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft /> {t('fizlab.backToFiz')}</Link>
    <section className="hero-panel bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,.15),transparent_35%)]">
      <p className="eyebrow">{t('fizlab.eyebrow')}</p>
      <h1 className="page-title">{t('fizlab.title')}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('fizlab.listInfo')}</p>
    </section>
    {loadError ? <p className="hero-panel text-sm text-rose-600">{loadError === 'subscription_required' ? t('fizlab.locked') : t('fizlab.loadError')}</p>
      : !catalog ? <p className="text-sm font-bold text-slate-500">{t('fizlab.loading')}</p>
      : <div ref={grid} className="space-y-7">
        {grades.map(([grade, list], index) => <section key={grade} aria-labelledby={`fizlab-grade-${index}`}>
          <h2 id={`fizlab-grade-${index}`} className="text-lg font-bold">{grade} <span className="text-sm font-semibold text-slate-500">· {t('fizlab.count', { count: list.length })}</span></h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((topic) => <LabCardLink key={topic.id} quota={topic.quota} to={`${FIZLAB_PATH}/${topic.id}`} className={card}>
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-500/10"><TypeIcon type={topic.type} /></span>
                {!topic.free && <Stars n={results[topic.id]?.bestStars || 0} />}
              </div>
              <h3 className="mt-4 text-xl font-black leading-tight">{topic.title}</h3>
              <p className="mt-2 flex-1 text-sm text-slate-500 dark:text-slate-400">{topic.desc}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-bold text-sky-600 dark:border-slate-800">{t('fizlab.startTopic')} <span className="flex items-center gap-2"><LabQuota quota={topic.quota} /><HiArrowRight className="transition group-hover:translate-x-1" /></span></div>
            </LabCardLink>)}
          </div>
        </section>)}
      </div>}
  </div>
}
