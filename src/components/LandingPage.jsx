import { useEffect, useState } from 'react'
import { subjects } from '../data/curriculum'
import { SubjectRequestForm } from './SubjectRequestForm'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { FiArrowRight, FiAward, FiBriefcase, FiCalendar, FiCheck, FiChevronDown, FiInstagram, FiMail, FiMenu, FiMic, FiMoon, FiRadio, FiSend, FiSun, FiTarget, FiUser, FiUserPlus, FiUsers, FiX, FiZap } from 'react-icons/fi'
import { useThemeStore } from '../store/themeStore'
import { Garland, SnowToggle } from './Snow'
import { BrandLogo } from './BrandLogo'
import { Nishon } from './nishon/Nishon'
import { LanguageSwitcher } from './LanguageSwitcher'
import { LEGAL_LINKS } from '../config/legal'
import { BOT_URL, SOCIAL_LINKS } from '../config/social'

// Ochiq statik sahifalar (scripts/build-static.mjs): [manzil oxiri, fan nomi kaliti]
const EXAM_PAGES = [['matematika', 'matematika'], ['ona-tili', 'ona-tili-adabiyot'], ['tarix', 'tarix'], ['fizika', 'fizika'], ['kimyo', 'kimyo'], ['biologiya', 'biologiya'], ['huquq', 'huquq']]

// Fan rasmlari kod ichiga joylanadi: eski kesh yoki yo'q fayl sabab rasm siniq ko'rinmaydi.
const SUBJECT_IMAGES = import.meta.glob('../assets/subjects/*.svg', { eager: true, query: '?inline', import: 'default' })

// Kirishdan oldingi tanishtiruv sahifasi. Tartib: header → hero → qanday ishlaydi → imkoniyatlar (tablar)
// → raqamlar → kimlar uchun → fanlar → narxlar → FAQ → CTA → footer.
const AUDIENCE_ICONS = [FiUsers, FiAward, FiCheck, FiBriefcase]
const STEP_ICONS = [FiUserPlus, FiTarget, FiCalendar]
const STEP_TONES = [
  { badge: 'from-violet-500 to-fuchsia-500', panel: 'from-violet-100/80 via-white to-fuchsia-50 dark:from-violet-500/15 dark:via-slate-900 dark:to-fuchsia-500/10', glow: 'group-hover:shadow-violet-500/20', text: 'text-violet-600 dark:text-violet-300' },
  { badge: 'from-emerald-500 to-teal-500', panel: 'from-emerald-100/80 via-white to-teal-50 dark:from-emerald-500/15 dark:via-slate-900 dark:to-teal-500/10', glow: 'group-hover:shadow-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-300' },
  { badge: 'from-sky-500 to-indigo-500', panel: 'from-sky-100/80 via-white to-indigo-50 dark:from-sky-500/15 dark:via-slate-900 dark:to-indigo-500/10', glow: 'group-hover:shadow-sky-500/20', text: 'text-sky-600 dark:text-sky-300' },
]
const MOCK = 'rounded-2xl bg-white/90 shadow-sm ring-1 ring-slate-900/5 dark:bg-slate-800/90 dark:ring-white/10'
const BAR = 'h-2 rounded-full bg-slate-200 dark:bg-slate-700'

