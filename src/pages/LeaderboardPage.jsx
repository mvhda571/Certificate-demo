import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useLiveQuery } from '@neon/realtime-react'
import { FaFire, FaMedal, FaTrophy } from 'react-icons/fa'
import { FiCheck, FiEdit2, FiStar, FiX } from 'react-icons/fi'
import { realtimeClient } from '../realtime/client'
import { fetchSealedQuery } from '../realtime/sealedQuery'
import { CupRow } from '../components/nishon/CupRow'
import { useUserStore } from '../store/useUserStore'
import { getStreakWeek } from '../utils/streak'
import { formatNumber } from '../utils/format'

const podium = {
  1: { icon: 'text-amber-400', row: 'border-amber-300 bg-amber-50/80 dark:border-amber-500/40 dark:bg-amber-500/10' },
  2: { icon: 'text-slate-400', row: 'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/70' },
  3: { icon: 'text-orange-600', row: 'border-orange-300 bg-orange-50/70 dark:border-orange-500/40 dark:bg-orange-500/10' },
}

// Kam o'quvchi bo'lsa ro'yxat «bu yerda hech kim yo'q» degan taassurot beradi: shuncha faol (XP bor) o'quvchi yig'ilguncha yashiriladi.
const MIN_ACTIVE_STUDENTS = 5

const initials = name => name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()

const fetchLeaderboardQuery = () => fetchSealedQuery('/api/leaderboard/live')

function StudentAvatar({ student }) {
  return student.photoURL
    ? <img loading="lazy" src={student.photoURL} alt="" referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 rounded-full object-cover sm:h-11 sm:w-11"/>
    : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 text-xs font-black text-white sm:h-11 sm:w-11 sm:text-sm">{initials(student.name)}</span>
}

// O'z qatoridagi «Nikni o'zgartirish»: saqlangach jonli reyting nikni o'zi yangilaydi.
function NicknameEditor() {
  const { t } = useTranslation()
  const profile = useUserStore(state => state.profile)
  const updateProfile = useUserStore(state => state.updateProfile)
  const [value, setValue] = useState(null)
  const [saving, setSaving] = useState(false)
  if (value === null) return <button type="button" onClick={() => setValue(profile.nickname)} className="btn-secondary px-3 py-2 text-sm"><FiEdit2/> {t('ui.nick.change')}</button>

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      await updateProfile({ nickname: value })
      toast.success(t('ui.nick.saved'))
      setValue(null)
    } catch (error) {
      toast.error(t(`ui.profile.errors.${error.message}`, { defaultValue: t('ui.profile.saveFailed') }))
    } finally {
      setSaving(false)
    }
  }
  return <form onSubmit={save} className="w-full space-y-1.5">
    <label htmlFor="nickname" className="block text-sm font-semibold">{t('ui.nick.label')}</label>
    <div className="flex gap-2">
      <input id="nickname" autoFocus maxLength={20} value={value} onChange={event => setValue(event.target.value)} placeholder={profile.publicName} autoComplete="off" className="form-input min-w-0 flex-1"/>
      <button disabled={saving} aria-label={t('ui.save')} title={t('ui.save')} className="btn-primary shrink-0 px-4 disabled:opacity-60"><FiCheck/></button>
      <button type="button" onClick={() => setValue(null)} aria-label={t('ui.close')} title={t('ui.close')} className="btn-secondary shrink-0 px-4"><FiX/></button>
    </div>
    <p className="text-xs text-slate-500">{t('ui.nick.hint')}</p>
  </form>
}

