import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiCheck, HiLockClosed } from 'react-icons/hi'
import { ProLock } from '../components/ProLock'
import { canOpenEnglishUnit, ENGLISH_FREE_LEVEL } from '../config/planLimits'
import { mountSection } from '../english/book'
import { ENGLISH_PATH, ENGLISH_PASS, LEVELS, photoOf, SECTIONS, unitProgress, unitsOf, unitUrl } from '../english/levels'
import { unitKey, useEnglishStore } from '../store/useEnglishStore'
import { useUserStore } from '../store/useUserStore'
import { fetchJson } from '../utils/fetchJson'
import { getAccess } from '../utils/premium'
import '../english/book.css'

const TONES = ['bg-[#c4f0dc]', 'bg-[#c9e6ff]', 'bg-[#fdee9c]', 'bg-[#ffd6c2]', 'bg-[#dfd6ff]', 'bg-[#ffd3e4]']
const tone = unit => TONES[(unit - 1) % TONES.length]
const cover = (level, unit) => `/english/img/${level}-${unit}.webp`
const postJson = (url, body) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })

function UnitCard({ level, unit, locked, progress }) {
  const { t } = useTranslation()
  return <Link to={unitUrl(level, unit.n)} className="group block rounded-3xl outline-offset-4">
    <span className={`relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl p-3 ${tone(unit.n)}`}>
      <img src={cover(level, unit.n)} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain transition duration-300 motion-safe:group-hover:scale-105"/>
      {locked && <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-white text-orange-600"><HiLockClosed aria-label={t('english.locked')} className="h-5 w-5"/></span>}
      {progress === 100 && <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-white"><HiCheck aria-label={t('english.finished')} className="h-5 w-5"/></span>}
    </span>
    <h3 className="mt-3 font-bold leading-snug sm:text-lg">{unit.n}. {unit.title}</h3>
    <p className="mt-1 text-sm leading-snug text-slate-500 dark:text-slate-400">{unit.sub}</p>
    {progress > 0 && <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={unit.title} className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }}/></div>}
  </Link>
}

/** Darajalar va unitlar ro'yxati. */
export function EnglishPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const units = useEnglishStore(state => state.units)
  const access = getAccess(useUserStore(state => state.profile))
  const progress = (level, unit) => unitProgress(units[unitKey(level, unit)])
  // Oxirgi boshlangan daraja ochiq turadi.
  const started = LEVELS.filter(level => unitsOf(level).some(unit => progress(level, unit.n) > 0)).at(-1)
  const level = LEVELS.includes(params.get('daraja')) ? params.get('daraja') : started || LEVELS[0]
  const next = unitsOf(level).find(unit => progress(level, unit.n) < 100) || unitsOf(level)[0]

  return <div className="space-y-7">
    <Link to="/subjects" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('konspekt.backToSubjects')}</Link>
    <section className="hero-panel grid items-center gap-5 overflow-hidden sm:grid-cols-[1fr_auto]">
      <div>
        <h1 className="page-title">{t('english.title')}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('english.info')}</p>
        <Link to={unitUrl(level, next.n)} className="btn-primary mt-5 bg-emerald-700 hover:bg-emerald-800">{t(started ? 'english.continue' : 'english.start')}: {next.title} <HiArrowRight/></Link>
      </div>
      <div aria-hidden="true" className="hidden gap-3 sm:flex">{[['a1', 5], ['b2', 4], ['c1', 5]].map(([id, n], index) => <span key={id} className={`grid h-32 w-28 place-items-center rounded-3xl p-2 lg:w-36 ${TONES[index * 2 + 1]}`}><img src={cover(id, n)} alt="" className="max-h-full w-full object-contain"/></span>)}</div>
    </section>

    <div role="group" aria-label={t('english.levels')} className="flex flex-wrap gap-2">{LEVELS.map(id => <button key={id} type="button" aria-pressed={id === level} onClick={() => setParams({ daraja: id }, { replace: true, preventScrollReset: true })}
      className={`min-h-11 rounded-xl px-4 text-sm font-bold transition ${id === level ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-white hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900'}`}>{t(`english.short.${id}`)}</button>)}</div>

    <section>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-black">{t(`english.names.${level}`)}</h2>
        <span className={`rounded-lg px-3 py-1 text-sm font-bold ${level === ENGLISH_FREE_LEVEL ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'}`}>{level === ENGLISH_FREE_LEVEL ? t('english.free') : 'Pro'}</span>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t(`english.about.${level}`)}{level !== ENGLISH_FREE_LEVEL && !access.pro && ` ${t('english.firstOpen')}`}</p>
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-3 xl:grid-cols-4">{unitsOf(level).map(unit => <UnitCard key={unit.n} level={level} unit={unit} progress={progress(level, unit.n)} locked={!canOpenEnglishUnit(access, level, unit.n)}/>)}</div>
    </section>
    <p className="text-xs leading-5 text-slate-500">{t('english.credits')}</p>
  </div>
}

