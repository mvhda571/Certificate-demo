import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiCheck, HiLockClosed, HiX } from 'react-icons/hi'
import { examMood } from '../components/nishon/examMood'
import { MyNishon } from '../components/nishon/MyNishon'
import { BlurImage } from '../components/BlurImage'
import { GlideGroup } from '../components/GlideGroup'
import { ProLock } from '../components/ProLock'
import { SkeletonCards } from '../components/Skeleton'
import { canOpenEnglishUnit, ENGLISH_FREE_LEVEL } from '../config/planLimits'
import { mountSection } from '../english/book'
import { QUIZ_SIZE, sectionXp } from '../english/grade'
import { earnedIn, ENGLISH_PATH, isSectionDone, LEVELS, photoOf, SECTIONS, unitProgress, unitsOf, unitUrl } from '../english/levels'
import { unitKey, useEnglishStore } from '../store/useEnglishStore'
import { useUserStore } from '../store/useUserStore'
import { fetchJson } from '../utils/fetchJson'
import { enterFullscreen, leaveFullscreen } from '../utils/fullscreen'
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
      <BlurImage src={cover(level, unit.n)} loading="lazy" className="h-full w-full object-contain transition duration-300 motion-safe:group-hover:scale-105"/>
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
        <Link to={unitUrl(level, next.n)} className="btn-primary mt-5">{t(started ? 'english.continue' : 'english.start')}: {next.title} <HiArrowRight/></Link>
      </div>
      <div aria-hidden="true" className="hidden gap-3 sm:flex">{[['a1', 5], ['b2', 4], ['c1', 5]].map(([id, n], index) => <span key={id} className={`grid h-32 w-28 place-items-center rounded-3xl p-2 lg:w-36 ${TONES[index * 2 + 1]}`}><img src={cover(id, n)} alt="" className="max-h-full w-full object-contain"/></span>)}</div>
    </section>

    <GlideGroup active={level} pill="rounded-xl bg-emerald-700" role="group" aria-label={t('english.levels')} className="flex w-full gap-1 rounded-2xl bg-slate-100 p-1 sm:w-fit dark:bg-slate-800/80">{LEVELS.map(id => <button key={id} type="button" aria-pressed={id === level} data-on={id === level ? '' : undefined} onClick={() => setParams({ daraja: id }, { replace: true, preventScrollReset: true })}
      className={`relative min-h-11 flex-1 rounded-xl px-2 text-sm font-bold transition-colors sm:px-5 ${id === level ? 'text-white' : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'}`}>{t(`english.short.${id}`)}</button>)}</GlideGroup>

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
function UnitSection({ level, unit, section, map, onFinish }) {
  const host = useRef(null)
  const readUnit = useEnglishStore(state => state.readUnit)
  const patchUnit = useEnglishStore(state => state.patchUnit)
  const applyReward = useUserStore(state => state.applyServerReward)
  useEffect(() => {
    const key = unitKey(level, unit.n)
    const send = (path, body) => postJson(`/api/english/${path}`, { level, unit: unit.n, ...body }).then(result => { if (result.xpAwarded) applyReward(result); return result })
    return mountSection(host.current, {
      level, unit: structuredClone(unit), section, map, onFinish, photo: photoOf(level, unit.n),
      state: structuredClone(readUnit(key)),
      save: state => patchUnit(key, () => structuredClone(state)),
      grade: (ex, answers, round) => send('section', { ex, answers, round }),
      checkWriting: text => send('writing', { text }),
    })
  }, [level, unit, section, map, onFinish, readUnit, patchUnit, applyReward])
  return <div ref={host} className="en"/>
}

// Bo'lim tugagach: nechta to'g'ri, qancha XP va keyingi qadam.
function FinishCard({ result, next, onNext, onStay }) {
  const { t } = useTranslation()
  const panel = useRef(null)
  const scored = result.total > 0
  const percent = scored ? Math.round((result.right / result.total) * 100) : 100
  useEffect(() => { panel.current?.focus() }, [])
  return <div className="fixed inset-0 z-10 grid place-items-center overflow-y-auto bg-slate-950/60 p-4">
    <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="en-finish" className="w-full max-w-md rounded-3xl bg-white p-6 text-center outline-none sm:p-8 dark:bg-slate-900">
      <MyNishon mood={examMood(percent)} className="mx-auto h-32 w-auto"/>
      <h2 id="en-finish" className="mt-3 text-2xl font-black">{t(percent >= 70 ? 'english.finish.good' : 'english.finish.again')}</h2>
      {scored && <p className="mt-2 text-slate-600 dark:text-slate-300">{t('english.finish.score', { right: result.right, total: result.total, percent })}</p>}
      <p className="mt-4 text-4xl font-black text-emerald-700 dark:text-emerald-400">+{result.xp} XP</p>
      {(result.limited || !result.xp) && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t(result.limited ? 'english.finish.limited' : 'english.finish.noNew')}</p>}
      <div className="mt-6 grid gap-2">
        <button type="button" onClick={onNext} className="btn-primary justify-center">{next} <HiArrowRight/></button>
        <button type="button" onClick={onStay} className="btn-secondary justify-center">{t(scored && percent < 100 ? 'english.finish.mistakes' : 'english.finish.stay')}</button>
      </div>
    </div>
  </div>
}

