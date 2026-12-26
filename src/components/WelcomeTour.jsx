import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { FiArrowLeft, FiArrowRight, FiCheck, FiX } from 'react-icons/fi'
import { TOUR_EVENT } from '../utils/tour'
import { useUserStore } from '../store/useUserStore'
import { MyNishon } from './nishon/MyNishon'

// Saytni qadamma-qadam tushuntiradi: har akkauntga bir marta chiqadi, keyin profil menyusidan qayta ochiladi.
// Qadam: [locale kaliti, Nishon kayfiyati, «Ochib ko'rish» sahifasi]
const STEPS = [
  ['subjects', 'salom', '/subjects'],
  ['tests', 'imtihon', '/tests'],
  ['labs', 'topdi', '/subjects/kimyo/laboratoriya'],
  ['tutor', 'oyla', '/tutor'],
  ['progress', 'norm', '/leaderboard'],
  ['plans', 'topdi', '/subscription'],
]
// v2: tariflar va laboratoriyalar qo'shilgan yangi qo'llanma
const storageKey = (id) => `certificate-tour-done:v2:${id}`

function seen(id) {
  try { return localStorage.getItem(storageKey(id)) === '1' } catch { return true }
}

function Points({ items, tone = 'text-emerald-500' }) {
  return <ul className="space-y-1.5 text-left text-sm leading-5">{items.map(item => <li key={item} className="flex gap-2"><FiCheck className={`mt-0.5 shrink-0 ${tone}`}/><span>{item}</span></li>)}</ul>
}

// Narx va imkoniyatlar landing bilan bitta manbadan (landing.pricing).
function Plans() {
  const { t } = useTranslation()
  const plan = (key) => t(`landing.pricing.${key}`, { returnObjects: true })
  const standard = plan('standard')
  const pro = plan('pro')
  return <div className="mt-4 space-y-3">
    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
      <p className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 text-left"><b>{standard.name}</b><span className="text-sm font-bold">{standard.price} <span className="font-normal text-slate-500">{t('landing.pricing.perMonth')}</span></span></p>
      <Points items={standard.features.slice(0, 3)}/>
    </div>
    <div className="rounded-2xl bg-violet-900 p-4 text-white">
      <p className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 text-left"><b>{pro.name}</b><span className="text-sm font-bold"><s className="mr-1.5 font-normal text-violet-300">{pro.oldPrice}</s>{pro.price} <span className="font-normal text-violet-200">{t('landing.pricing.perMonth')}</span></span></p>
      <Points tone="text-amber-400" items={[...pro.features.slice(0, 3), t('tour.plans.cap')]}/>
    </div>
  </div>
}

export function WelcomeTour() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const profile = useUserStore((state) => state.profile)
  const id = profile.userId || profile.email
  const [open, setOpen] = useState(() => profile.role !== 'admin' && Boolean(id) && !seen(id))
  const [step, setStep] = useState(0)

  useEffect(() => {
    const reopen = () => { setStep(0); setOpen(true) }
    window.addEventListener(TOUR_EVENT, reopen)
    return () => window.removeEventListener(TOUR_EVENT, reopen)
  }, [])

  const finish = () => {
    try { localStorage.setItem(storageKey(id), '1') } catch { /* xotira yopiq bo'lsa ham qo'llanma yopiladi */ }
    setOpen(false)
  }
  const [key, mood, path] = STEPS[step]
  const last = step === STEPS.length - 1

  return <AnimatePresence>
    {open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1200] grid place-items-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <motion.div key={step} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative w-full max-w-md rounded-[28px] bg-white p-5 text-center shadow-2xl dark:bg-slate-900 sm:p-6">
        <button type="button" onClick={finish} aria-label={t('tour.skip')} className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><FiX/></button>
        <MyNishon mood={mood} {...(key === 'plans' ? { pro: true } : {})} className="mx-auto h-24 w-auto"/>
        <h2 id="tour-title" className="mt-3 text-xl font-black">{t(`tour.${key}.title`)}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t(`tour.${key}.text`)}</p>
        {key === 'plans' ? <Plans/> : <div className="mt-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"><Points items={t(`tour.${key}.points`, { returnObjects: true })}/></div>}
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">{STEPS.map(([stepKey], index) => <span key={stepKey} className={`h-1.5 rounded-full transition-all ${index === step ? 'w-6 bg-emerald-500' : 'w-1.5 bg-slate-200 dark:bg-slate-700'}`}/>)}</div>
        <div className="mt-4 flex gap-2">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} aria-label={t('tour.back')} className="btn-secondary px-3"><FiArrowLeft/></button>}
          <button type="button" onClick={() => { finish(); navigate(path) }} className="btn-secondary flex-1">{t(key === 'plans' ? 'tour.plans.open' : 'tour.open')}</button>
          <button type="button" onClick={() => (last ? finish() : setStep(step + 1))} className="btn-primary flex-1">{last ? t('tour.done') : t('tour.next')} <FiArrowRight/></button>
        </div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>
}
