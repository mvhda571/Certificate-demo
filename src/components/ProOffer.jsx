import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { overlayMotion, panelMotion } from '../utils/modalMotion'
import { HiArrowRight, HiCheck, HiLockClosed, HiX } from 'react-icons/hi'

/** Pro taklifi: `reason` — nega chiqqani ('lab' — laboratoriya limiti tugagan). */
export function ProOffer({ reason, onClose }) {
  const { t } = useTranslation()
  const box = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    box.current?.focus()
    const onKey = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.() }
  }, [onClose])
  // Portal: kartaning hover/animatsiya transform'i oynani o'z ichiga qamab qo'ymasin.
  return createPortal(<motion.div {...overlayMotion} className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-slate-950/60 p-4" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <motion.div {...panelMotion} ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="pro-offer-title" className="w-full max-w-md rounded-3xl bg-white p-5 text-slate-950 shadow-2xl outline-none dark:bg-slate-900 dark:text-white sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-500/10"><HiLockClosed className="h-6 w-6"/></span>
        <button type="button" onClick={onClose} aria-label={t('ui.close')} className="icon-button"><HiX/></button>
      </div>
      <h2 id="pro-offer-title" className="mt-4 text-xl font-black">{t(`limits.${reason}Title`)}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t(`limits.${reason}Text`)}</p>
      <ul className="mt-4 space-y-2 text-sm">{t('sub.proFeatures', { returnObjects: true }).map(feature => <li key={feature} className="flex gap-2"><HiCheck className="mt-0.5 shrink-0 text-emerald-500"/><span>{feature}</span></li>)}</ul>
      <Link to="/subscription" className="btn-primary mt-5 w-full justify-center bg-orange-700 hover:bg-orange-800">{t('pro.subscribe')} <HiArrowRight/></Link>
    </motion.div>
  </motion.div>, document.body)
}