// Dars: saytning menyusi va sarlavhasi ustini to'liq yopadi. Brauzer to'liq ekranni bermasa ham (iPhone) oyna butun ekranda turadi.
function Lesson({ level, unit, section, map, onClose, onSection, onNextUnit }) {
  const { t } = useTranslation()
  const scroll = useRef(null)
  const title = useRef(null)
  const state = useEnglishStore(store => store.units[unitKey(level, unit.n)])
  const [result, setResult] = useState(null)
  const index = SECTIONS.indexOf(section)
  const next = SECTIONS[index + 1]
  // Har bo'lim tepadan boshlanadi.
  useEffect(() => { scroll.current.scrollTop = 0; title.current?.focus({ preventScroll: true }) }, [section])
  useEffect(() => {
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = before }
  }, [])
  const go = id => { setResult(null); onSection(id) }
  const forward = () => { setResult(null); if (next) onSection(next); else if (onNextUnit) onNextUnit(); else onClose() }
  const nextLabel = next ? t(`english.tabs.${next}`) : t(onNextUnit ? 'english.finish.nextUnit' : 'english.finish.toUnit')
  return createPortal(<div role="dialog" aria-modal="true" aria-label={`${unit.n}. ${unit.title}`} className="fixed inset-0 z-[1100] flex flex-col bg-white text-slate-950 dark:bg-slate-950 dark:text-slate-100">
    <div inert={Boolean(result)} className="flex min-h-0 flex-1 flex-col">
      <header className="shrink-0 border-b border-slate-200 px-3 pb-2 dark:border-slate-800 sm:px-6" style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top) + var(--tg-top, 0px))' }}>
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button type="button" onClick={onClose} aria-label={t('english.close')} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><HiX className="h-6 w-6"/></button>
          <h1 ref={title} tabIndex={-1} className="min-w-0 flex-1 truncate font-black outline-none sm:text-lg">{t(`english.tabs.${section}`)} <span className="font-medium text-slate-500 dark:text-slate-400">{unit.n}. {unit.title}</span></h1>
          <p className="shrink-0 text-sm font-bold text-emerald-700 dark:text-emerald-400">{earnedIn(state, section)} / {sectionXp(unit, section)} XP</p>
        </div>
        <nav aria-label={t('english.sections')} className="mx-auto mt-1 flex max-w-5xl gap-1.5">{SECTIONS.map(id => <button key={id} type="button" onClick={() => go(id)} aria-current={id === section ? 'step' : undefined} aria-label={`${t(`english.tabs.${id}`)}${isSectionDone(state, id) ? `, ${t('english.finished')}` : ''}`} title={t(`english.tabs.${id}`)}
          className="flex h-6 flex-1 items-center"><span className={`h-2 w-full rounded-full ${id === section ? 'bg-amber-400' : isSectionDone(state, id) ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-800'}`}/></button>)}</nav>
      </header>
      <div ref={scroll} data-lesson className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-9" style={{ paddingBottom: 'calc(2.5rem + env(safe-area-inset-bottom))' }}>
          <UnitSection level={level} unit={unit} section={section} map={map} onFinish={setResult}/>
          <div className="mt-10 flex justify-end"><button type="button" onClick={forward} className="btn-primary">{nextLabel} <HiArrowRight/></button></div>
        </div>
      </div>
    </div>
    {result && <FinishCard result={result} next={nextLabel} onNext={forward} onStay={() => setResult(null)}/>}
  </div>, document.body)
}

// Unit sahifasi: o'quvchi bo'limni tanlaydi, keyin dars to'liq ekranda ochiladi.
function SectionCards({ unit, state, onOpen }) {
  const { t } = useTranslation()
  const info = {
    words: t('english.cards.words', { words: unit.vocab.reduce((sum, group) => sum + group.w.length, 0), quiz: QUIZ_SIZE }),
    grammar: t('english.cards.grammar', { topics: unit.grammar.length, tasks: sectionXp(unit, 'grammar') / 10 }),
    speaking: t('english.cards.speaking'),
    writing: t('english.cards.writing'),
    reading: t('english.cards.reading', { tasks: unit.read.qs.length }),
    listening: t('english.cards.listening', { audio: unit.listen.length, tasks: sectionXp(unit, 'listening') / 10 }),
    test: t('english.cards.test', { tasks: unit.test.length }),
  }
  return <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{SECTIONS.map((id, index) => {
    const done = isSectionDone(state, id)
    return <li key={id} className={id === 'test' ? 'sm:col-span-2 xl:col-span-3' : ''}><button type="button" onClick={() => onOpen(id)} className="group flex h-full w-full items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500">
      <span className={`relative grid h-20 w-20 shrink-0 place-items-center rounded-xl ${TONES[index % TONES.length]}`}><img src={`/english/img/s-${id}.webp`} alt="" width="56" height="56" className="h-14 w-14 transition duration-300 motion-safe:group-hover:scale-110"/>
        {done && <span className="absolute -right-1.5 -top-1.5 grid h-7 w-7 place-items-center rounded-full bg-emerald-600 text-white"><HiCheck aria-label={t('english.finished')} className="h-4 w-4"/></span>}</span>
      <span className="min-w-0 flex-1"><strong className="block text-lg font-black leading-tight">{t(`english.tabs.${id}`)}</strong><span className="mt-1 block text-sm leading-snug text-slate-500 dark:text-slate-400">{info[id]}</span><span className="mt-1.5 block text-sm font-bold text-emerald-700 dark:text-emerald-400">{earnedIn(state, id)} / {sectionXp(unit, id)} XP</span></span>
      <HiArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-emerald-600"/>
    </button></li>
  })}</ol>
}

