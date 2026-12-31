import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { overlayMotion } from '../utils/modalMotion'
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi'
import { FaFire, FaSnowflake } from 'react-icons/fa'
import { useAwards } from '../store/useAwardsStore'
import { useUserStore } from '../store/useUserStore'
import { addDaysToDateKey, FREEZE_EVERY_DAYS, getStreakWeek, longestStreak, STREAK_GOAL, streakDays, tashkentDateKey } from '../utils/streak'
import { formatLocalizedDate } from '../utils/format'
import { MyNishon } from './nishon/MyNishon'

const shiftMonth = (month, by) => {
  const [year, index] = month.split('-').map(Number)
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7)
}

// Oyning hamma kunlari, haftasi dushanbadan (boshidagi bo'sh katakchalar null).
function monthCells(month) {
  const first = `${month}-01`
  const blanks = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  const cells = Array(blanks).fill(null)
  for (let day = first; day.startsWith(month); day = addDaysToDateKey(day, 1)) cells.push(day)
  return cells
}

function Day({ day, state, today, joinLeft, joinRight }) {
  const { t } = useTranslation()
  const number = Number(day.slice(8))
  const future = day > today
  const tone = state === 'done' ? 'bg-orange-600 text-white'
    : state === 'frozen' ? 'bg-sky-500 text-white'
      : day === today ? 'text-orange-600 ring-2 ring-inset ring-orange-400 dark:text-orange-300'
        : future ? 'text-slate-300 dark:text-slate-600' : 'text-slate-500 dark:text-slate-400'
  return <div className="relative grid h-11 place-items-center">
    {/* Ketma-ket kunlar bitta lenta bo'lib ulanadi */}
    {state && <span aria-hidden="true" className={`absolute inset-y-1 bg-orange-100 dark:bg-orange-500/20 ${joinLeft ? 'left-0' : 'left-1/2'} ${joinRight ? 'right-0' : 'right-1/2'}`}/>}
    <span aria-label={state ? `${number}: ${t(`streakCal.${state}`)}` : undefined} aria-current={day === today ? 'date' : undefined} className={`relative grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${tone}`}>{state === 'frozen' ? <FaSnowflake aria-hidden="true"/> : number}</span>
  </div>
}

// Streak kalendari: qaysi kunlari o'qilgani, muzlatilgan kun va eng uzun streak. StreakCard bosilganda ochiladi.
export function StreakCalendar({ onClose }) {
  const { t, i18n } = useTranslation()
  const { streak, lastStudyDate } = useUserStore(state => state.profile)
  const awards = useAwards()
  const today = tashkentDateKey()
  const [month, setMonth] = useState(today.slice(0, 7))
  const saved = [...(awards?.calendar?.done || []).map(day => ({ day, frozen: false })), ...(awards?.calendar?.frozen || []).map(day => ({ day, frozen: true }))]
  const { done, frozen } = streakDays({ streak, lastStudyDate, saved })
  const stateOf = new Map([...done.map(day => [day, 'done']), ...frozen.map(day => [day, 'frozen'])])
  const now = getStreakWeek(streak, lastStudyDate, today)
  const firstMonth = [...stateOf.keys()].sort()[0]?.slice(0, 7) || month
  const readyOn = awards?.calendar?.freezeReadyOn
  const ready = !readyOn || readyOn <= today
  const todayCorrect = Math.min(STREAK_GOAL, awards?.todayCorrect || 0)

  useEffect(() => {
    const onKey = event => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const arrow = 'grid h-11 w-11 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800'
  return createPortal(<motion.div {...overlayMotion} onClick={onClose} className="fixed inset-0 z-[1200] grid place-items-end overflow-y-auto bg-slate-950/50 text-slate-950 backdrop-blur-sm dark:text-slate-100 sm:place-items-center sm:p-4">
    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="streak-cal-title" className="relative w-full overflow-hidden rounded-t-[28px] bg-white shadow-2xl dark:bg-slate-900 sm:max-w-md sm:rounded-[28px]">
      <div className="flex items-end justify-between gap-3 bg-gradient-to-br from-orange-600 to-orange-500 px-5 pt-5 text-white">
        <div className="pb-5"><h2 id="streak-cal-title" className="text-sm font-bold">{t('readingStreak')}</h2><p className="mt-1 flex items-center gap-2 text-4xl font-black"><FaFire aria-hidden="true" className="h-8 w-8"/>{t('days', { count: now.streak })}</p><p className="mt-2 text-sm font-semibold">{now.studiedToday ? t('streakDone') : t('streakCal.today', { goal: STREAK_GOAL, done: todayCorrect })}</p></div>
        <MyNishon mood={now.studiedToday ? 'topdi' : now.streak ? 'salom' : 'dam'} className="mr-9 h-28 w-auto shrink-0"/>
        <button type="button" onClick={onClose} aria-label={t('ui.close')} className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-xl hover:bg-white/15"><FiX className="h-5 w-5"/></button>
      </div>
      <div className="p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-5">
        <div className="flex items-center justify-between"><button type="button" className={arrow} disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))} aria-label={t('streakCal.prev')}><FiChevronLeft className="h-5 w-5"/></button><b aria-live="polite">{t('streakCal.months', { returnObjects: true })[Number(month.slice(5)) - 1]} {month.slice(0, 4)}</b><button type="button" className={arrow} disabled={month >= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))} aria-label={t('streakCal.next')}><FiChevronRight className="h-5 w-5"/></button></div>
        <div className="mt-1 grid grid-cols-7 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{t('streakCal.weekdays', { returnObjects: true }).map(name => <span key={name} className="py-1.5">{name}</span>)}</div>
        <div className="grid grid-cols-7">{monthCells(month).map((day, index) => day
          ? <Day key={day} day={day} state={stateOf.get(day)} today={today} joinLeft={index % 7 > 0 && stateOf.has(addDaysToDateKey(day, -1))} joinRight={index % 7 < 6 && stateOf.has(addDaysToDateKey(day, 1))}/>
          : <span key={`blank-${index}`}/>)}</div>
        <dl className="mt-3 grid grid-cols-2 divide-x divide-slate-200 text-center dark:divide-slate-700">
          <div><dt className="text-xs text-slate-500 dark:text-slate-400">{t('streakCal.month')}</dt><dd className="text-lg font-black">{t('days', { count: done.filter(day => day.startsWith(month)).length })}</dd></div>
          <div><dt className="text-xs text-slate-500 dark:text-slate-400">{t('streakCal.longest')}</dt><dd className="text-lg font-black">{t('days', { count: longestStreak(done, frozen) })}</dd></div>
        </dl>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sky-50 p-3.5 dark:bg-sky-500/10"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white ${ready ? 'bg-sky-500' : 'bg-slate-400 dark:bg-slate-600'}`}><FaSnowflake aria-hidden="true" className="h-5 w-5"/></span><p className="text-sm leading-5 text-slate-600 dark:text-slate-300"><b className="block text-slate-950 dark:text-white">{ready ? t('streakCal.ready') : t('streakCal.used', { date: formatLocalizedDate(readyOn, i18n.language) })}</b>{t('streakCal.rule', { count: FREEZE_EVERY_DAYS })}</p></div>
      </div>
    </motion.div>
  </motion.div>, document.body)
}
