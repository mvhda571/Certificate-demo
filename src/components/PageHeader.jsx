import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { HiChatAlt2, HiChevronDown, HiCog, HiLogout, HiMoon, HiQuestionMarkCircle, HiSun, HiUser } from 'react-icons/hi'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Avatar } from './Avatar'
import { BrandLogo } from './BrandLogo'
import { useThemeStore } from '../store/themeStore'
import { useUserStore } from '../store/useUserStore'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Garland, SnowToggle } from './Snow'
import { openTour } from '../utils/tour'
import { AccessChip } from './ProSubscriptionCard'

function getProgramTitle(pathname, profileGrade, t) {
  const selectedGrade = pathname.match(/^\/subjects\/[^/]+\/grade\/(\d+)/)?.[1]
  if (selectedGrade) return t('selectedProgram', { grade: selectedGrade })
  if (/^\/subjects\/[^/]+$/.test(pathname)) return t('chooseGrade')
  if (pathname === '/subjects' || pathname === '/fanlar') return t('chooseSubjectGrade')
  if (pathname.startsWith('/subjects/')) return profileGrade ? t('selectedProgram', { grade: profileGrade }) : t('chooseGrade')
  return t('platform')
}

export function PageHeader() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { darkMode, toggleDarkMode } = useThemeStore()
  const { profile, logout } = useUserStore()
  const [open, setOpen] = useState(false)
  const profileRef = useRef(null)
  const programTitle = useMemo(() => getProgramTitle(pathname, profile.grade?.match(/\d+/)?.[0], t), [pathname, profile.grade, t])
  const handleLogout = async () => {
    try {
      await logout()
      useUserStore.persist.clearStorage()
      sessionStorage.clear()
      setOpen(false)
      navigate('/login', { replace: true })
    } catch {
      toast.error(t('auth.errUnavailable'))
    }
  }
  const handleProfile = () => { setOpen(false); navigate('/profile') }
  useEffect(() => { const closeMenu = event => !profileRef.current?.contains(event.target) && setOpen(false); document.addEventListener('mousedown', closeMenu); return () => document.removeEventListener('mousedown', closeMenu) }, [])

  return <header className="relative z-[999] mb-4 flex items-center sm:mb-6 justify-between overflow-visible rounded-2xl border border-slate-200/70 bg-white/90 px-3 py-3 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-4">
    <div className="flex min-w-0 items-center gap-3"><Link to="/" className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-950 shadow-sm"><BrandLogo className="h-9 w-9"/></span><span className="hidden min-w-0 sm:block"><b className="block truncate text-sm">Certificate Academy</b><span className="block truncate text-xs text-slate-400">{programTitle}</span></span></Link></div>
    <div className="flex items-center gap-2">{profile.role !== 'admin' && <AccessChip/>}<LanguageSwitcher/><SnowToggle/><button onClick={toggleDarkMode} className="icon-button" aria-label={t('toggleTheme')}>{darkMode ? <HiSun/> : <HiMoon/>}</button><div ref={profileRef} className="relative z-[1000]"><button onClick={() => setOpen(value => !value)} className="ml-1 flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-slate-100 dark:hover:bg-slate-800" aria-expanded={open}><Avatar name={profile.name} src={profile.photoURL} className="h-9 w-9 text-sm"/><span className="hidden text-left md:block"><b className="block max-w-32 truncate text-sm">{profile.name}</b><span className="flex items-center gap-1.5 text-[11px] text-slate-400">{profile.role === 'admin' ? t('roleAdmin') : profile.learnerStage ? t(`auth.onboarding.stages.${profile.learnerStage}`) : t('applicant')}</span></span><HiChevronDown className={`hidden h-4 w-4 text-slate-400 transition sm:block ${open ? 'rotate-180' : ''}`}/></button><AnimatePresence>{open && <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92, pointerEvents: 'none' }} transition={{ duration: 0.16, ease: 'easeOut' }} style={{ transformOrigin: 'calc(100% - 28px) -12px' }} className="absolute right-0 top-14 z-[1001] w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-slate-900"><button onClick={handleProfile} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><HiUser/> {t('profile')}</button>{profile.role !== 'admin' && <button onClick={() => { setOpen(false); openTour() }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><HiQuestionMarkCircle/> {t('tour.guide')}</button>}{profile.role !== 'admin' && <Link to="/feedback" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><HiChatAlt2/> {t('ui.writeAdmin')}</Link>}{profile.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10"><HiCog/> Admin paneli</Link>}<button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"><HiLogout/> {t('logout')}</button></motion.div>}</AnimatePresence></div></div>
    <Garland/>
  </header>
}