/** Bitta unit: sarlavha va 7 ta bo'lim; `?bolim=` bo'lsa shu bo'limning darsi. */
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
  const full = useRef(false)
  const state = useEnglishStore(store => store.units[unitKey(level, n)])
  const meta = unitsOf(level).find(item => item.n === n)
  const section = SECTIONS.includes(params.get('bolim')) ? params.get('bolim') : ''
  const needsMap = level === 'a1' && n === 1
  const hasNext = unitsOf(level).some(item => item.n === n + 1)

  useEffect(() => {
    let alive = true
    Promise.all([fetchJson(`/api/english/unit?level=${level}&unit=${n}`, { headers: { Accept: 'application/json' }, cache: 'no-store' }), needsMap ? fetchJson('/english/map.json') : null])
      .then(([unit, world]) => { if (alive) { setMap(world); setData(unit); setError('') } })
      .catch(reason => { if (alive) setError(reason.message) })
    return () => { alive = false }
  }, [level, n, needsMap, attempt])

  const exit = useCallback(() => { if (full.current) { full.current = false; leaveFullscreen() } }, [])
  // Yopish tugmasi, brauzerning «orqaga»si yoki boshqa sahifaga o'tish: hammasida to'liq ekrandan chiqiladi.
  useEffect(() => { if (!section) exit() }, [section, exit])
  useEffect(() => exit, [exit])
  // To'liq ekran faqat bosish paytida so'raladi: brauzer boshqa paytda ruxsat bermaydi.
  const open = id => { full.current = true; enterFullscreen(); navigate(unitUrl(level, n, id), { preventScrollReset: true }) }
  const total = data ? SECTIONS.reduce((sum, id) => sum + sectionXp(data, id), 0) : 0
  const earned = SECTIONS.reduce((sum, id) => sum + earnedIn(state, id), 0)
  const first = SECTIONS.find(id => !isSectionDone(state, id)) || SECTIONS[0]

  return <div className="space-y-5">
    <Link to={`${ENGLISH_PATH}?daraja=${level}`} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t('english.allUnits')}</Link>
    <section className={`grid grid-cols-[1fr_auto] items-center gap-3 rounded-3xl px-5 py-5 text-[#12302a] sm:px-8 ${tone(n)}`}>
      <div><p className="text-sm font-bold">{t(`english.names.${level}`)}</p><h1 className="mt-1 text-2xl font-black leading-tight sm:text-4xl">{n}. {meta.title}</h1><p className="mt-2 text-sm sm:text-base">{meta.sub}</p>
        {data && !error && <button type="button" onClick={() => open(first)} className="btn-primary mt-4">{t(unitProgress(state) ? 'english.continue' : 'english.start')}: {t(`english.tabs.${first}`)} <HiArrowRight/></button>}</div>
      <BlurImage src={cover(level, n)} className="h-24 w-28 object-contain sm:h-44 sm:w-64"/>
    </section>
    {error === 'pro_required' ? <section className="card-panel px-5"><ProLock text={t('english.lockedText')} title={`${t(`english.names.${level}`)}, ${n}. ${meta.title}`}/></section> : error ? <section className="hero-panel"><p role="alert" className="text-sm font-semibold text-rose-600">{t('english.loadError')}</p><button type="button" onClick={() => { setError(''); setAttempt(value => value + 1) }} className="btn-secondary mt-4">{t('english.retry')}</button></section> : !data ? <SkeletonCards/> : <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h2 className="text-xl font-black">{t('english.choose')}</h2><p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{t('english.unitXp', { earned, total })}</p></div>
      <SectionCards unit={data} state={state} onOpen={open}/>
      <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">{t('english.xpRule')}</p>
    </section>}
    {section && data && !error && <Lesson level={level} unit={data} section={section} map={map} onClose={() => navigate(unitUrl(level, n), { replace: true, preventScrollReset: true })} onSection={id => navigate(unitUrl(level, n, id), { replace: true, preventScrollReset: true })} onNextUnit={hasNext ? () => navigate(unitUrl(level, n + 1)) : null}/>}
  </div>
}