// Har qadamning mini-ekrani — sichqoncha kelganda (group-hover) jonlanadi; reduced-motion'da harakatsiz.
function StepMock({ index, subjects, t }) {
  const tone = STEP_TONES[index]
  if (index === 0) return <div className={`${MOCK} w-full max-w-[220px] p-3.5`}>
    <div className="flex items-center gap-3"><span className={`grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br ${tone.badge} text-white`}><FiUserPlus className="h-4 w-4"/></span><div className="flex-1 space-y-1.5"><div className={`${BAR} w-3/4`}/><div className={`${BAR} w-1/2 opacity-60`}/></div></div>
    <div className="mt-3 space-y-1.5"><div className="h-6 rounded-lg border border-slate-200 dark:border-slate-700"/><div className="h-6 rounded-lg border border-slate-200 dark:border-slate-700"/></div>
    <div className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-slate-950 py-2 text-[11px] font-semibold text-white transition duration-300 motion-safe:group-hover:scale-[1.04] dark:bg-white dark:text-slate-950"><span className="font-black">G</span> Google</div>
  </div>
  if (index === 1) return <div className="flex w-full max-w-[230px] flex-col gap-2.5">
    {subjects.slice(0, 3).map((subject, i) => <div key={subject.id} className={`${MOCK} flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition duration-500 ${i === 1 ? 'ml-5 motion-safe:group-hover:-translate-x-2' : 'motion-safe:group-hover:translate-x-2'}`} style={{ transitionDelay: `${i * 60}ms` }}>
      <span className={`h-6 w-6 shrink-0 rounded-lg bg-gradient-to-br ${subject.color}`}/><span className="truncate">{t(`auth.onboarding.subjects.${subject.id}`, subject.title)}</span>
      <FiCheck className={`ml-auto h-4 w-4 shrink-0 ${tone.text} transition duration-300 motion-safe:group-hover:scale-125`}/>
    </div>)}
  </div>
  const bars = [35, 55, 40, 70, 60, 85, 100]
  return <div className={`${MOCK} w-full max-w-[230px] p-4`}>
    <div className="flex items-center justify-between"><div className={`${BAR} w-20`}/><span className="flex items-center gap-1 text-xs font-bold text-orange-500"><FiZap className="h-4 w-4 transition duration-300 motion-safe:group-hover:scale-125 motion-safe:group-hover:-rotate-12"/>7</span></div>
    <div className="mt-4 flex h-20 items-end gap-1.5">{bars.map((height, i) => <span key={i} className={`flex-1 origin-bottom rounded-md bg-gradient-to-t ${tone.badge} transition-transform duration-500 motion-safe:scale-y-75 motion-safe:group-hover:scale-y-100 ${i < 6 ? 'opacity-70' : ''}`} style={{ height: `${height}%`, transitionDelay: `${i * 50}ms` }}/>)}</div>
  </div>
}
const YEAR = new Date().getFullYear()
const SOCIAL_ICONS = { bot: FiSend, channel: FiRadio, instagram: FiInstagram, admin: FiUser, email: FiMail }
// mailto yangi oynada ochilsa, ba'zi brauzerlarda bo'sh tab qoladi
const linkProps = url => url.startsWith('mailto:') ? { href: url } : { href: url, target: '_blank', rel: 'noopener noreferrer' }
const WRAP = 'mx-auto w-full max-w-[1308px] px-5'
const H2 = 'text-center text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl'
const CARD = 'snow-box rounded-[32px] border border-white/70 bg-white/70 backdrop-blur dark:border-white/10 dark:bg-slate-900/70'
const DARK_BTN = 'inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-8 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200'

function Reveal({ children, delay = 0, className = '' }) {
  const reduce = useReducedMotion()
  return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay, ease: 'easeOut' }}>{children}</motion.div>
}

function list(t, key) {
  const value = t(key, { returnObjects: true })
  return Array.isArray(value) ? value : []
}