function LiveLeaderboard({ sealedQuery, setLoadError }) {
  const { t } = useTranslation()
  const userId = useUserStore(state => state.profile.userId)
  const setPointsFromServer = useUserStore(state => state.setPointsFromServer)
  const pointsSyncStatus = useUserStore(state => state.pointsSyncStatus)
  const { data, status, error } = useLiveQuery(sealedQuery, { refreshQuery: fetchLeaderboardQuery })
  const ranking = useMemo(() => (data || [])
    .map(student => {
      const lastStudyDate = student.lastStudyDate
        ? (student.lastStudyDate instanceof Date ? student.lastStudyDate.toISOString().slice(0, 10) : String(student.lastStudyDate).slice(0, 10))
        : null
      return {
        ...student,
        xp: Number(student.xp) || 0,
        streak: getStreakWeek(student.streak, lastStudyDate).streak,
        isCurrent: student.id === userId,
      }
    })
    .sort((left, right) => right.xp - left.xp || right.streak - left.streak)
    .map((student, index) => ({ ...student, rank: index + 1 })), [data, userId])
  const currentUser = ranking.find(student => student.isCurrent)
  const currentUserXp = currentUser?.xp
  const open = ranking.filter(student => student.xp > 0).length >= MIN_ACTIVE_STUDENTS

  useEffect(() => {
    if (status === 'error') setLoadError(error?.message || 'realtime_subscription_failed')
    else setLoadError('')
  }, [error, setLoadError, status])

  useEffect(() => {
    if (currentUserXp !== undefined) setPointsFromServer(currentUserXp)
  }, [currentUserXp, setPointsFromServer])

  if (status === 'error') return <p role="alert" className="card-panel p-6 text-sm text-red-600">{t('ui.board.liveError')}</p>
  if (!data) return <p role="status" className="card-panel p-6 text-sm text-slate-500">{t('ui.board.connecting')}</p>

  return <>
    {pointsSyncStatus === 'error' && <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{t('ui.board.xpError')}</p>}
    {currentUser && <section className="card-panel flex flex-wrap items-center justify-between gap-3 p-4"><p className="min-w-0 text-sm text-slate-500">{t('ui.nick.yours')} <b className="text-slate-950 dark:text-white">{currentUser.name}</b></p><NicknameEditor/></section>}
    {!open && <section className="card-panel p-6"><h2 className="text-lg font-bold">{t('ui.board.soonTitle')}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{t('ui.board.soonText')}</p></section>}
    {open && <section className="card-panel overflow-hidden">
      <div className="hidden grid-cols-[72px_1fr_140px_140px] border-b border-slate-100 px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 md:grid"><span>{t('ui.board.place')}</span><span>{t('ui.board.student')}</span><span>{t('ui.board.points')}</span><span>Streak</span></div>
      {ranking.length
        ? <div className="space-y-2 p-3 sm:p-4">{ranking.map(student => {
          const medal = podium[student.rank]
          return <div key={student.id} className={`grid grid-cols-[36px_1fr_auto] items-center gap-x-3 gap-y-1 rounded-2xl border p-3 transition md:grid-cols-[56px_1fr_140px_140px] ${student.isCurrent ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-400/20 dark:bg-emerald-500/10' : medal?.row || 'border-transparent bg-slate-50 dark:bg-slate-800/60'}`}>
            <div className="row-span-2 flex items-center md:row-span-1">{medal ? <FaMedal title={t(`ui.board.medal.${student.rank}`)} className={`h-7 w-7 ${medal.icon}`}/> : <b className="w-7 text-center text-sm text-slate-400 md:text-base">#{student.rank}</b>}</div>
            <div className="row-span-2 flex min-w-0 items-center gap-3 md:row-span-1"><StudentAvatar student={student}/><div className="min-w-0"><b className="block truncate">{student.name}</b>{student.isCurrent && <span className="text-xs font-bold text-emerald-600">{t('ui.board.you')}</span>}</div></div>
            <div className="flex items-center justify-end gap-1.5 text-sm font-black text-blue-600 md:justify-start md:gap-2 md:text-base"><FiStar/><span>{formatNumber(student.xp)} XP</span></div>
            <div className="flex items-center justify-end gap-1.5 text-xs font-bold text-orange-500 md:justify-start md:gap-2 md:text-base"><FaFire/><span>{t('ui.daysCount', { count: student.streak })}</span></div>
          </div>
        })}</div>
        : <p className="p-6 text-sm text-slate-500">{t('ui.board.empty')}</p>}
    </section>}

    {currentUser && <section className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-4 rounded-3xl border border-emerald-400/30 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur-xl dark:bg-emerald-950/95 sm:p-5 lg:bottom-3"><div className="min-w-0"><p className="truncate text-[10px] font-bold uppercase tracking-[.2em] text-emerald-400 sm:text-xs sm:tracking-[.25em]">{t('ui.board.yourResult')}</p><h2 className="mt-1 text-xl font-black sm:mt-2 sm:text-2xl">{open ? t('ui.board.rank', { rank: currentUser.rank }) : currentUser.name}</h2><p className="mt-1 hidden text-sm text-slate-300 sm:block">{t('ui.board.hint')}</p></div><div className="flex shrink-0 gap-4 text-right sm:gap-6"><div><p className="text-xs text-slate-400">XP</p><b className="text-xl">{formatNumber(currentUser.xp)}</b></div><div><p className="text-xs text-slate-400">Streak</p><b className="text-xl text-orange-400">{t('ui.daysCount', { count: currentUser.streak })}</b></div></div></section>}
  </>
}

export function LeaderboardPage() {
  const { t } = useTranslation()
  const [sealedQuery, setSealedQuery] = useState(null)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    fetchLeaderboardQuery().then(
      query => { if (active) setSealedQuery(query) },
      error => { if (active) setLoadError(error.message || 'leaderboard_unavailable') },
    )
    return () => { active = false }
  }, [])

  return <div className="space-y-6">
    <section className="hero-panel overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,.16),transparent_35%)]"><div className="flex items-center gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-500 dark:bg-amber-500/15 sm:h-14 sm:w-14"><FaTrophy className="h-7 w-7"/></span><div><p className="eyebrow text-amber-600">Certificate Academy</p><h1 className="page-title">{t('ui.board.title')}</h1><p className="mt-2 text-sm text-slate-500">{t('ui.board.subtitle')}</p></div></div><CupRow/></section>
    {!realtimeClient
      ? <p role="alert" className="card-panel p-6 text-sm text-amber-700">{t('ui.board.notConfigured')}</p>
      : loadError && !sealedQuery
        ? <p role="alert" className="card-panel p-6 text-sm text-red-600">{t('ui.board.loadError')}</p>
        : sealedQuery && <LiveLeaderboard sealedQuery={sealedQuery} setLoadError={setLoadError}/>}
  </div>
}
