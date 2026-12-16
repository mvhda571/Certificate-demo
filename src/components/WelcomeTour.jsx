import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { FiArrowRight, FiX } from 'react-icons/fi'
import { useUserStore } from '../store/useUserStore'

// Yangi o'quvchiga saytdan qanday foydalanishni 4 qadamda ko'rsatadi; har bir akkaunt uchun bir marta.
const STEPS = [['subjects', '📚', '/subjects'], ['tests', '🎯', '/tests'], ['tutor', '🤖', '/tutor'], ['progress', '🔥', '/profile']]
const storageKey = (id) => `certificate-tour-done:${id}`

function seen(id) {
  try { return localStorage.getItem(storageKey(id)) === '1' } catch { return true }
}

export function WelcomeTour() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const profile = useUserStore((state) => state.profile)
  const id = profile.userId || profile.email
  const [open, setOpen] = useState(() => profile.role !== 'admin' && Boolean(id) && !seen(id))
  const [step, setStep] = useState(0)

  const finish = () => {
    try { localStorage.setItem(storageKey(id), '1') } catch { /* xotira yopiq bo'lsa ham qo'llanma yopiladi */ }
    setOpen(false)
  }
  const [key, icon, path] = STEPS[step]
  const last = step === STEPS.length - 1

  return <AnimatePresence>
    {open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <motion.div key={step} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl dark:bg-slate-900">
        <button type="button" onClick={finish} aria-label={t('tour.skip')} className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><FiX/></button>
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50 text-3xl dark:bg-emerald-500/10">{icon}</div>
        <h2 id="tour-title" className="mt-4 text-xl font-black">{t(`tour.${key}.title`)}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t(`tour.${key}.text`)}</p>
        <div className="mt-5 flex justify-center gap-1.5">{STEPS.map(([stepKey], index) => <span key={stepKey} className={`h-1.5 rounded-full transition-all ${index === step ? 'w-6 bg-emerald-500' : 'w-1.5 bg-slate-200 dark:bg-slate-700'}`}/>)}</div>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={() => { finish(); navigate(path) }} className="btn-secondary flex-1">{t('tour.open')}</button>
          <button type="button" onClick={() => (last ? finish() : setStep(step + 1))} className="btn-primary flex-1">{last ? t('tour.done') : t('tour.next')} <FiArrowRight/></button>
        </div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>
}