// Har bir imkoniyat uchun kichik "ekran" maketi — rasm o'rniga, CSP faqat o'z manbalarimizga ruxsat beradi.
function TabVisual({ index }) {
  const { t } = useTranslation()
  if (index === 0) return <div className="space-y-2">
    <p className="text-xs font-semibold text-emerald-300">{t('landing.preview.topic')}</p>
    <p className="font-semibold text-white">{t('landing.preview.question')}</p>
    {['A', 'B', 'C'].map((letter, i) => <div key={letter} className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-sm ${i === 1 ? 'border-emerald-400 bg-emerald-400/10 font-semibold text-emerald-200' : 'border-white/10 text-white/50'}`}>
      <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${i === 1 ? 'bg-emerald-400 text-slate-950' : 'bg-white/10'}`}>{i === 1 ? <FiCheck/> : letter}</span>
      {i === 1 ? t('landing.preview.answer') : <span className="h-2 w-24 rounded-full bg-white/10"/>}
    </div>)}
  </div>
  if (index === 1) return <div className="space-y-3 text-sm">
    <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-violet-500 px-4 py-2.5 text-white">{t('landing.preview.question')}</p>
    <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-2.5 text-white/90">{t('landing.preview.answer')} — <span className="text-white/50">…</span></p>
    <div className="flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2 text-white/40"><span className="h-2 flex-1 rounded-full bg-white/10"/><FiMic/><FiSend className="text-violet-300"/></div>
  </div>
  if (index === 2) return <div className="space-y-3">
    <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">{t('landing.preview.topic')}</p>
    {[92, 78, 85, 60].map((width, i) => <span key={i} className="block h-2.5 rounded-full bg-white/15" style={{ width: `${width}%` }}/>)}
    <div className="flex gap-2 pt-1">{['1904', '1917', '1924'].map(year => <span key={year} className="rounded-lg bg-sky-400/15 px-2.5 py-1 text-xs font-semibold text-sky-200">{year}</span>)}</div>
  </div>
  return <div className="flex items-center gap-5">
    <span className="grid h-24 w-24 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 text-4xl font-bold text-slate-950 shadow-lg shadow-orange-500/30">A+</span>
    <div className="flex-1 space-y-2"><p className="text-sm font-semibold text-white">{t('landing.preview.progress')}</p><span className="block h-2.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full w-[93%] rounded-full bg-gradient-to-r from-amber-300 to-orange-500"/></span><p className="text-xs text-white/50">93%</p></div>
  </div>
}

// Slaydlar: imtihon, AI Tutor, ...
const SLIDE_MOODS = ['salom', 'oyla', 'topdi', 'imtihon']

