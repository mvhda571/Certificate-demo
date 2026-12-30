import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { referralCodeFromLink } from '../utils/localAccounts'
import { FiArrowLeft, FiArrowRight, FiAward, FiBook, FiBookOpen, FiBriefcase, FiCheck, FiCompass, FiEdit3, FiGlobe, FiGrid, FiLayers, FiTarget, FiTrendingUp, FiUser, FiUsers } from 'react-icons/fi'

// O'quvchi kim va qaysi fanlarga tayyorlanyapti. Qiymatlar backend'dagi LEARNER_STAGES/FOCUS_SUBJECTS bilan bir xil.
const STAGES = [
  { id: 'grade9', icon: FiBook },
  { id: 'grade10', icon: FiBook },
  { id: 'grade11', icon: FiBookOpen },
  { id: 'graduate', icon: FiAward },
  { id: 'student', icon: FiUsers },
  { id: 'adult', icon: FiBriefcase },
]
const SUBJECTS = ['ona-tili-adabiyot', 'matematika', 'tarix', 'fizika', 'kimyo', 'biologiya', 'huquq', 'boshqa']

// Tayyorlanish sabablari va maqsad darajalari. Qiymatlar (id) backend'dagi PREP_REASONS/TARGET_GRADES bilan bir xil.
const REASONS = [
  { id: 'university', icon: FiBookOpen, label: 'reasonUniversity' },
  { id: 'bonus', icon: FiAward, label: 'reasonBonus' },
  { id: 'check', icon: FiTarget, label: 'reasonCheck' },
  { id: 'career', icon: FiBriefcase, label: 'reasonCareer' },
  { id: 'other', icon: FiEdit3, label: 'reasonOther' },
]
const SUBJECT_LEVELS = [
  { id: 'A+', hint: 'levelTop' },
  { id: 'A', hint: 'levelHigh' },
  { id: 'B+', hint: 'levelMid' },
  { id: 'B', hint: 'levelMid' },
  { id: 'C+', hint: 'levelBase' },
  { id: 'C', hint: 'levelBase' },
]
const LANGUAGE_LEVELS = [{ id: 'B1' }, { id: 'B2' }, { id: 'C1' }]
// Platformadan nima kerak va bizni qayerdan bilgan — backend'dagi PLATFORM_GOALS/REFERRAL_SOURCES bilan bir xil.
const GOALS = ['konspekt', 'tests', 'mock', 'tutor', 'flashcards', 'mistakes']
const SOURCES = ['telegram', 'instagram', 'friend', 'school', 'search', 'other']
const TOTAL_STEPS = 6

/**
 * Bir nechta variantdan bittasini tanlash: WAI-ARIA radiogroup (strelkalar bilan yuriladi,
 * Space/Enter tanlaydi, faqat tanlangan yoki birinchi karta Tab tartibida).
 */
function OptionGroup({ label, options, value, onChange, renderOption, columns = 'sm:grid-cols-2', onConfirm }) {
  const refs = useRef([])
  const activeIndex = Math.max(0, options.findIndex(option => option.id === value))

  const onKeyDown = (event, index) => {
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key]
    if (move) {
      event.preventDefault()
      const next = (index + move + options.length) % options.length
      onChange(options[next].id)
      refs.current[next]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const next = event.key === 'Home' ? 0 : options.length - 1
      onChange(options[next].id)
      refs.current[next]?.focus()
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (event.key === 'Enter' && options[index].id === value) onConfirm?.()
      else onChange(options[index].id)
    }
  }

  return <div role="radiogroup" aria-label={label} className={`grid grid-cols-1 gap-3 ${columns}`}>
    {options.map((option, index) => {
      const selected = option.id === value
      return <button
        key={option.id}
        ref={node => { refs.current[index] = node }}
        type="button"
        role="radio"
        aria-checked={selected}
        tabIndex={index === activeIndex ? 0 : -1}
        onClick={() => onChange(option.id)}
        onKeyDown={event => onKeyDown(event, index)}
        className={`group relative flex w-full items-start gap-4 rounded-2xl border-2 p-4 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-emerald-500/30 sm:p-5 ${selected
          ? 'border-emerald-500 bg-emerald-50 shadow-sm shadow-emerald-500/10 dark:border-emerald-400 dark:bg-emerald-500/10'
          : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:hover:border-emerald-500/50'}`}
      >
        {renderOption(option, selected)}
        <span aria-hidden="true" className={`ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition ${selected ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent dark:border-slate-600'}`}>
          <FiCheck className="h-3.5 w-3.5"/>
        </span>
      </button>
    })}
  </div>
}

