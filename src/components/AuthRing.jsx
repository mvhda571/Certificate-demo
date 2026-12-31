import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { GATHER_MS, RING } from '../utils/authMotion'

const DOTS = 10
const R = RING / 2 - 4
const circle = { cx: RING / 2, cy: RING / 2, r: R, fill: 'none', strokeWidth: 6, strokeLinecap: 'round' }

/**
 * Kirish paytidagi halqa. `from` — parol maydonining joyi (halqa markaziga nisbatan): nuqtalar o'sha yerdan uchib keladi.
 * Nuqtalar soni doim bir xil: parolning o'zi ham, uzunligi ham ko'rinmaydi. Google bilan kirishda `from` yo'q.
 */
export function AuthRing({ state, x, y, from }) {
  const { t } = useTranslation()
  const reduce = useReducedMotion()
  const flying = from && !reduce
  const gather = GATHER_MS / 1000
  const layer = (visible, delay = 0) => ({ initial: { opacity: 0 }, animate: { opacity: visible ? 1 : 0 }, transition: { duration: 0.12, delay } })
  return <div role="status" aria-label={t('ui.loading')} className="pointer-events-none absolute z-20" style={{ left: x - RING / 2, top: y - RING / 2, width: RING, height: RING }}>
    <motion.div className="relative h-full w-full" animate={state === 'fail' && !reduce ? { x: [0, -10, 9, -6, 4, 0] } : {}} transition={{ duration: 0.38 }}>
      {flying && Array.from({ length: DOTS }, (_, i) => {
        const angle = (i / DOTS) * 2 * Math.PI - Math.PI / 2
        return <motion.i key={i} className="absolute left-1/2 top-1/2 -ml-1 -mt-1 h-2 w-2 rounded-full bg-emerald-500"
          initial={{ x: from.x + i * 10, y: from.y, opacity: 1 }}
          animate={{ x: Math.cos(angle) * R, y: Math.sin(angle) * R, opacity: [1, 1, 0] }}
          transition={{ duration: gather - 0.08, delay: i * 0.008, ease: 'easeInOut', opacity: { duration: gather, times: [0, 0.75, 1] } }}/>
      })}
      <motion.div {...layer(state === 'pending', state === 'pending' && flying ? gather * 0.6 : 0)} className="absolute inset-0">
        <svg viewBox={`0 0 ${RING} ${RING}`} className="h-full w-full text-emerald-500 motion-safe:animate-spin motion-reduce:animate-pulse"><circle {...circle} stroke="currentColor" opacity=".2"/><circle {...circle} stroke="currentColor" pathLength="1" strokeDasharray=".7 1"/></svg>
      </motion.div>
      <motion.svg {...layer(state === 'fail')} viewBox={`0 0 ${RING} ${RING}`} className="absolute inset-0 text-red-500"><circle {...circle} stroke="currentColor"/></motion.svg>
      <motion.svg {...layer(state === 'ok')} viewBox={`0 0 ${RING} ${RING}`} className="absolute inset-0 text-emerald-500">
        <circle {...circle} stroke="currentColor"/>
        {state === 'ok' && <motion.path d="M22 37 L32 47 L51 27" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.2, delay: 0.04, ease: 'easeOut' }}/>}
      </motion.svg>
    </motion.div>
  </div>
}
