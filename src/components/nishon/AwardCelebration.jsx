import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { overlayMotion } from '../../utils/modalMotion'
import { useAwards, useAwardsStore } from '../../store/useAwardsStore'
import { useUserStore } from '../../store/useUserStore'
import { ShareResultButtons } from '../ShareResultButtons'
import { Kubok } from './Kubok'
import { Nishon } from './Nishon'

const COLORS = ['#FBBF24', '#8B5CF6', '#10B981', '#38BDF8', '#F472B6']
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 9) * .13}s`, animationDuration: `${2.4 + (i % 5) * .35}s`,
}))
// Test natijasi avval ko'rinsin, tabrik biroz keyin chiqadi.
const DELAY = 1600

// Yangi kubok yoki daraja uchun tabrik oynasi. Mukofotlar sahifa almashganda ham yangilanadi (laboratoriya, mashq).
export function AwardCelebration() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const userId = useUserStore(state => state.profile.userId)
  const load = useAwardsStore(state => state.load)
  const markSeen = useAwardsStore(state => state.markSeen)
  const awards = useAwards()
  const award = awards?.fresh?.[0]
  const [ready, setReady] = useState('')
  const card = useRef(null)
  const button = useRef(null)
  const open = Boolean(award) && ready === award

  useEffect(() => { void load() }, [load, pathname, userId])
  useEffect(() => {
    if (!award) return undefined
    const timer = setTimeout(() => setReady(award), DELAY)
    return () => clearTimeout(timer)
  }, [award])
  useEffect(() => {
    if (!open) return undefined
    button.current?.focus()
    const onKey = event => { if (event.key === 'Escape') markSeen(award) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [award, markSeen, open])

  const [kind, id] = (award || '').split(':')
  const cup = kind === 'cup'
  const title = cup ? t('nishon.win.cup', { cup: t(`nishon.cup.${id}`) }) : t(`nishon.win.${id}`)
  return createPortal(<AnimatePresence>{open && <motion.div key={award} {...overlayMotion} className="fixed inset-0 z-[1500] grid place-items-center overflow-y-auto bg-slate-950/75 p-4">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">{CONFETTI.map((style, index) => <i key={index} className="ns-confetti" style={style}/>)}</div>
    <div role="dialog" aria-modal="true" aria-label={title} className="ns-pop relative w-full max-w-sm rounded-[28px] bg-white p-5 text-center text-slate-950 shadow-2xl dark:bg-slate-900 dark:text-white">
      <div ref={card} className="rounded-3xl bg-gradient-to-b from-violet-100 to-white px-4 pb-5 pt-10 dark:from-violet-900/60 dark:to-slate-900">
        <div className="flex items-end justify-center gap-3">
          {cup && <Kubok tier={id} className="h-44 w-auto"/>}
          <Nishon mood="zor" skin={cup ? awards.skin : id} className={cup ? 'h-28 w-auto' : 'h-48 w-auto'}/>
        </div>
        <p className="mt-5 text-sm font-semibold text-violet-700 dark:text-violet-300">{t('nishon.win.title')}</p>
        <p className="mt-1 text-2xl font-black">{title}</p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t(cup ? `nishon.rule.${id}` : `nishon.win.${id}Text`)}</p>
        <p className="mt-3 text-xs font-semibold text-slate-500">certificate-academy.uz</p>
      </div>
      <ShareResultButtons cardRef={card} fileName={`nishon-${id}`} shareText={`Certificate Academy: ${title}`} className="mt-4 justify-center"/>
      <button ref={button} type="button" onClick={() => markSeen(award)} className="mt-3 w-full rounded-xl py-3 text-sm font-bold text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-slate-800">{t('nishon.win.ok')}</button>
    </div>
  </motion.div>}</AnimatePresence>, document.body)
}