function HeroCard({ items, active }) {
  const reduce = useReducedMotion()
  const item = items[active]
  if (!item) return null
  return <div className="snow-box relative overflow-hidden rounded-[28px] bg-slate-950 p-6 shadow-2xl shadow-violet-900/20 sm:p-8 lg:min-h-[360px]">
    <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-500/30 blur-3xl"/>
    <div aria-hidden="true" className="absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl"/>
    <div className="relative flex items-center gap-3">
      <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl bg-white/10"><BrandLogo className="h-9 w-9"/></span>
      <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">{active + 1} / {items.length}</span>
    </div>
    <motion.div key={active} initial={reduce ? false : { opacity: 0.2, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="relative mt-6 grid gap-6 sm:grid-cols-[1fr_1.1fr] sm:items-center">
        <div>
          <Nishon mood={SLIDE_MOODS[active] || 'salom'} className="h-36 w-auto sm:h-40"/>
          <p className="mt-4 text-2xl font-semibold leading-tight text-white sm:text-3xl">{item.tab}</p>
          <p className="mt-2 text-sm leading-6 text-white/60">{item.title}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><TabVisual index={active}/></div>
    </motion.div>
  </div>
}

export function LandingPage({ onStart, onLogin, onDemo }) {
  const { t } = useTranslation()
  const { darkMode, toggleDarkMode } = useThemeStore()
  const reduce = useReducedMotion()
  const [faqOpen, setFaqOpen] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [slide, setSlide] = useState(0)
  const [tab, setTab] = useState(0)
  const tabs = list(t, 'landing.tabs.items')
  const audience = list(t, 'landing.audience.items')
  const steps = list(t, 'landing.steps.items')
  const stats = list(t, 'landing.stats')
  const faq = list(t, 'landing.faq.items')
  const activeSubjects = subjects.filter(subject => subject.active)
  const plans = [
    { key: 'trial', period: t('landing.pricing.days') },
    { key: 'standard', period: t('landing.pricing.perMonth'), badge: t('landing.pricing.popular'), highlighted: true },
    { key: 'pro', period: t('landing.pricing.perMonth'), badge: t('landing.pricing.discount'), oldPrice: t('landing.pricing.pro.oldPrice') },
  ]
  const nav = [['top', 'home'], ['subjects', 'subjects'], ['features', 'features'], ['pricing', 'pricing'], ['faq', 'faq']]
  const title = t('landing.hero.title')
  const accent = t('landing.hero.accent')
  const [before, after] = title.includes(accent) ? title.split(accent) : ['', title]
  const currentTab = tabs[tab]

  useEffect(() => {
    if (reduce || tabs.length < 2) return undefined
    const timer = setInterval(() => setSlide(value => (value + 1) % tabs.length), 5000)
    return () => clearInterval(timer)
  }, [reduce, tabs.length])

  const navLinks = className => nav.map(([id, key]) => <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)} className={className}>{t(`landing.nav.${key}`)}</a>)

  return <div data-snow-root className="winter-bg fixed inset-0 z-[100] overflow-y-auto overflow-x-hidden scroll-smooth bg-[#f7f7fb] text-slate-950 dark:bg-slate-950 dark:text-white">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-violet-300/40 blur-[120px] dark:bg-violet-600/20"/>
      <div className="absolute -right-32 top-40 h-[480px] w-[480px] rounded-full bg-emerald-200/50 blur-[120px] dark:bg-emerald-600/10"/>
      <div className="absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-sky-200/40 blur-[120px] dark:bg-sky-600/10"/>
    </div>

    <header className="fixed inset-x-0 top-0 z-30 bg-white/60 backdrop-blur-xl dark:bg-slate-950/60">
      <div className={`${WRAP} flex h-20 items-center justify-between gap-3`}>
        <a href="#top" className="flex items-center gap-2.5" aria-label="Certificate Academy"><span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-slate-950 shadow"><BrandLogo className="h-9 w-9"/></span><b className="hidden font-semibold sm:block">Certificate Academy</b></a>
        <nav className="hidden items-center gap-8 text-sm text-slate-700 dark:text-slate-300 lg:flex">{navLinks('transition hover:text-violet-600')}</nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher/>
          <SnowToggle/>
          <button type="button" onClick={toggleDarkMode} aria-label={darkMode ? t('auth.themeLight') : t('auth.themeDark')} className="grid h-10 w-10 place-items-center rounded-xl bg-white/80 text-slate-600 transition hover:bg-white dark:bg-slate-800 dark:text-slate-200">{darkMode ? <FiSun className="text-amber-400"/> : <FiMoon/>}</button>
          <button type="button" onClick={onLogin} className="hidden rounded-xl bg-slate-950 px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 sm:block">{t('landing.nav.login')}</button>
          <button type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-label={t('landing.nav.menu')} className="grid h-10 w-10 place-items-center rounded-xl text-xl lg:hidden">{menuOpen ? <FiX/> : <FiMenu/>}</button>
        </div>
      </div>
      <AnimatePresence>
        {menuOpen && <motion.nav initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-slate-200/60 lg:hidden dark:border-white/10">
          <div className={`${WRAP} flex flex-col gap-1 py-4 text-base font-medium`}>
            {navLinks('rounded-xl px-3 py-3 hover:bg-white/80 dark:hover:bg-slate-800')}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setMenuOpen(false); onLogin() }} className="btn-secondary">{t('landing.nav.login')}</button>
              <button type="button" onClick={() => { setMenuOpen(false); onStart() }} className={`${DARK_BTN} py-3`}>{t('landing.nav.start')}</button>
            </div>
          </div>
        </motion.nav>}
      </AnimatePresence>
      {!menuOpen && <Garland/>}
    </header>

    <main className="relative pt-20">
      <span id="top" className="absolute top-0"/>
      <section className={`${WRAP} flex flex-col gap-10 py-10 lg:min-h-[calc(100vh-5rem)] lg:justify-center lg:py-16`}>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <motion.span initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm dark:bg-white/10 dark:text-slate-200"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500"/>{t('landing.hero.badge')}</motion.span>
            <motion.h1 initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5 }} className="mt-5 text-4xl font-semibold leading-[1.15] tracking-tight sm:text-5xl lg:text-[56px]">{before}<span className="text-violet-600 dark:text-violet-400">{title.includes(accent) ? accent : ''}</span>{after}</motion.h1>
            <motion.p initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.5 }} className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8">{t('landing.hero.subtitle')}</motion.p>
            <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24, duration: 0.5 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onStart} className={DARK_BTN}>{t('landing.hero.primary')} <FiArrowRight/></button>
              <button type="button" onClick={onDemo} className="inline-flex items-center justify-center rounded-xl bg-white/80 px-8 py-4 text-sm font-semibold text-slate-800 transition hover:bg-white dark:bg-white/10 dark:text-white">{t('landing.hero.demo')}</button>
            </motion.div>
            <p className="mt-3 text-sm text-slate-500">{t('landing.hero.note')} · <button type="button" onClick={onLogin} className="font-semibold text-slate-800 underline underline-offset-4 dark:text-slate-200">{t('landing.hero.secondary')}</button></p>
          </div>
          <motion.div initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.6 }}>
            <HeroCard items={tabs} active={slide}/>
            <div className="mt-5 flex gap-2" role="tablist" aria-label={t('landing.tabs.title')}>
              {tabs.map((item, index) => <button key={item.tab} type="button" role="tab" aria-selected={slide === index} aria-label={item.tab} onClick={() => setSlide(index)} className="group py-2"><span className={`block h-1 w-10 rounded-full transition sm:w-14 ${slide === index ? 'bg-slate-950 dark:bg-white' : 'bg-slate-300 group-hover:bg-slate-400 dark:bg-slate-700'}`}/></button>)}
            </div>
          </motion.div>
        </div>
        <div className="flex flex-wrap gap-2.5">{activeSubjects.map(subject => <a key={subject.id} href="#subjects" className="rounded-full bg-white/80 px-5 py-2 text-sm text-slate-800 shadow-sm transition hover:bg-white dark:bg-white/10 dark:text-slate-200">{t(`auth.onboarding.subjects.${subject.id}`, subject.title)}</a>)}</div>
      </section>

      <section className={`${WRAP} mb-20 sm:mb-32`}>
        <Reveal><h2 className={H2}>{t('landing.steps.title')}</h2></Reveal>
        <ol className="relative mt-10 grid gap-6 pl-12 sm:mt-14 md:grid-cols-3 md:pl-0 md:pt-14">
          {/* Qadamlarni bog'lovchi chiziq: mobilda chapda tik, kompyuterda tepada gorizontal */}
          <span aria-hidden="true" className="absolute bottom-8 left-[19px] top-8 w-px border-l-2 border-dashed border-slate-300 dark:border-slate-700 md:bottom-auto md:left-[16.66%] md:right-[16.66%] md:top-[19px] md:h-px md:w-auto md:border-l-0 md:border-t-2"/>
          {steps.map((item, index) => {
            const Icon = STEP_ICONS[index] || FiCheck
            const tone = STEP_TONES[index] || STEP_TONES[0]
            return <li key={item.title} className="group relative">
              <span className={`absolute -left-12 top-6 z-10 grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br ${tone.badge} text-sm font-bold text-white shadow-lg ring-4 ring-white transition duration-500 motion-safe:group-hover:rotate-[360deg] motion-safe:group-hover:scale-110 dark:ring-slate-950 md:-top-14 md:left-1/2 md:-translate-x-1/2`}>{index + 1}</span>
              <Reveal delay={index * 0.12} className="h-full"><article className={`${CARD} flex h-full flex-col overflow-hidden p-6 shadow-sm transition duration-300 motion-safe:group-hover:-translate-y-2 group-hover:shadow-2xl ${tone.glow} sm:p-7`}>
                <div className={`grid h-48 place-items-center rounded-3xl bg-gradient-to-br ${tone.panel} p-4`}><StepMock index={index} subjects={activeSubjects} t={t}/></div>
                <div className="mt-6 flex items-center gap-2.5"><Icon className={`h-5 w-5 shrink-0 ${tone.text}`}/><h3 className="text-xl font-semibold leading-snug">{item.title}</h3></div>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.text}</p>
              </article></Reveal>
            </li>
          })}
        </ol>
      </section>

      <section id="features" className={`${WRAP} mb-20 scroll-mt-24 sm:mb-32`}>
        <Reveal><h2 className={H2}>{t('landing.tabs.title')}</h2></Reveal>
        <Reveal className={`${CARD} mt-10 p-4 sm:mt-14 sm:p-8`}>
          <div className="flex gap-1 overflow-x-auto rounded-full [scrollbar-width:none] bg-slate-100 p-1 dark:bg-slate-800" role="tablist">
            {tabs.map((item, index) => <button key={item.tab} type="button" role="tab" aria-selected={tab === index} onClick={() => setTab(index)} className={`flex-1 whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition ${tab === index ? 'bg-slate-950 font-semibold text-white dark:bg-white dark:text-slate-950' : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'}`}>{item.tab}</button>)}
          </div>
          {currentTab && <div className="mt-8 grid items-center gap-8 lg:grid-cols-2 lg:px-6">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{currentTab.title}</h3>
              <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{currentTab.text}</p>
              <ul className="mt-5 space-y-2.5 text-sm">{(currentTab.points || []).map(point => <li key={point} className="flex items-start gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15"><FiCheck className="h-3 w-3"/></span>{point}</li>)}</ul>
              <button type="button" onClick={onStart} className={`${DARK_BTN} mt-8 w-full sm:w-auto`}>{t('landing.tabs.cta')} <FiArrowRight/></button>
            </div>
            <div className="rounded-[28px] bg-slate-950 p-6 sm:p-8"><TabVisual index={tab}/></div>
          </div>}
        </Reveal>
      </section>

      <section className={`${WRAP} mb-20 sm:mb-32`}>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {stats.map((stat, index) => <Reveal key={stat.label} delay={index * 0.06} className={`${CARD} rounded-[24px] px-4 py-8 text-center sm:py-10`}><p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p><p className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">{stat.value}</p></Reveal>)}
        </div>
      </section>

      <section className={`${WRAP} mb-20 sm:mb-32`}>
        <Reveal><h2 className={H2}>{t('landing.audience.title')}</h2></Reveal>
        <Reveal className={`${CARD} mt-10 grid gap-2 p-4 sm:mt-14 sm:grid-cols-2 sm:p-8 lg:grid-cols-4`}>
          {audience.map((item, index) => {
            const Icon = AUDIENCE_ICONS[index] || FiUsers
            return <article key={item.title} className="rounded-3xl p-5 text-center transition hover:bg-white dark:hover:bg-white/5"><Icon className="mx-auto h-9 w-9 text-slate-400"/><h3 className="mt-4 font-semibold">{item.title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.text}</p></article>
          })}
        </Reveal>
      </section>

      <section id="subjects" className="mb-20 scroll-mt-24 sm:mb-32">
        <div className={WRAP}><Reveal><h2 className={H2}>{t('landing.subjects.title')}</h2><p className="mt-3 text-center text-slate-500">{t('landing.subjects.subtitle')}</p></Reveal></div>
        <div className={`${WRAP} mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 sm:mt-14`}>
          {activeSubjects.map(subject => <article key={subject.id} className={`${CARD} w-[78%] shrink-0 snap-start overflow-hidden rounded-[28px] sm:w-[320px]`}>
            <div className={`grid h-40 place-items-center bg-gradient-to-br ${subject.color} px-4 py-3`}><img src={SUBJECT_IMAGES[`../assets/subjects/${subject.id}.svg`]} alt={t(`landing.subjects.alt.${subject.id}`, '')} width="320" height="160" loading="lazy" decoding="async" className="subject-float h-full w-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,.18)]"/></div>
            <div className="p-5"><h3 className="text-lg font-semibold">{t(`auth.onboarding.subjects.${subject.id}`, subject.title)}</h3><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t(`landing.subjects.short.${subject.id}`, subject.short)}</p></div>
          </article>)}
        </div>
        <div className={`${WRAP} mt-6 max-w-3xl`}><SubjectRequestForm/></div>
      </section>

      <section id="pricing" className={`${WRAP} mb-20 scroll-mt-24 sm:mb-32`}>
        <Reveal className="mx-auto max-w-2xl"><h2 className={H2}>{t('landing.pricing.title')}</h2><p className="mt-3 text-center text-slate-500">{t('landing.pricing.subtitle')}</p></Reveal>
        <div className="mx-auto mt-10 grid max-w-md gap-7 sm:mt-14 lg:max-w-6xl lg:grid-cols-3 lg:gap-5">
          {plans.map((plan, index) => <Reveal key={plan.key} delay={index * 0.08} className="relative">
            {/* Belgi kartadan tashqarida va qor qatlamidan (z-15) yuqorida: qor yozuvni yopmaydi. */}
            {plan.badge && <span className={`absolute -top-3 left-7 z-20 rounded-full px-3 py-1 text-xs font-semibold text-white ${plan.key === 'pro' ? 'bg-orange-600' : 'bg-violet-500'}`}>{plan.badge}</span>}
            <article className={`relative flex h-full flex-col rounded-[32px] p-7 ${plan.highlighted ? 'bg-slate-950 text-white shadow-2xl shadow-violet-900/20 dark:ring-1 dark:ring-white/15' : CARD}`}>
              <h3 className="text-lg font-semibold">{t(`landing.pricing.${plan.key}.name`)}</h3>
              {plan.oldPrice && <p className="mt-3 text-sm text-slate-500"><span className="sr-only">{t('sub.oldPrice')} </span><s>{plan.oldPrice}</s></p>}
              <p className={plan.oldPrice ? '' : 'mt-3'}><span className="text-3xl font-semibold">{t(`landing.pricing.${plan.key}.price`)}</span>{plan.period && <span className={plan.highlighted ? 'text-white/60' : 'text-slate-500'}> / {plan.period}</span>}</p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">{list(t, `landing.pricing.${plan.key}.features`).map(feature => <li key={feature} className="flex items-start gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15"><FiCheck className="h-3 w-3"/></span>{feature}</li>)}</ul>
              <button type="button" onClick={onStart} className={`mt-7 inline-flex w-full items-center justify-center rounded-xl px-6 py-3.5 text-sm font-semibold transition ${plan.highlighted ? 'bg-white text-slate-950 hover:bg-slate-200' : 'bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950'}`}>{t('landing.hero.primary')}</button>
            </article>
          </Reveal>)}
        </div>
      </section>

      <section id="faq" className={`${WRAP} mb-20 max-w-3xl scroll-mt-24 sm:mb-32`}>
        <Reveal><h2 className={H2}>{t('landing.faq.title')}</h2></Reveal>
        <div className="mt-10 space-y-3">
          {faq.map((item, index) => <Reveal key={item.q} delay={index * 0.04}><div className={`${CARD} rounded-3xl`}>
            <button type="button" aria-expanded={faqOpen === index} onClick={() => setFaqOpen(faqOpen === index ? -1 : index)} className="flex w-full items-center justify-between gap-3 px-6 py-5 text-left font-semibold">{item.q}<FiChevronDown className={`shrink-0 transition ${faqOpen === index ? 'rotate-180' : ''}`}/></button>
            {faqOpen === index && <p className="px-6 pb-5 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.a}</p>}
          </div></Reveal>)}
        </div>
      </section>

      <section id="telegram" className={`${WRAP} mb-20 max-w-4xl scroll-mt-24`}>
        <Reveal className={`${CARD} flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:p-8`}>
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#229ED9] text-2xl text-white shadow-lg shadow-sky-500/30"><FiSend/></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#229ED9]">{t('landing.telegram.badge')}</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">{t('landing.telegram.title')}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{t('landing.telegram.text')}</p>
            <div className="mt-3 flex flex-wrap gap-2">{list(t, 'landing.telegram.items').map(item => <span key={item} className="rounded-full bg-sky-50 px-3 py-1 text-xs text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">{item}</span>)}</div>
            <div className="mt-4 flex flex-wrap gap-2">{SOCIAL_LINKS.filter(link => link.id !== 'bot').map(({ id, url, handle }) => { const Icon = SOCIAL_ICONS[id]; return <a key={id} {...linkProps(url)} aria-label={`${t(`landing.social.${id}`)}: ${handle}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"><Icon className="shrink-0"/><span className="truncate">{t(`landing.social.${id}`)}</span></a> })}</div>
          </div>
          <a href={BOT_URL} target="_blank" rel="noopener noreferrer" aria-label={`${t('landing.social.bot')}: ${SOCIAL_LINKS[0].handle}`} className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1c8cc2] sm:w-auto">{t('landing.telegram.button')} <FiArrowRight/></a>
        </Reveal>
      </section>

      <section className={`${WRAP} pb-20 pt-10`}>
        <Reveal className="relative rounded-[32px] bg-[#1c1c1c] px-6 pb-14 pt-20 text-center text-white sm:pb-20 sm:pt-24">
          <span className="absolute left-1/2 top-0 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white shadow-xl"><span className="grid h-14 w-14 place-items-center overflow-hidden rounded-2xl bg-slate-950"><BrandLogo className="h-12 w-12"/></span></span>
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">{t('landing.cta.title')}</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/60">{t('landing.cta.text')}</p>
          <button type="button" onClick={onStart} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-10 py-4 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:bg-slate-100">{t('landing.cta.button')} <FiZap/></button>
        </Reveal>
      </section>
    </main>

    <footer className="relative rounded-t-[48px] bg-[#05060f] pb-10 pt-12 text-white">
      <div className={`${WRAP} flex flex-col items-center gap-8 lg:flex-row lg:justify-between`}>
        <a href="#top" aria-label="Certificate Academy" className="grid h-20 w-20 place-items-center rounded-full bg-white"><span className="grid h-12 w-12 place-items-center overflow-hidden rounded-xl bg-slate-950"><BrandLogo className="h-10 w-10"/></span></a>
        <nav className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm">{navLinks('text-white/80 transition hover:text-white')}</nav>
        <div className="flex flex-wrap justify-center gap-3">{SOCIAL_LINKS.map(({ id, url, handle }) => { const Icon = SOCIAL_ICONS[id]; return <a key={id} {...linkProps(url)} aria-label={`${t(`landing.social.${id}`)}: ${handle}`} title={t(`landing.social.${id}`)} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"><Icon/></a> })}</div>
      </div>
      <div className={`${WRAP} mt-10 space-y-2 text-center text-xs text-white/50`}>
        <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"><span>{t('landing.contact')}:</span>{SOCIAL_LINKS.map(({ id, url, handle }) => { const Icon = SOCIAL_ICONS[id]; return <a key={id} {...linkProps(url)} aria-label={`${t(`landing.social.${id}`)}: ${handle}`} className="inline-flex items-center gap-1.5 text-white/80 hover:underline"><Icon className="shrink-0"/>{t(`landing.social.${id}`)}</a> })}</p>
        <nav aria-label={t('auth.heroEyebrow')} className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"><a href="/milliy-sertifikat" className="font-semibold text-white hover:underline">{t('auth.heroEyebrow')}</a>{EXAM_PAGES.map(([slug, key]) => <a key={slug} href={`/milliy-sertifikat/${slug}`} className="text-white/80 hover:underline">{t(`auth.onboarding.subjects.${key}`)}</a>)}</nav>
        <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">{LEGAL_LINKS.map(([href, key]) => <a key={href} href={href} className="text-white/80 hover:underline">{t(`legal.${key}`)}</a>)}</p>
        <p>Certificate Academy · {t('landing.footer')} · © {YEAR}</p>
      </div>
    </footer>
  </div>
}
