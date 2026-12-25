import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useThemeStore } from '../store/themeStore'
import { useUserStore } from '../store/useUserStore'

// Qor effekti: kodi faqat yoqilganda yuklanadi. Kirmagan mehmonda landing (z-100) ustida, ilovada oynalar va imtihon ostida turadi.
export function SnowEffect() {
  const snow = useThemeStore(state => state.snow)
  const guest = useUserStore(state => !state.isAuthenticated)
  useEffect(() => {
    if (!snow) return undefined
    let engine = null
    let active = true
    document.documentElement.classList.add('snow')
    import('../snow/engine').then(({ startSnow }) => { if (active) engine = startSnow({ zIndex: guest ? 101 : 60 }) }).catch(() => {})
    return () => { active = false; engine?.stop(); document.documentElement.classList.remove('snow') }
  }, [snow, guest])
  return null
}

function Flake({ className }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {[0, 60, 120].map(angle => <path key={angle} transform={`rotate(${angle} 12 12)`} d="M12 2v20M9.4 3.8 12 6.4l2.6-2.6M9.4 20.2 12 17.6l2.6 2.6"/>)}
  </svg>
}

export function SnowToggle({ className = 'h-10 w-10' }) {
  const { t } = useTranslation()
  const { snow, toggleSnow } = useThemeStore()
  const label = t(snow ? 'snow.off' : 'snow.on')
  return <button type="button" onClick={toggleSnow} aria-pressed={snow} aria-label={label} title={label} className={`grid shrink-0 place-items-center rounded-xl transition ${className} ${snow ? 'bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/40' : 'bg-sky-50 text-sky-600 hover:bg-sky-100 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'}`}>
    <Flake className={`h-5 w-5 ${snow ? 'snow-spin' : ''}`}/>
  </button>
}

const BULBS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#d946ef']

// Sarlavha tagiga osilgan girlyanda: har bo'lak o'z simi va 3 ta chiroqdan iborat, eni ekranga qarab takrorlanadi.
export function Garland() {
  const snow = useThemeStore(state => state.snow)
  if (!snow) return null
  return <div aria-hidden="true" className="no-print pointer-events-none absolute inset-x-4 top-full z-10 flex h-7 overflow-hidden">
    {Array.from({ length: 24 }, (_, part) => <svg key={part} viewBox="0 0 90 28" preserveAspectRatio="xMidYMin meet" className="h-7 w-[90px] shrink-0">
      <path d="M0 0Q45 19 90 0" fill="none" className="stroke-emerald-900/60 dark:stroke-emerald-200/40" strokeWidth="1.3"/>
      {[[15, 5.3], [45, 9.5], [75, 5.3]].map(([x, y], index) => {
        const color = BULBS[(part * 3 + index) % BULBS.length]
        return <g key={x} transform={`translate(${x} ${y})`}>
          <rect x="-1.8" y="-1" width="3.6" height="3.6" rx="1" className="fill-emerald-900 dark:fill-emerald-700"/>
          <path d="M0 2.4C3.4 4 3.6 8.6 0 12 -3.6 8.6 -3.4 4 0 2.4Z" fill={color} className="garland-bulb" style={{ color, animationDelay: `${-((part * 3 + index) % 5) * 0.55}s` }}/>
        </g>
      })}
    </svg>)}
  </div>
}
