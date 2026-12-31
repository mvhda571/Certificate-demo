import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { overlayMotion } from '../../utils/modalMotion'
import { MyNishon } from './MyNishon'

// Mavzu testi 70% dan past bo'lib, o'quvchi keyingi mavzuga o'tmoqchi bo'lsa: taklif, qulf emas.
export function WeakTopicPrompt({ percent, need, onRetry, onContinue, onClose }) {
  const { t } = useTranslation()
  const retry = useRef(null)
  useEffect(() => {
    retry.current?.focus()
    const onKey = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(<motion.div {...overlayMotion} onClick={onClose} className="fixed inset-0 z-[1500] grid place-items-center overflow-y-auto bg-slate-950/75 p-4">
    <div role="dialog" aria-modal="true" aria-labelledby="weak-topic-title" onClick={event => event.stopPropagation()} className="ns-pop w-full max-w-sm rounded-[28px] bg-white p-6 text-center text-slate-950 shadow-2xl dark:bg-slate-900 dark:text-white">
      <MyNishon mood="oyla" className="mx-auto h-36 w-auto"/>
      <h2 id="weak-topic-title" className="mt-4 text-xl font-black">{t('konspekt.weak.title')}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('konspekt.weak.text', { percent, need })}</p>
      <button ref={retry} type="button" onClick={onRetry} className="btn-primary mt-5 w-full justify-center">{t('konspekt.retakeTest')}</button>
      <button type="button" onClick={onContinue} className="mt-2 w-full rounded-xl py-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{t('konspekt.weak.skip')}</button>
    </div>
  </motion.div>, document.body)
}
