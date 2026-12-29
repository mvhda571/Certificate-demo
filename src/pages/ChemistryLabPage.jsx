import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { HiArrowLeft, HiArrowRight, HiArrowsExpand, HiBeaker, HiCamera, HiClock, HiCollection, HiFire, HiLightningBolt, HiRefresh, HiVolumeOff, HiVolumeUp, HiX } from 'react-icons/hi'
import { evalCond, mistakeText, replay } from '../lab/engine'
import { LabScene, MAX_BOTTLES } from '../lab/LabScene'
import { gradeLabel } from '../lab/grades'
import { LabQuota } from '../components/LabQuota'
import { ProOffer } from '../components/ProOffer'
import { useLabOpen } from '../hooks/useLabOpen'
import { fetchJson } from '../utils/fetchJson'
import { inTelegram } from '../utils/fullscreen'
import '../lab/lab.css'

const FREE = 'free'
export const LAB_PATH = '/subjects/kimyo/laboratoriya'
export const FREE_SLUG = 'erkin'
const newClientId = () => `lab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const fullEl = () => document.fullscreenElement || document.webkitFullscreenElement || null
const FOUND_KEY = 'chem-lab-found'
const readFound = () => { try { const v = JSON.parse(localStorage.getItem(FOUND_KEY)); return Array.isArray(v) ? v : [] } catch { return [] } }
const fmt = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1))

function Stars({ n, size = 'text-base' }) {
  return <span className={`${size} tracking-wider`} aria-label={`${n}/3`}><span className="text-amber-400">{'★'.repeat(n)}</span><span className="text-slate-300 dark:text-slate-600">{'★'.repeat(3 - n)}</span></span>
}

function ReagentChip({ r, onTable, picked, onPick }) {
  const { t } = useTranslation()
  return <button type="button" onClick={onPick} aria-pressed={picked}
    className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${picked ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200' : onTable ? 'border-emerald-300 dark:border-emerald-700' : 'border-slate-200 hover:border-emerald-300 dark:border-slate-700'}`}>
    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: r.band }} />{r.f}<span className="hidden font-normal text-slate-500 sm:inline">{r.n}</span>
    {onTable && <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{picked ? t('lab.picked') : t('lab.onTable')}</span>}
  </button>
}

// Tajribadan oldingi taxmin: o'quvchi avval javob beradi, keyin tajribada tekshiradi. Bahoga ta'sir qilmaydi.
function Predict({ data }) {
  const { t } = useTranslation()
  const [pick, setPick] = useState(null)
  return <section className="lab-predict card-panel p-4 sm:p-5">
    <p className="eyebrow">{t('lab.predictTitle')}</p>
    <p className="mt-1 font-bold leading-snug sm:text-lg">{data.q}</p>
    <div className="mt-3 flex flex-wrap gap-2">{data.o.map((o, i) => <button key={o} type="button" disabled={pick != null} onClick={() => setPick(i)}
      className={`min-h-11 rounded-xl border px-4 py-2 text-left text-sm font-bold transition ${pick == null ? 'border-slate-200 hover:border-emerald-400 dark:border-slate-700' : i === data.a ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200' : i === pick ? 'border-rose-400 bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-200' : 'border-slate-200 opacity-60 dark:border-slate-700'}`}>{o}</button>)}</div>
    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">{pick == null ? t('lab.predictHint') : <><b className={pick === data.a ? 'text-emerald-600' : 'text-rose-600'}>{pick === data.a ? t('lab.predictRight') : t('lab.predictWrong')}</b> {data.e}</>}</p>
  </section>
}

// Har bir mavzu alohida ochiladi: manzil o'zgarsa sahifa (3D sahna ham) qaytadan yaratiladi.
export function ChemistryLabPage() {
  const { expId } = useParams()
  return <LabView key={expId} expId={expId} />
}

