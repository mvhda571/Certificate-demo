import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiBeaker, HiSparkles } from 'react-icons/hi'
import { gradeLabel } from '../lab/grades'
import { LabCardLink, LabQuota } from '../components/LabQuota'
import { fetchJson } from '../utils/fetchJson'

// 3D sahna (three.js) bu sahifada yuklanmaydi: mavzu tanlangandagina laboratoriya ochiladi.
const LAB_PATH = '/subjects/kimyo/laboratoriya'

function Stars({ n }) {
  return <span className="text-sm tracking-wider" aria-label={`${n}/3`}><span className="text-amber-400">{'★'.repeat(n)}</span><span className="text-slate-300 dark:text-slate-600">{'★'.repeat(3 - n)}</span></span>
}

export function ChemistryLabListPage() {
  const { t } = useTranslation()
  const grid = useRef(null)
  const [catalog, setCatalog] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [results, setResults] = useState({})

  useEffect(() => {
    let alive = true
    fetchJson('/api/lab/list', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then((data) => { if (alive) setCatalog(data) })
      .catch((error) => { if (alive) setLoadError(error.message) })
    fetchJson('/api/lab/attempts', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then((data) => { if (alive) setResults(Object.fromEntries(data.results.map((r) => [r.experimentId, r]))) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  // Tajribalar sinflar bo'yicha guruhlanadi (katalogdagi tartib saqlanadi).
  const grades = useMemo(() => {
    const map = new Map()
    for (const e of catalog?.experiments || []) map.set(e.grade, [...(map.get(e.grade) || []), e])
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [catalog])

  useEffect(() => {
    if (!catalog) return undefined
    const context = gsap.context(() => gsap.fromTo('[data-topic]', { opacity: 0, y: 22 }, { opacity: 1, y: 0, stagger: .04, duration: .45 }), grid)
    return () => context.revert()
  }, [catalog])

  const card = 'group card-panel flex flex-col p-5 transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl'
  return <div className="space-y-7">
    <Link to="/subjects/kimyo" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft /> {t('lab.backToChem')}</Link>
    <section className="hero-panel bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,.15),transparent_35%)]">
      <p className="eyebrow">{t('lab.eyebrow')}</p>
      <h1 className="page-title">{t('lab.title')}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('lab.listInfo')}</p>
    </section>
    {loadError ? <p className="hero-panel text-sm text-rose-600">{loadError === 'subscription_required' ? t('lab.locked') : t('lab.loadError')}</p>
      : !catalog ? <p className="text-sm font-bold text-slate-500">{t('lab.loading')}</p>
      : <div ref={grid} className="space-y-7">
        {grades.map(([grade, list]) => <section key={grade} aria-labelledby={`lab-grade-${grade}`}>
          <h2 id={`lab-grade-${grade}`} className="text-lg font-bold">{gradeLabel(t, grade)}</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((e) => <LabCardLink key={e.id} quota={e.quota} to={`${LAB_PATH}/${e.id}`} className={card}>
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10"><HiBeaker className="h-6 w-6" /></span>
                <Stars n={results[e.id]?.bestStars || 0} />
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-widest text-emerald-500">{e.topic}</p>
              <h3 className="mt-1 text-xl font-black leading-tight">{e.title}</h3>
              <p className="mt-2 flex-1 text-sm text-slate-500 dark:text-slate-400">{e.eq}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-bold text-emerald-600 dark:border-slate-800">{t('lab.startTopic')} <span className="flex items-center gap-2"><LabQuota quota={e.quota} /><HiArrowRight className="transition group-hover:translate-x-1" /></span></div>
            </LabCardLink>)}
          </div>
        </section>)}
        <section aria-labelledby="lab-free">
          <h2 id="lab-free" className="text-lg font-bold">{t('lab.freeTitle')}</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <LabCardLink quota={catalog.free.quota} to={`${LAB_PATH}/erkin`} className={card}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white"><HiSparkles className="h-6 w-6" /></span>
              <h3 className="mt-4 text-xl font-black leading-tight">{t('lab.freeTitle')}</h3>
              <p className="mt-2 flex-1 text-sm text-slate-500 dark:text-slate-400">{t('lab.freeShort', { n: catalog.free.reagents })}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-bold text-emerald-600 dark:border-slate-800">{t('lab.startTopic')} <span className="flex items-center gap-2"><LabQuota quota={catalog.free.quota} /><HiArrowRight className="transition group-hover:translate-x-1" /></span></div>
            </LabCardLink>
          </div>
        </section>
      </div>}
  </div>
}