function StageOption({ option, selected }) {
  const { t } = useTranslation()
  const Icon = option.icon
  return <>
    <span aria-hidden="true" className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${selected ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300'}`}>
      <Icon className="h-5 w-5"/>
    </span>
    <span className="min-w-0">
      <span className={`block font-bold leading-6 ${selected ? 'text-emerald-800 dark:text-emerald-200' : 'text-slate-900 dark:text-white'}`}>{t(`auth.onboarding.stages.${option.id}`)}</span>
      <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-slate-400">{t(`auth.onboarding.stageHints.${option.id}`)}</span>
    </span>
  </>
}

// Bir nechta fanni tanlash: har bir tugma checkbox (aria-pressed emas, role="checkbox"), hammasi bir xil o'lchamda.
function SubjectPicker({ value, onChange }) {
  const { t } = useTranslation()
  const toggle = (id) => onChange(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  return <div role="group" aria-label={t('auth.onboarding.subjectsTitle')} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {SUBJECTS.map(id => {
      const selected = value.includes(id)
      return <button
        key={id}
        type="button"
        role="checkbox"
        aria-checked={selected}
        onClick={() => toggle(id)}
        className={`relative flex min-h-16 items-center justify-center rounded-2xl border-2 px-3 py-3 text-center text-sm font-bold leading-5 outline-none transition focus-visible:ring-4 focus-visible:ring-emerald-500/30 ${selected
          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-200'
          : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'}`}
      >
        {selected && <FiCheck aria-hidden="true" className="absolute right-2 top-2 h-3.5 w-3.5 text-emerald-600"/>}
        {t(`auth.onboarding.subjects.${id}`)}
      </button>
    })}
  </div>
}

// Ko'p tanlovli yoki bitta tanlovli chiplar (bir xil o'lchamda).
function ChipGroup({ label, items, value, onToggle, multiple, labelKey }) {
  const { t } = useTranslation()
  return <div role="group" aria-label={label} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {items.map(id => {
      const selected = multiple ? value.includes(id) : value === id
      return <button key={id} type="button" role={multiple ? 'checkbox' : 'radio'} aria-checked={selected} onClick={() => onToggle(id)} className={`relative flex min-h-14 items-center justify-center rounded-2xl border-2 px-3 py-3 text-center text-sm font-bold leading-5 outline-none transition focus-visible:ring-4 focus-visible:ring-emerald-500/30 ${selected
        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-200'
        : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'}`}>
        {selected && <FiCheck aria-hidden="true" className="absolute right-2 top-2 h-3.5 w-3.5 text-emerald-600"/>}
        {t(`auth.onboarding.${labelKey}.${id}`)}
      </button>
    })}
  </div>
}

function ReasonOption({ option, selected }) {
  const { t } = useTranslation()
  const Icon = option.icon
  return <>
    <span aria-hidden="true" className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${selected ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-emerald-500/15 dark:group-hover:text-emerald-300'}`}>
      <Icon className="h-5 w-5"/>
    </span>
    <span className="min-w-0">
      <span className={`block font-bold leading-6 ${selected ? 'text-emerald-800 dark:text-emerald-200' : 'text-slate-900 dark:text-white'}`}>{t(`auth.${option.label}`)}</span>
      <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-slate-400">{t(`auth.onboarding.reasons.${option.id}`)}</span>
    </span>
  </>
}

function LevelOption({ option, selected, kind }) {
  const { t } = useTranslation()
  const description = kind === 'language' ? t(`auth.onboarding.languageLevels.${option.id}`) : t(`auth.onboarding.subjectLevels.${option.id}`)
  return <>
    <span aria-hidden="true" className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-black transition ${selected ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-800 group-hover:bg-emerald-100 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-100 dark:group-hover:bg-emerald-500/15 dark:group-hover:text-emerald-300'}`}>
      {option.id}
    </span>
    <span className="min-w-0">
      <span className={`block font-bold leading-6 ${selected ? 'text-emerald-800 dark:text-emerald-200' : 'text-slate-900 dark:text-white'}`}>
        <span className="sr-only">{option.id} — </span>{kind === 'language' ? t('auth.onboarding.cefr', { level: option.id }) : t(`auth.${option.hint}`)}
      </span>
      <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-slate-400">{description}</span>
    </span>
  </>
}

function SummaryRow({ icon: Icon, label, value, onEdit }) {
  const { t } = useTranslation()
  return <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
    <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500 text-white"><Icon className="h-5 w-5"/></span>
    <span className="min-w-0 flex-1">
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</span>
        <button type="button" onClick={onEdit} className="-my-1 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-emerald-700 outline-none transition hover:bg-emerald-100 focus-visible:ring-4 focus-visible:ring-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10">
          <FiEdit3 aria-hidden="true" className="h-3.5 w-3.5"/>{t('auth.onboarding.edit')}<span className="sr-only">: {label}</span>
        </button>
      </span>
      <span className="mt-1 block break-words font-bold leading-6 text-slate-900 dark:text-white">{value}</span>
    </span>
  </div>
}

/**
 * Ro'yxatdan o'tgandan keyingi savollar: tayyorlanish sababi → maqsad darajasi → tasdiqlash.
 * onComplete({ prepReason, prepReasonNote, targetGrade }) — backend kutgan format.
 */
export function OnboardingSteps({ name, onComplete }) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [learnerStage, setLearnerStage] = useState('')
  const [subjects, setSubjects] = useState([])
  const [reason, setReason] = useState('')
  const [reasonNote, setReasonNote] = useState('')
  const [level, setLevel] = useState('')
  const [goals, setGoals] = useState([])
  // Havoladagi kod bo'lsa "Do'stimdan" manbasi oldindan tanlanadi.
  const [source, setSource] = useState(() => (referralCodeFromLink() ? 'friend' : ''))
  const [referralCode, setReferralCode] = useState(referralCodeFromLink)
  const [saving, setSaving] = useState(false)
  const focusHeading = useRef(false)

  const noteMissing = reason === 'other' && !reasonNote.trim()
  // CEFR (B1–C1) faqat chet tili uchun: fan darajalari (A+–C) bilan aralashtirilmaydi.
  const wantsLanguage = subjects.includes('ingliz-tili')
  const languageLevel = LANGUAGE_LEVELS.some(item => item.id === level)
  const canContinue = [
    Boolean(learnerStage),
    subjects.length > 0,
    Boolean(reason) && !noteMissing,
    Boolean(level) && (!languageLevel || wantsLanguage),
    goals.length > 0 && Boolean(source),
    !saving,
  ][step]

  // Qadam almashganda fokus yangi sarlavhaga o'tadi — ekran o'quvchisi yangi savolni o'qiydi.
  // (AnimatePresence eski qadamni avval yopadi, shuning uchun fokus yangi sarlavha DOM'ga qo'shilganda beriladi.)
  const headingRef = (node) => {
    if (node && focusHeading.current) {
      focusHeading.current = false
      node.focus({ preventScroll: true })
    }
  }

  const goTo = (target) => {
    focusHeading.current = true
    setDirection(target > step ? 1 : -1)
    setStep(target)
  }
  const next = async () => {
    if (!canContinue) return
    if (step < TOTAL_STEPS - 1) return goTo(step + 1)
    setSaving(true)
    try {
      await onComplete({ learnerStage, focusSubjects: subjects, prepReason: reason, prepReasonNote: reason === 'other' ? reasonNote.trim() : '', targetGrade: level, platformGoals: goals, referralSource: source, referralCode: source === 'friend' ? referralCode.trim() || undefined : undefined })
    } finally {
      setSaving(false)
    }
  }

  const titles = [t('auth.onboarding.stageTitle'), t('auth.onboarding.subjectsTitle'), t('auth.q1Title'), t('auth.q2Title'), t('auth.onboarding.goalsTitle'), t('auth.onboarding.q3Title')]
  const hints = [t('auth.onboarding.stageHint'), t('auth.onboarding.subjectsHint'), t('auth.q1Hint'), t('auth.q2Hint'), t('auth.onboarding.goalsHint'), t('auth.onboarding.q3Hint')]
  const offset = reduceMotion ? 0 : 48
  const slide = {
    initial: dir => ({ opacity: 0, x: dir * offset }),
    animate: { opacity: 1, x: 0 },
    exit: dir => ({ opacity: 0, x: dir * -offset }),
  }
  const reasonLabel = reason ? t(`auth.${REASONS.find(item => item.id === reason).label}`) : ''
  const levelKind = LANGUAGE_LEVELS.some(item => item.id === level) ? 'language' : 'subject'

  return <div className="w-full max-w-3xl rounded-[32px] border border-slate-200 bg-white p-5 text-slate-950 shadow-2xl dark:border-white/10 dark:bg-slate-900 dark:text-white sm:p-10">
    <div className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-500 dark:text-slate-400">
      <span className="truncate">{t('auth.onboarding.greeting', { name })} 👋</span>
      <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{step + 1}/{TOTAL_STEPS}</span>
    </div>
    <div
      role="progressbar"
      aria-label={t('auth.onboarding.progress')}
      aria-valuemin={1}
      aria-valuemax={TOTAL_STEPS}
      aria-valuenow={step + 1}
      aria-valuetext={t('auth.step', { current: step + 1, total: TOTAL_STEPS })}
      className="mt-4 grid grid-cols-6 gap-2"
    >
      {Array.from({ length: TOTAL_STEPS }, (_, index) => <span key={index} className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <motion.span className="block h-full rounded-full bg-emerald-500" initial={false} animate={{ width: index <= step ? '100%' : '0%' }} transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}/>
      </span>)}
    </div>

    <div className="relative mt-8 overflow-hidden">
      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.section key={step} custom={direction} variants={slide} initial="initial" animate="animate" exit="exit" transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }} aria-labelledby="onboarding-step-title">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-600 dark:text-emerald-400">{t('auth.step', { current: step + 1, total: TOTAL_STEPS })}</p>
          <h2 id="onboarding-step-title" ref={headingRef} tabIndex={-1} className="mt-2 text-2xl font-black leading-tight outline-none sm:text-3xl">{titles[step]}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{hints[step]}</p>

          {step === 0 && <div className="mt-6">
            <OptionGroup label={titles[0]} options={STAGES} value={learnerStage} onChange={setLearnerStage} onConfirm={next} renderOption={(option, selected) => <StageOption option={option} selected={selected}/>}/>
          </div>}

          {step === 1 && <div className="mt-6">
            <SubjectPicker value={subjects} onChange={setSubjects}/>
          </div>}

          {step === 2 && <div className="mt-6 space-y-4">
            <OptionGroup label={titles[2]} options={REASONS} value={reason} onChange={setReason} onConfirm={next} renderOption={(option, selected) => <ReasonOption option={option} selected={selected}/>}/>
            {reason === 'other' && <label className="block">
              <span className="mb-2 block text-sm font-semibold">{t('auth.onboarding.otherLabel')}</span>
              <textarea autoFocus rows={3} maxLength={300} value={reasonNote} onChange={event => setReasonNote(event.target.value)} aria-invalid={noteMissing} className="form-input resize-none" placeholder={t('auth.reasonOtherPh')}/>
              <span className="mt-1 block text-right text-xs text-slate-400">{reasonNote.length}/300</span>
            </label>}
          </div>}

          {step === 3 && <div className="mt-6 space-y-6">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">{t('auth.onboarding.subjectLevelsTitle')}</p>
              <OptionGroup label={t('auth.onboarding.subjectLevelsTitle')} options={SUBJECT_LEVELS} value={levelKind === 'subject' ? level : ''} onChange={setLevel} onConfirm={next} renderOption={(option, selected) => <LevelOption option={option} selected={selected} kind="subject"/>}/>
            </div>
            {wantsLanguage && <div>
              <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400"><FiGlobe aria-hidden="true"/>{t('auth.languageLevels')}</p>
              <OptionGroup label={t('auth.languageLevels')} options={LANGUAGE_LEVELS} columns="sm:grid-cols-3" value={levelKind === 'language' ? level : ''} onChange={setLevel} onConfirm={next} renderOption={(option, selected) => <LevelOption option={option} selected={selected} kind="language"/>}/>
            </div>}
          </div>}

          {step === 4 && <div className="mt-6 space-y-6">
            <ChipGroup label={titles[4]} items={GOALS} value={goals} multiple labelKey="goals" onToggle={id => setGoals(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])}/>
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">{t('auth.onboarding.sourceTitle')}</p>
              <ChipGroup label={t('auth.onboarding.sourceTitle')} items={SOURCES} value={source} labelKey="sources" onToggle={setSource}/>
            </div>
            {source === 'friend' && <label className="block">
              <span className="mb-3 block text-xs font-bold uppercase tracking-wider text-slate-400">{t('auth.onboarding.referralCodeTitle')}</span>
              <input maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={referralCode} onChange={event => setReferralCode(event.target.value)} placeholder={t('auth.referralCode')} className="form-input w-full rounded-2xl uppercase placeholder:normal-case sm:max-w-xs"/>
            </label>}
          </div>}

          {step === 5 && <div className="mt-6 space-y-3">
            <SummaryRow icon={STAGES.find(item => item.id === learnerStage)?.icon || FiUser} label={t('auth.onboarding.summaryStage')} value={learnerStage ? t(`auth.onboarding.stages.${learnerStage}`) : ''} onEdit={() => goTo(0)}/>
            <SummaryRow icon={FiLayers} label={t('auth.onboarding.summarySubjects')} value={subjects.map(id => t(`auth.onboarding.subjects.${id}`)).join(', ')} onEdit={() => goTo(1)}/>
            <SummaryRow icon={REASONS.find(item => item.id === reason)?.icon || FiTarget} label={t('auth.onboarding.summaryReason')} value={reason === 'other' ? `${reasonLabel}: ${reasonNote.trim()}` : reasonLabel} onEdit={() => goTo(2)}/>
            <SummaryRow icon={FiGrid} label={t('auth.onboarding.summaryGoals')} value={goals.map(id => t(`auth.onboarding.goals.${id}`)).join(', ')} onEdit={() => goTo(4)}/>
            <SummaryRow icon={FiCompass} label={t('auth.onboarding.summarySource')} value={source ? t(`auth.onboarding.sources.${source}`) : ''} onEdit={() => goTo(4)}/>
            <SummaryRow icon={FiTrendingUp} label={t('auth.onboarding.summaryGoal')} value={levelKind === 'language' ? t('auth.onboarding.cefr', { level }) :`${level} · ${t(`auth.${SUBJECT_LEVELS.find(item => item.id === level)?.hint || 'levelMid'}`)}`} onEdit={() => goTo(3)}/>
          </div>}
        </motion.section>
      </AnimatePresence>
    </div>

    {step === 2 && noteMissing && <p role="status" className="mt-4 text-sm text-amber-700 dark:text-amber-300">{t('auth.onboarding.otherRequired')}</p>}
    {/* Tugma doim ekranda: savollar uzun bo'lsa ham o'quvchi uni qidirib pastga tushmaydi. */}
    <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-6 flex items-center justify-between gap-3 rounded-b-[32px] border-t border-slate-200 bg-white px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 dark:border-slate-700 dark:bg-slate-900 sm:-mx-10 sm:-mb-10 sm:px-10 sm:pb-6 sm:pt-4">
      {step > 0
        ? <button type="button" onClick={() => goTo(step - 1)} className="flex shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 outline-none transition hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-4 focus-visible:ring-emerald-500/30 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"><FiArrowLeft aria-hidden="true"/> {t('auth.back')}</button>
        : <span className="hidden sm:block"/>}
      <button type="button" onClick={next} disabled={!canContinue} className="btn-primary min-w-0 flex-1 justify-center disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 disabled:shadow-none dark:disabled:bg-slate-700 dark:disabled:text-slate-200 sm:flex-none sm:min-w-48">
        {step === TOTAL_STEPS - 1 ? t('auth.finish') : t('auth.onboarding.continue')} {step === TOTAL_STEPS - 1 ? <FiCheck aria-hidden="true"/> : <FiArrowRight aria-hidden="true"/>}
      </button>
    </div>
  </div>
}