function LabView({ expId }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const mode = expId === FREE_SLUG ? FREE : expId
  const { data, error: loadError } = useLabOpen('lab', expId)
  const catalog = data?.catalog || null
  const close = useCallback(() => navigate(LAB_PATH), [navigate])
  const [webgl] = useState(() => { try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } })
  const [sceneFailed, setSceneFailed] = useState(false)
  const [guide, setGuide] = useState(true)
  const [freeVessel, setFreeVessel] = useState('probirka')
  const [freeReagents, setFreeReagents] = useState(['hcl', 'naoh', 'php', 'cuso4'])
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(null)
  const [log, setLog] = useState([])
  const [toast, setToast] = useState(null)
  const [snap, setSnap] = useState(null)
  const [heating, setHeating] = useState(false)
  const [drawer, setDrawer] = useState(expId === FREE_SLUG)
  const [selected, setSelected] = useState(null)
  const [full, setFull] = useState(false)
  const [fact, setFact] = useState(null)
  const [found, setFound] = useState(readFound)
  const [combo, setCombo] = useState(null)
  const [slow, setSlow] = useState(false)
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem('chem-lab-muted') === '1' } catch { return false } })
  // Telegram va iPhone'da Fullscreen API yo'q: laboratoriya CSS bilan butun oynani egallaydi (is-fixed).
  const [nativeFull] = useState(() => !inTelegram() && Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled))
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const stageRef = useRef(null)
  const labelsRef = useRef(null)
  const sceneRef = useRef(null)
  const game = useRef({ actions: [], mistakes: [], seen: new Set(), step: 0, done: false, startedAt: 0, clientId: '' })
  const handlers = useRef({})
  const toastTimer = useRef(0)

  const experiments = catalog?.experiments || []
  const experiment = mode && mode !== FREE ? experiments.find((e) => e.id === mode) : null
  const freeExperiment = useMemo(() => catalog && { id: FREE, vessel: freeVessel, reagents: Object.keys(catalog.reagents), mistakes: [] }, [catalog, freeVessel])
  const active = experiment || freeExperiment

  const note = useCallback((text, type = '') => {
    const id = `${Date.now()}-${Math.random()}`
    setLog((prev) => [{ id, text, type }, ...prev].slice(0, 12))
    setToast({ id, text, type })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 4500)
  }, [])

  const once = (key, fn) => { const g = game.current; if (!g.seen.has(key)) { g.seen.add(key); fn() } }

  const finish = useCallback(async (exp) => {
    const g = game.current
    g.done = true
    const local = replay(catalog, exp, g.actions)
    setDone({ ...local, saving: true })
    try {
      const saved = await fetchJson('/api/lab/attempts', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ clientId: g.clientId, experimentId: exp.id, actions: g.actions, durationSec: Math.round((Date.now() - g.startedAt) / 1000) }),
      })
      setDone({ ...saved, saved: true })
    } catch {
      setDone({ ...local, saved: false })
    }
  }, [catalog])

  // Sahna chaqiradigan funksiyalar har renderda yangilanadi (eski holatni ushlab qolmasligi uchun).
  useEffect(() => { handlers.current = {
    onAction(action) {
      const g = game.current
      if (g.done) return
      g.actions.push(action)
      const res = replay(catalog, active, g.actions)
      for (const key of res.mistakes) if (!g.mistakes.includes(key)) { g.mistakes.push(key); note(mistakeText(catalog, active, key), 'bad') }
      if (action.type === 'pour') g.wait = { at: Date.now(), fired: false }
      if (action.type === 'spark' || action.type === 'flame') return
      if (action.type === 'pour') once('firstPour', () => note(t('lab.firstPour', { name: catalog.reagents[action.r].n })))
      else once('heat', () => note(t('lab.heatStarted')))
    },
    onFired(ids) {
      for (const id of ids) {
        if (id === '@foam') { once('foam', () => note(t('lab.foam'), 'bad')); continue }
        const rule = catalog.rules.find((r) => r.id === id)
        if (!rule) continue
        if (game.current.wait) game.current.wait.fired = true
        once(`rule:${id}`, () => {
          note(`${rule.note} ${rule.eq}`, rule.bad ? 'bad' : 'ok')
          if (rule.real) setFact({ title: rule.eq, text: rule.real, bad: rule.bad })
        })
        setFound((prev) => {
          if (prev.includes(id)) return prev
          const list = [...prev, id]
          try { localStorage.setItem(FOUND_KEY, JSON.stringify(list)) } catch { /* xotira yopiq: hisob faqat shu sahifada */ }
          return list
        })
      }
    },
    onEvent(e) {
      if (e.type === 'spark') note(t(`lab.spark_${e.kind}`), e.kind === 'pop' || e.kind === 'relight' ? 'ok' : e.kind === 'ignite' ? 'bad' : '')
      else if (e.type === 'flame') note(e.ion ? t(`lab.flame_${e.ion}`) : t('lab.flame_none'), e.ion ? 'ok' : '')
      else if (e.type === 'hazard') {
        const h = catalog.hazards.find((x) => x.id === e.id)
        once(`hazard:${e.id}`, () => note(h.t, 'bad'))
        setFact({ title: h.t.split('!')[0] + '!', text: h.real, bad: true })
      }
    },
    onTick(s) {
      setSnap(s)
      const g = game.current
      // Erkin rejimda hech narsa bo'lmasa, o'quvchi "ishlamadi" deb o'ylab qolmasin.
      if (mode === FREE && g.wait && !g.wait.fired && s.mixed && s.calm && Date.now() - g.wait.at > 3500) {
        g.wait = null
        const active2 = Object.keys(s.st.added).filter((id) => id !== 'water' && id !== 'soap' && catalog.reagents[id].cat !== 'indikator')
        if (active2.length > 1) note(t('lab.noReaction', { list: active2.map((id) => catalog.reagents[id].f).join(' + ') }))
      }
      if (!experiment || g.done) return
      const ctx = { st: s.st, ph: s.ph, mixed: s.mixed, calm: s.calm }
      for (const n of experiment.notes || []) if (evalCond(n.when, ctx)) once(`note:${n.key}`, () => note(n.t))
      const current = experiment.steps[g.step]
      if (current && evalCond(current.done, ctx)) {
        note(t('lab.stepDone', { text: current.t }), 'step')
        g.step += 1
        setStep(g.step)
        if (g.step >= experiment.steps.length) finish(experiment)
      }
    },
    onHint(h) { if ('heating' in h) setHeating(h.heating); if ('selected' in h) setSelected(h.selected) },
  } })

  // 3D sahna bir marta yaratiladi.
  useEffect(() => {
    if (!catalog || !canvasRef.current || !webgl) return undefined
    let scene
    try {
      scene = new LabScene({
        canvas: canvasRef.current, stage: stageRef.current, labels: labelsRef.current, catalog,
        onAction: (a) => handlers.current.onAction(a), onFired: (ids) => handlers.current.onFired(ids),
        onTick: (s) => handlers.current.onTick(s), onHint: (h) => handlers.current.onHint(h), onEvent: (e) => handlers.current.onEvent(e),
      })
    } catch {
      queueMicrotask(() => setSceneFailed(true))
      return undefined
    }
    sceneRef.current = scene
    return () => { scene.dispose(); sceneRef.current = null }
  }, [catalog, webgl])

  const start = useCallback((preset) => {
    const bottles = Array.isArray(preset) ? preset : null
    const scene = sceneRef.current
    if (!scene || !active) return
    game.current = { actions: [], mistakes: [], seen: new Set(), step: 0, done: false, startedAt: Date.now(), clientId: newClientId() }
    setStep(0); setDone(null); setLog([]); setToast(null); setHeating(false); setSnap(null); setSelected(null); setFact(null)
    scene.load({ vessel: active.vessel, reagents: experiment ? experiment.reagents : bottles || freeReagents, mark: experiment?.mark })
  }, [active, experiment, freeReagents])

  // Tajriba yoki erkin rejimdagi idish o'zgarsa, stol qaytadan tayyorlanadi.
  // Katalog kelgach sahna yaratiladi (yuqoridagi effekt); kalitda katalog bo'lmasa stol bo'sh qolardi.
  const startKey = `${mode}:${mode === FREE ? freeVessel : ''}:${catalog ? 'ready' : ''}`
  useEffect(() => { start() }, [startKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const r = experiment && guide && !done ? experiment.steps[step]?.r ?? null : null
    sceneRef.current?.setHint(r)
  }, [experiment, guide, done, step])

  const addFreeReagent = (id) => {
    if (!freeReagents.includes(id)) {
      const next = [...freeReagents, id].slice(-MAX_BOTTLES)
      setFreeReagents(next)
      sceneRef.current?.setReagents(next)
    }
    sceneRef.current?.selectId(id)
  }

  // Tayyor to'plam: idish va shishalar bir bosishda stolga qo'yiladi.
  const putCombo = (c) => {
    setCombo(c); setFreeReagents(c.r)
    if (c.v === freeVessel) start(c.r); else { sceneRef.current?.setReagents(c.r); setFreeVessel(c.v) }
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const spark = () => { if (!sceneRef.current?.spark()) note(t('lab.toolBusy')) }
  const flame = () => { if (!sceneRef.current?.flameWire()) note(t('lab.flameNeed')) }
  const toggleSlow = () => { const v = !slow; setSlow(v); if (sceneRef.current) sceneRef.current.timeScale = v ? 0.25 : 1 }
  const toggleMute = () => { const v = !muted; setMuted(v); sceneRef.current?.audio.wake(); sceneRef.current?.audio.mute(v) }
  const needs = (tool) => mode === FREE || experiment?.steps.some((s) => s.r === tool || s.r?.startsWith(`${tool}:`))
  const hintNow = experiment && guide && !done ? experiment.steps[step]?.r : null
  const broken = Boolean(snap?.st.broken)

  // To'liq ekran: sahna, tugmalar va moddalar paneli birga kattalashadi; Esc bilan ham chiqiladi.
  useEffect(() => {
    const sync = () => { setFull(Boolean(fullEl()) && fullEl() === rootRef.current); requestAnimationFrame(() => sceneRef.current?.fly()) }
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => { document.removeEventListener('fullscreenchange', sync); document.removeEventListener('webkitfullscreenchange', sync) }
  }, [])
  const toggleFull = () => {
    const el = rootRef.current
    if (!el) return
    if (!nativeFull) { setFull(!full); requestAnimationFrame(() => sceneRef.current?.fly()); return }
    if (fullEl()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => note(t('lab.fullError')))
  }
  const toFree = () => navigate(`${LAB_PATH}/${FREE_SLUG}`)
  const next = experiment ? experiments[experiments.indexOf(experiment) + 1] : null

  const foundN = catalog ? catalog.rules.filter((x) => found.includes(x.id)).length : 0
  const hold = (on) => { if (on && !sceneRef.current?.setPour(true)) note(t('lab.pickFirst')); if (!on) sceneRef.current?.setPour(false) }
  const tableReagents = experiment ? experiment.reagents : freeReagents
  const ph = snap?.ph
  const sceneError = !webgl || sceneFailed ? t('lab.error3d') : ''
  const phLabel = ph == null ? t('lab.phEmpty') : `pH ${ph.toFixed(1)} · ${ph > 7.4 ? t('lab.basic') : ph < 6.6 ? t('lab.acidic') : t('lab.neutral')}`

  if (loadError === 'lab_limit') return <ProOffer reason="lab" onClose={close}/>
  if (loadError === 'not_found') return <Navigate to={LAB_PATH} replace />
  if (loadError) {
    return <div className="hero-panel"><h1 className="page-title">{t('lab.title')}</h1><p className="mt-3 text-sm text-rose-600">{loadError === 'subscription_required' ? t('lab.locked') : t('lab.loadError')}</p></div>
  }

  return <div className="space-y-4">
    {/* Sarlavha ixcham: sahifa ochilganda stol darhol ko'rinadi, uni qidirib pastga tushilmaydi. */}
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Link to={LAB_PATH} aria-label={t('lab.backToTopics')} title={t('lab.backToTopics')} className="icon-button h-11 w-11 shrink-0"><HiArrowLeft /></Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-bold leading-tight tracking-tight text-slate-950 dark:text-white">{experiment ? experiment.title : t('lab.freeTitle')}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{experiment ? `${gradeLabel(t, experiment.grade)} · ${experiment.topic}` : t('lab.title')}</p>
      </div>
      <LabQuota quota={data?.quota} />
    </div>

    <div ref={rootRef} className={`lab-root ${full ? 'is-full' : ''} ${full && !nativeFull ? 'is-fixed' : ''}`}>
    <section ref={stageRef} className="lab-stage shadow-[0_8px_30px_rgba(15,23,42,.08)]" aria-label={t('lab.stage')}>
      <canvas ref={canvasRef} />
      <div ref={labelsRef} className="lab-labels" />
      {(!catalog || sceneError) && <div className="lab-overlay absolute inset-0 grid place-items-center p-6 text-center text-sm font-bold text-slate-500">{sceneError || t('lab.loading')}</div>}
      {catalog && active && <div className="lab-overlay absolute left-3 right-3 top-3 rounded-2xl sm:right-auto sm:max-w-[19rem] min-[1200px]:max-w-[15rem] border border-slate-200 bg-white/95 px-4 py-3 shadow-lg dark:border-slate-700 dark:bg-slate-900/95">
        {broken ? <>
          <p className="text-sm font-black text-rose-600">{t('lab.brokenTitle')}</p>
          <p className="mt-1 text-sm font-semibold leading-snug">{fact?.text}</p>
          <button type="button" className="btn-primary mt-2 min-h-11 py-2" onClick={start}><HiRefresh />{t('lab.newVessel')}</button>
        </> : done ? <>
          <p className="text-sm font-black text-emerald-600">{t('lab.finished')}</p>
          <Stars n={done.stars} size="text-2xl" />
          <p className="mt-1 text-sm font-bold">{done.completed ? experiment?.result : t('lab.notComplete')} {done.mistakes?.length ? t('lab.mistakesN', { n: done.mistakes.length }) : done.completed ? t('lab.perfect') : ''}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{done.saving ? t('lab.saving') : done.saved ? `${t('lab.saved')}${done.xpAwarded ? ` · +${done.xpAwarded} XP` : ''}` : t('lab.notSaved')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary py-2" onClick={start}>{t('lab.again')}</button>
            {next && <Link to={`${LAB_PATH}/${next.id}`} className="btn-primary py-2">{t('lab.nextTopic')} <HiArrowRight /></Link>}
          </div>
        </> : experiment && guide ? <>
          <div className="flex items-center gap-2 text-sm font-black text-emerald-600">
            <span>{t('lab.task', { current: Math.min(step + 1, experiment.steps.length), total: experiment.steps.length })}</span>
            <span className="flex gap-1">{experiment.steps.map((s, k) => <i key={s.t} className={`h-2.5 w-2.5 rounded-full ${k < step ? 'bg-emerald-300' : k === step ? 'bg-emerald-600 ring-2 ring-emerald-200' : 'bg-slate-200 dark:bg-slate-700'}`} />)}</span>
          </div>
          <p className="mt-1 text-[15px] font-bold leading-snug">{experiment.steps[step]?.t}</p>
        </> : <>
          <p className="text-sm font-black text-emerald-600">{experiment ? t('lab.guideOff') : t('lab.freeTitle')}</p>
          <p className="mt-1 text-[15px] font-bold leading-snug">{t('lab.freeText')}</p>
        </>}
      </div>}
      {snap && !broken && <div className="lab-overlay absolute right-3 top-[7.5rem] flex sm:top-3 flex-col items-end gap-1.5 text-xs font-black">
        <span className={`rounded-full px-3 py-1.5 shadow ${snap.T > 60 ? 'bg-rose-600 text-white' : snap.T > 32 ? 'bg-amber-400 text-slate-900' : 'bg-white/95 text-slate-700 dark:bg-slate-900/95 dark:text-slate-200'}`}>{t('lab.temp', { t: Math.round(snap.T) })}{snap.boiling ? ` · ${t('lab.boiling')}` : ''}</span>
        {ph != null && <span className="rounded-full bg-white/95 px-3 py-1.5 text-slate-700 shadow dark:bg-slate-900/95 dark:text-slate-200">pH {ph.toFixed(1)}</span>}
      </div>}
      <div role="status" aria-live="polite" className={`lab-overlay lab-toast absolute bottom-3 left-3 right-3 mx-auto max-w-lg rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-lg ${toast ? 'opacity-100' : 'translate-y-2 opacity-0'} ${toast?.type === 'bad' ? 'bg-rose-600' : toast?.type === 'ok' ? 'bg-emerald-600' : 'bg-slate-800'}`}>{toast?.text}</div>
    </section>

    <div className="lab-side">
    {experiment?.predict && <Predict data={experiment.predict} />}
    <section className="lab-controls card-panel flex flex-wrap gap-2 p-3">
      <button type="button" className="btn-primary lab-hold min-h-11" onPointerDown={() => hold(true)} onPointerUp={() => hold(false)} onPointerLeave={() => hold(false)} onPointerCancel={() => hold(false)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!sceneRef.current?.pourOnce()) note(t('lab.pickFirst')) } }} onContextMenu={(e) => e.preventDefault()}>{t('lab.pour')}</button>
      <button type="button" className="btn-secondary lab-hold min-h-11" onPointerDown={() => sceneRef.current?.setStir(true)} onPointerUp={() => sceneRef.current?.setStir(false)} onPointerLeave={() => sceneRef.current?.setStir(false)} onPointerCancel={() => sceneRef.current?.setStir(false)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sceneRef.current?.stirOnce() } }} onContextMenu={(e) => e.preventDefault()}>{t('lab.stir')}</button>
      <button type="button" aria-pressed={heating} className={`${heating ? 'btn-review' : 'btn-secondary'} min-h-11`} onClick={() => setHeating(Boolean(sceneRef.current?.toggleHeat()))}><HiFire />{heating ? t('lab.heatOn') : t('lab.heat')}</button>
      {needs('spark') && <button type="button" className={`${hintNow === 'spark' ? 'btn-primary' : 'btn-secondary'} min-h-11`} onClick={spark}><HiLightningBolt />{t('lab.spark')}</button>}
      {needs('flame') && <button type="button" className={`${hintNow?.startsWith('flame') ? 'btn-primary' : 'btn-secondary'} min-h-11`} onClick={flame}><HiBeaker />{t('lab.flame')}</button>}
      <button type="button" className="btn-secondary min-h-11" onClick={start}><HiRefresh />{mode === FREE ? t('lab.clean') : t('lab.restart')}</button>
      {experiment && <button type="button" aria-pressed={guide} className={`${guide ? 'btn-primary' : 'btn-secondary'} min-h-11`} onClick={() => setGuide((g) => !g)}>{t('lab.guide')}</button>}
      <button type="button" className="btn-secondary min-h-11" onClick={() => sceneRef.current?.fly()}><HiCamera />{t('lab.camera')}</button>
      <button type="button" aria-pressed={slow} className={`${slow ? 'btn-primary' : 'btn-secondary'} min-h-11`} onClick={toggleSlow}><HiClock />{t('lab.slow')}</button>
      <button type="button" aria-pressed={!muted} aria-label={muted ? t('lab.soundOn') : t('lab.soundOff')} title={muted ? t('lab.soundOn') : t('lab.soundOff')} className="btn-secondary min-h-11" onClick={toggleMute}>{muted ? <HiVolumeOff /> : <HiVolumeUp />}</button>
      <button type="button" aria-expanded={drawer} aria-controls="lab-drawer" className={`${drawer ? 'btn-primary' : 'btn-secondary'} min-h-11`} onClick={() => setDrawer(true)}><HiCollection />{t('lab.materials')}</button>
      <button type="button" aria-pressed={full} className="btn-secondary min-h-11 sm:ml-auto" onClick={toggleFull}>{full ? <HiX /> : <HiArrowsExpand />}{full ? t('lab.exitFullscreen') : t('lab.fullscreen')}</button>
    </section>

    {catalog && active && drawer && <section id="lab-drawer" className="lab-drawer card-panel p-4 sm:p-5" aria-label={t('lab.materials')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t('lab.materials')}</h2>
          <p className="text-xs sm:text-sm min-[1200px]:text-xs text-slate-500 dark:text-slate-400">{mode === FREE ? t('lab.shelfHint') : t('lab.drawerGuided')}</p>
        </div>
        <button type="button" className="btn-secondary shrink-0 py-2" onClick={() => setDrawer(false)}><HiX />{t('lab.hideMaterials')}</button>
      </div>
      {mode === FREE ? <>
        <p className="mt-3 text-xs font-bold uppercase text-slate-400">{t('lab.combos')}</p>
        <div className="mt-1 flex flex-wrap gap-2">{catalog.combos.map((c) => <button key={c.t} type="button" aria-pressed={combo === c} onClick={() => putCombo(c)}
          className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-bold transition ${combo === c ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200' : 'border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-500 dark:border-amber-700 dark:bg-amber-500/10 dark:text-amber-200'}`}>{c.t}</button>)}</div>
        {combo && <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">{combo.tip}</p>}
        <div className="mt-3 flex flex-wrap gap-2">{Object.entries(catalog.vessels).map(([id, v]) => <button key={id} type="button" aria-pressed={freeVessel === id} onClick={() => setFreeVessel(id)}
          className={`${freeVessel === id ? 'btn-primary' : 'btn-secondary'} min-h-11 py-2`}>{v.name} · {t('lab.capacity', { n: v.cap })}</button>)}</div>
        {Object.entries(catalog.categories).map(([cat, name]) => <div key={cat} className="mt-3">
          <p className="text-xs font-bold uppercase text-slate-400">{name}</p>
          <div className="mt-1 flex flex-wrap gap-2">{Object.entries(catalog.reagents).filter(([, r]) => r.cat === cat).map(([id, r]) => <ReagentChip key={id} r={r} onTable={freeReagents.includes(id)} picked={selected === id} onPick={() => addFreeReagent(id)} />)}</div>
        </div>)}
      </> : <>
        <div className="mt-3 flex flex-wrap gap-2">{experiment.reagents.map((id) => <ReagentChip key={id} r={catalog.reagents[id]} onTable picked={selected === id} onPick={() => sceneRef.current?.selectId(id)} />)}</div>
        <button type="button" className="mt-3 text-sm font-bold text-emerald-600 dark:text-emerald-400" onClick={toFree}>{t('lab.toFree')}</button>
      </>}
    </section>}
    </div>
    </div>

    {catalog && active && <section className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="card-panel p-5 sm:p-6">
        {experiment && <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">{experiment.eq}</p>}
        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{experiment ? experiment.why : t('lab.freeAbout')}</p>
        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">{t('lab.subtitle')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {tableReagents.map((id) => <span key={id} className="pill bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{catalog.reagents[id].f}: {fmt(snap?.st.added[id] || 0)} {t('lab.portions')}</span>)}
          <span className="pill bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">{t('lab.volume', { vol: fmt(snap?.st.vol || 0), cap: catalog.vessels[active.vessel].cap })}</span>
        </div>
        <div className="mt-5">
          <div className="relative h-4 rounded-full bg-[linear-gradient(90deg,#e5322d,#f39a1f,#f2d21b,#3fb34f,#1e88c7,#3b47b8,#7b2fa8)]">
            {ph != null && <span className="absolute -top-1.5 h-7 w-2 -translate-x-1/2 rounded bg-slate-900 ring-2 ring-white dark:bg-white dark:ring-slate-900" style={{ left: `${ph / 14 * 100}%` }} />}
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-slate-500"><span>0 {t('lab.acidic')}</span><span>7 {t('lab.neutral')}</span><span>14 {t('lab.basic')}</span></div>
          <p className="mt-1 font-black">{phLabel}</p>
        </div>
        <div className="mt-5 space-y-1.5">
          <h3 className="text-sm font-bold">{t('lab.safety')}</h3>
          {tableReagents.filter((id) => catalog.reagents[id].note).map((id) => <p key={id} className="text-sm text-slate-500 dark:text-slate-400"><b className="text-slate-700 dark:text-slate-200">{catalog.reagents[id].f}:</b> {catalog.reagents[id].note}</p>)}
        </div>
      </div>
      <div className="card-panel p-5 sm:p-6">
        {fact && <div className={`mb-5 rounded-2xl border p-4 ${fact.bad ? 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-500/10' : 'border-sky-200 bg-sky-50 dark:border-sky-800 dark:bg-sky-500/10'}`}>
          <p className={`text-xs font-black uppercase tracking-wide ${fact.bad ? 'text-rose-600' : 'text-sky-700 dark:text-sky-300'}`}>{t('lab.realLife')}</p>
          <p className="mt-1 font-bold">{fact.title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{fact.text}</p>
        </div>}
        <h2 className="text-lg font-bold">{t('lab.log')}</h2>
        <div className="mt-2">
          <div className="flex justify-between text-xs font-bold text-slate-500"><span>{t('lab.found')}</span><span>{foundN}/{catalog.rules.length}</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${foundN / catalog.rules.length * 100}%` }} /></div>
        </div>
        <ul className="mt-3 space-y-2">
          {log.length ? log.map((item) => <li key={item.id} className={`border-l-4 py-1.5 pl-3 text-sm font-semibold ${item.type === 'bad' ? 'border-rose-500' : item.type === 'ok' ? 'border-emerald-500' : item.type === 'step' ? 'border-teal-400' : 'border-slate-200 dark:border-slate-700'}`}>{item.text}</li>)
            : <li className="text-sm text-slate-500">{t('lab.logEmpty')}</li>}
        </ul>
      </div>
    </section>}

    {catalog && <section className="card-panel p-5 sm:p-6">
      <h2 className="text-lg font-bold">{t('lab.equipment')}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.equipment.map((e) => <div key={e.id} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"><b>{e.name}</b><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{e.text}</p></div>)}
      </div>
    </section>}
  </div>
}
