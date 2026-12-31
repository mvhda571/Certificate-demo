import { useCallback, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { getStreakWeek, STREAK_GOAL } from '../utils/streak'
import { BrandLogo } from './BrandLogo'
import { FaSnowflake } from 'react-icons/fa'
import { FiCalendar } from 'react-icons/fi'
import { StreakCalendar } from './StreakCalendar'
import { MyNishon } from './nishon/MyNishon'
import { ProCard } from './nishon/ProCard'
import { adminNavItems, navItems } from '../data/navItems'
import { useDueCardCount } from '../hooks/useDueCardCount'
import { useAwards } from '../store/useAwardsStore'
import { useUserStore } from '../store/useUserStore'

export function NavItemLink({ item: [label, to, Icon], dueCount = 0, onClick }) {
  const { t } = useTranslation()
  return <NavLink onClick={onClick} to={to} end={to === '/'} className={({isActive}) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition [@media(max-height:860px)]:py-1.5 ${isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><Icon className="h-5 w-5"/>{t(label)}{label==='flashcards'&&dueCount>0&&<span title={t('flashcardsDue',{count:dueCount})} className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-bold text-white">{dueCount}</span>}</NavLink>
}

// Brauzerlarda o'zbekcha hafta kunlari (Intl 'uz') ko'pincha yo'q va inglizcha M/T/W chiqadi — shuning uchun qo'lda.
const WEEKDAYS = {
  uz: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
}

function weekdayLabel(date, language) {
  const names = WEEKDAYS[String(language || 'uz').slice(0, 2)] || WEEKDAYS.uz
  return names[new Date(`${date}T00:00:00Z`).getUTCDay()]
}

export function StreakCard({ className = '', compact = false }) {
  const { t, i18n } = useTranslation()
  const streakValue = useUserStore(state => state.profile.streak)
  const lastStudyDate = useUserStore(state => state.profile.lastStudyDate)
  const celebration = useUserStore(state => state.streakCelebration)
  const awards = useAwards()
  const done = Math.min(STREAK_GOAL, awards?.todayCorrect || 0)
  const [calendar, setCalendar] = useState(false)
  const closeCalendar = useCallback(() => setCalendar(false), [])
  const frozen = new Set(awards?.calendar?.frozen)
  const studied = new Set(awards?.calendar?.done)
  const week = getStreakWeek(streakValue, lastStudyDate)
  return <><motion.div whileHover={{ y: -1 }} className={`relative shrink-0 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-500/10 dark:to-amber-500/5 ${compact ? 'p-4 [@media(max-height:900px)]:p-3' : 'p-4'} ${className}`}>
    <div className="flex items-center gap-3">
      <motion.span
        key={celebration}
        aria-hidden="true"
        animate={celebration ? { scale: [1, 1.28, 1], rotate: [0, -8, 8, 0] } : { scale: 1 }}
        transition={{ duration: 0.65 }}
        className={compact ? 'text-3xl [@media(max-height:900px)]:text-2xl' : 'text-3xl'}
      >🔥</motion.span>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-300">{t('readingStreak')}</p>
        <p className={`mt-0.5 text-2xl font-black ${compact ? '[@media(max-height:900px)]:mt-0 [@media(max-height:900px)]:text-xl' : ''}`}>{t('days', { count: week.streak })}</p>
      </div>
      {/* Butun karta bosiladi: kalendar ochiladi */}
      <button type="button" onClick={() => setCalendar(true)} aria-label={t('streakCal.open')} className="absolute inset-0 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"/>
      <FiCalendar aria-hidden="true" className={`h-5 w-5 shrink-0 text-orange-600 dark:text-orange-300 ${!compact && !week.studiedToday ? 'order-last' : 'ml-auto'}`}/>
      {!compact && !week.studiedToday && <MyNishon mood="dam" className="relative -my-2 ml-auto mr-1 h-[72px] w-[61px] shrink-0"/>}
    </div>
    <p className={`mt-1 text-xs text-slate-600 dark:text-slate-300 ${compact && week.studiedToday ? '[@media(max-height:900px)]:hidden' : ''}`}>{week.studiedToday ? t('streakDone') : t('streakPrompt', { goal: STREAK_GOAL, done })}</p>
    <div className={`grid grid-cols-7 gap-1.5 ${compact ? 'mt-4 [@media(max-height:900px)]:mt-2 [@media(max-height:900px)]:gap-1' : 'mt-4'}`} aria-label={t('streakWeek')}>
      {week.days.map((day) => {
        const cold = frozen.has(day.date)
        const complete = awards?.calendar ? studied.has(day.date) || (day.today && week.studiedToday) : day.completed
        const label = weekdayLabel(day.date, i18n.resolvedLanguage)
        return <div key={day.date} title={cold ? `${label}: ${t('streakCal.frozen')}` : t(complete ? 'streakDayDone' : 'streakDayPending', { day: label })} className="flex flex-col items-center gap-1">
          <span className={`grid ${compact ? 'h-7 w-7 [@media(max-height:900px)]:h-6 [@media(max-height:900px)]:w-6' : 'h-7 w-7'} place-items-center rounded-full text-xs font-bold ${cold ? 'bg-sky-500 text-white' : complete ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/30' : day.today ? 'ring-2 ring-orange-400 text-orange-600 dark:text-orange-300' : 'bg-white/70 text-slate-400 dark:bg-slate-800'}`}>
            {cold ? <FaSnowflake aria-hidden="true"/> : complete ? '✓' : ''}
          </span>
          <span className="text-[10px] font-medium text-slate-500">{label}</span>
        </div>
      })}
    </div>
  </motion.div><AnimatePresence>{calendar && <StreakCalendar onClose={closeCalendar}/>}</AnimatePresence></>
}

// Faqat desktop (lg+) uchun; telefonda uning vazifasini BottomNav bajaradi.
export function Sidebar() {
  const isAdmin = useUserStore(state => state.profile.role === 'admin')
  const dueCount = useDueCardCount()
  const items = isAdmin ? adminNavItems : navItems
  return <aside className="sticky top-8 z-50 hidden h-[calc(100vh-4rem)] w-72 shrink-0 flex-col overflow-y-auto rounded-[28px] border border-slate-200/70 bg-white p-5 [@media(max-height:800px)]:py-4 shadow-glow dark:border-slate-800 dark:bg-slate-900 lg:flex">
    <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl bg-slate-950 shadow-md"><BrandLogo className="h-10 w-10 drop-shadow-[0_2px_5px_rgba(255,255,255,.2)]"/></span><div><h2 className="font-bold">Certificate</h2><p className="text-xs text-slate-400">Academy</p></div></div>
    <nav className="mb-6 mt-8 flex flex-col gap-1 [@media(max-height:860px)]:mb-3 [@media(max-height:860px)]:mt-4 [@media(max-height:800px)]:mb-2 [@media(max-height:800px)]:mt-2 [@media(max-height:860px)]:gap-0.5">{items.map(item => <NavItemLink key={item[1]} item={item} dueCount={dueCount}/>)}</nav>
    {!isAdmin && <StreakCard compact className="mt-auto"/>}
    {!isAdmin && <ProCard className="mt-3 [@media(max-height:900px)]:mt-2 [@media(max-height:900px)]:p-2"/>}
  </aside>
}