// Bitta bo'lim: mashqlar va audio oddiy DOM'da ishlaydi (src/english/book.js), React uni faqat joylaydi.
function UnitSection({ level, unit, section, map, onNext }) {
  const host = useRef(null)
  const readUnit = useEnglishStore(state => state.readUnit)
  const patchUnit = useEnglishStore(state => state.patchUnit)
  const applyReward = useUserStore(state => state.applyServerReward)
  useEffect(() => {
    const key = unitKey(level, unit.n)
    return mountSection(host.current, {
      level, unit: structuredClone(unit), section, map, nextUnit: onNext, photo: photoOf(level, unit.n),
      state: structuredClone(readUnit(key)),
      save: state => patchUnit(key, () => structuredClone(state)),
      gradeTest: answers => postJson('/api/english/test', { level, unit: unit.n, answers }).then(result => { if (result.xpAwarded) applyReward(result); return result }),
      checkWriting: text => postJson('/api/english/writing', { level, unit: unit.n, text }).then(result => result.text),
    })
  }, [level, unit, section, map, onNext, readUnit, patchUnit, applyReward])
  return <div ref={host} className="en"/>
}

/** Bitta unit: sarlavha, 7 ta bo'lim va tanlangan bo'lim. */
export function EnglishUnitPage() {
  const { level, unit } = useParams()
  return unitsOf(level).some(item => String(item.n) === unit) ? <UnitView key={`${level}-${unit}`} level={level} n={Number(unit)}/> : <Navigate to={ENGLISH_PATH} replace/>
}

function UnitView({ level, n }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [data, setData] = useState(null)
  const [map, setMap] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const state = useEnglishStore(store => store.units[unitKey(level, n)])
  const tabs = useRef(null)
  const meta = unitsOf(level).find(item => item.n === n)
  const section = SECTIONS.includes(params.get('bolim')) ? params.get('bolim') : SECTIONS[0]
  const needsMap = level === 'a1' && n === 1
  const hasNext = unitsOf(level).some(item => item.n === n + 1)
  const [onNext] = useState(() => (hasNext ? () => navigate(unitUrl(level, n + 1)) : null))

  useEffect(() => {
    let alive = true
    Promise.all([fetchJson(`/api/english/unit?level=${level}&unit=${n}`, { headers: { Accept: 'application/json' }, cache: 'no-store' }), needsMap ? fetchJson('/english/map.json') : null])
      .then(([unit, world]) => { if (alive) { setMap(world); setData(unit); setError('') } })
      .catch(reason => { if (alive) setError(reason.message) })
    return () => { alive = false }
  }, [level, n, needsMap, attempt])
  // Tanlangan bo'lim tugmasi telefonda ham ko'rinib turadi.
  useEffect(() => { const tab = tabs.current?.querySelector('[aria-current]'); if (tab) tabs.current.scrollLeft = tab.offsetLeft - 60 }, [section])

  const nextSection = SECTIONS[SECTIONS.indexOf(section) + 1]
  const isDone = id => (id === 'test' ? (state?.test || 0) >= ENGLISH_PASS : Boolean(state?.done?.[id]))
  return <div className="space-y-5">
    <Link to={`${ENGLISH_PATH}?daraja=${level}`} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('english.allUnits')}</Link>
    <section className={`grid grid-cols-[1fr_auto] items-center gap-3 rounded-3xl px-5 py-4 text-[#12302a] sm:px-8 ${tone(n)}`}>
      <div><p className="text-sm font-bold">{t(`english.names.${level}`)}</p><h1 className="mt-1 text-2xl font-black leading-tight sm:text-4xl">{n}. {meta.title}</h1><p className="mt-2 text-sm sm:text-base">{meta.sub}</p></div>
      <img src={cover(level, n)} alt="" className="h-24 w-28 object-contain sm:h-44 sm:w-64"/>
    </section>
    {error === 'pro_required' ? <section className="card-panel px-5"><ProLock text={t('english.lockedText')} title={`${t(`english.names.${level}`)}, ${n}. ${meta.title}`}/></section> : error ? <section className="hero-panel"><p role="alert" className="text-sm font-semibold text-rose-600">{t('english.loadError')}</p><button type="button" onClick={() => { setError(''); setAttempt(value => value + 1) }} className="btn-secondary mt-4">{t('english.retry')}</button></section> : <>
      <nav ref={tabs} aria-label={t('english.sections')} className="en-tabs relative flex gap-1 overflow-x-auto rounded-2xl border border-slate-200/70 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">{SECTIONS.map(id => <Link key={id} to={unitUrl(level, n, id)} replace aria-current={id === section ? 'page' : undefined}
        className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition ${id === section ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>{t(`english.tabs.${id}`)}{isDone(id) && <HiCheck aria-label={t('english.finished')} className="h-4 w-4"/>}</Link>)}</nav>
      <section className="card-panel p-4 sm:p-7">{data ? <UnitSection level={level} unit={data} section={section} map={map} onNext={onNext}/> : <p className="py-16 text-center text-sm font-semibold text-slate-500">{t('ui.loading')}</p>}</section>
      {data && nextSection && <div className="flex justify-end"><Link to={unitUrl(level, n, nextSection)} replace className="btn-primary bg-emerald-700 hover:bg-emerald-800" onClick={() => tabs.current?.scrollIntoView({ block: 'start' })}>{t(`english.tabs.${nextSection}`)} <HiArrowRight/></Link></div>}
    </>}
  </div>
}
