import { useState } from 'react'
import { subjects } from '../data/curriculum'
import { SubjectRequestForm } from './SubjectRequestForm'
import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { FiAlertCircle, FiArrowRight, FiAward, FiBookOpen, FiBriefcase, FiCalendar, FiCheck, FiChevronDown, FiGrid, FiMessageCircle, FiMoon, FiSun, FiTarget, FiTrendingUp, FiUserPlus, FiUsers, FiZap } from 'react-icons/fi'
import { useThemeStore } from '../store/themeStore'
import { BrandLogo } from './BrandLogo'
import { LanguageSwitcher } from './LanguageSwitcher'

// Kirishdan oldingi tanishtiruv sahifasi: platforma nima, kim uchun, narxlar, qanday boshlash.
const FEATURE_ICONS = [FiBookOpen, FiTarget, FiMessageCircle, FiGrid, FiAlertCircle, FiTrendingUp]
const AUDIENCE_ICONS = [FiUsers, FiAward, FiCheck, FiBriefcase]
const STEP_ICONS = [FiUserPlus, FiTarget, FiCalendar]
const YEAR = new Date().getFullYear()
const BOT = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'certificate_academy_bot'

function Reveal({ children, delay = 0, className = '' }) {
  const reduce = useReducedMotion()
  return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay, ease: 'easeOut' }}>{children}</motion.div>
}

function list(t, key) {
  const value = t(key, { returnObjects: true })
  return Array.isArray(value) ? value : []
}

function Preview() {
  const { t } = useTranslation()
  const reduce = useReducedMotion()
  const float = (distance, duration) => reduce ? {} : { animate: { y: [0, -distance, 0] }, transition: { duration, repeat: Infinity, ease: 'easeInOut' } }
  return <div className="relative mx-auto w-full max-w-md">
    <motion.div {...float(10, 6)} className="relative rounded-[28px] border border-white/60 bg-white/90 p-5 shadow-2xl shadow-emerald-900/10 backdrop-blur dark:border-white/10 dark:bg-slate-900/90">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{t('landing.preview.progress')}</p>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">68%</span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><motion.span className="block h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" initial={{ width: reduce ? '68%' : '8%' }} animate={{ width: '68%' }} transition={{ duration: 1.6, ease: 'easeOut', delay: 0.4 }}/></div>
      <div className="mt-5 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{t('landing.preview.topic')}</p>
        <p className="mt-1 font-bold text-slate-900 dark:text-white">{t('landing.preview.question')}</p>
        <div className="mt-3 space-y-2">
          {['A', 'B', 'C'].map((letter, index) => <div key={letter} className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-sm ${index === 1 ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-black ${index === 1 ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{index === 1 ? <FiCheck/> : letter}</span>
            {index === 1 ? t('landing.preview.answer') : <span className="h-2 w-28 rounded-full bg-slate-200 dark:bg-slate-700"/>}
          </div>)}
        </div>
      </div>
    </motion.div>
    <motion.div {...float(14, 4.5)} className="absolute -left-4 -top-6 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-bold text-orange-600 shadow-xl dark:bg-slate-800 sm:-left-10">🔥 {t('landing.preview.streak')}</motion.div>
    <motion.div {...float(12, 5.2)} className="absolute -bottom-5 -right-3 flex items-center gap-2 rounded-2xl bg-slate-950 px-3 py-2 text-sm font-black text-amber-300 shadow-xl sm:-right-8"><FiZap/> {t('landing.preview.xp')}</motion.div>
  </div>
}

export function LandingPage({ onStart, onLogin }) {
  const { t } = useTranslation()
  const { darkMode, toggleDarkMode } = useThemeStore()
  const reduce = useReducedMotion()
  const [faqOpen, setFaqOpen] = useState(0)
  const features = list(t, 'landing.features.items')
  const audience = list(t, 'landing.audience.items')
  const steps = list(t, 'landing.steps.items')
  const stats = list(t, 'landing.stats')
  const faq = list(t, 'landing.faq.items')
  const plans = [
    { key: 'trial', period: t('landing.pricing.days') },
    { key: 'standard', period: t('landing.pricing.perMonth'), badge: t('landing.pricing.popular'), highlighted: true },
  ]

  return <div className="fixed inset-0 z-[100] overflow-y-auto overflow-x-hidden bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-white">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden">
      <motion.div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-emerald-400/30 blur-3xl dark:bg-emerald-500/20" animate={reduce ? undefined : { x: [0, 60, 0], y: [0, 40, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}/>
      <motion.div className="absolute -right-24 top-20 h-[380px] w-[380px] rounded-full bg-blue-400/25 blur-3xl dark:bg-blue-500/20" animate={reduce ? undefined : { x: [0, -50, 0], y: [0, 60, 0] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}/>
    </div>

    <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/70 backdrop-blur-md dark:border-white/5 dark:bg-slate-950/70">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-slate-950 shadow"><BrandLogo className="h-9 w-9"/></span><b className="hidden sm:block">Certificate Academy</b></div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher/>
          <button type="button" onClick={toggleDarkMode} aria-label={darkMode ? t('auth.themeLight') : t('auth.themeDark')} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200">{darkMode ? <FiSun className="text-amber-400"/> : <FiMoon/>}</button>
          <button type="button" onClick={onLogin} className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 sm:block">{t('landing.nav.login')}</button>
          <button type="button" onClick={onStart} className="btn-primary px-4 py-2.5 text-sm">{t('landing.nav.start')}</button>
        </div>
      </div>
    </header>

    <main className="relative">
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:pt-20">
        <div>
          <motion.span initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-emerald-700 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500"/>{t('landing.hero.badge')}</motion.span>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5 }} className="mt-5 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"><span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-blue-600 bg-clip-text text-transparent">{t('landing.hero.title')}</span></motion.h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.5 }} className="mt-5 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-300">{t('landing.hero.subtitle')}</motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24, duration: 0.5 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={onStart} className="btn-primary justify-center px-6 py-3.5 text-base shadow-lg shadow-emerald-500/25">{t('landing.hero.primary')} <FiArrowRight/></button>
            <button type="button" onClick={onLogin} className="btn-secondary justify-center px-6 py-3.5 text-base">{t('landing.hero.secondary')}</button>
          </motion.div>
          <p className="mt-3 text-sm text-slate-500">{t('landing.hero.note')}</p>
        </div>
        <motion.div initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.6 }} className="px-6 lg:px-0"><Preview/></motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-900/70 sm:p-6 lg:grid-cols-4">
          {stats.map((stat, index) => <Reveal key={stat.label} delay={index * 0.06} className="text-center"><p className="text-3xl font-black text-emerald-600 sm:text-4xl">{stat.value}</p><p className="mt-1 text-sm text-slate-500">{stat.label}</p></Reveal>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center"><h2 className="text-3xl font-black sm:text-4xl">{t('landing.features.title')}</h2><p className="mt-3 text-slate-500">{t('landing.features.subtitle')}</p></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((item, index) => {
            const Icon = FEATURE_ICONS[index] || FiCheck
            return <Reveal key={item.title} delay={index * 0.05}><article className="group h-full rounded-3xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20 transition group-hover:scale-110"><Icon className="h-5 w-5"/></span>
              <h3 className="mt-5 text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.text}</p>
            </article></Reveal>
          })}
        </div>
      </section>

      <section className="bg-white py-20 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal><h2 className="text-center text-3xl font-black sm:text-4xl">{t('landing.audience.title')}</h2></Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {audience.map((item, index) => {
              const Icon = AUDIENCE_ICONS[index] || FiUsers
              return <Reveal key={item.title} delay={index * 0.06}><article className="h-full rounded-3xl bg-slate-50 p-6 dark:bg-slate-800/60"><Icon className="h-7 w-7 text-blue-600"/><h3 className="mt-4 font-bold">{item.title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.text}</p></article></Reveal>
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal><h2 className="text-center text-3xl font-black sm:text-4xl">{t('landing.steps.title')}</h2></Reveal>
        <div className="relative mt-10 grid gap-6 md:grid-cols-3">
          <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-8 hidden h-0.5 bg-gradient-to-r from-emerald-300 via-teal-300 to-blue-300 md:block"/>
          {steps.map((item, index) => {
            const Icon = STEP_ICONS[index] || FiCheck
            return <Reveal key={item.title} delay={index * 0.1} className="relative text-center">
              <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-emerald-600 shadow-lg ring-4 ring-emerald-100 dark:bg-slate-900 dark:ring-emerald-500/20"><Icon className="h-6 w-6"/><span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-xs font-black text-white">{index + 1}</span></span>
              <h3 className="mt-5 text-lg font-bold">{item.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">{item.text}</p>
            </Reveal>
          })}
        </div>
      </section>

      <section id="pricing" className="bg-white py-20 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center"><h2 className="text-3xl font-black sm:text-4xl">{t('landing.pricing.title')}</h2><p className="mt-3 text-slate-500">{t('landing.pricing.subtitle')}</p></Reveal>
          <div className="mt-10 mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
            {plans.map((plan, index) => <Reveal key={plan.key} delay={index * 0.08}>
              <article className={`relative flex h-full flex-col rounded-3xl border-2 p-6 ${plan.highlighted ? 'border-blue-500 bg-white shadow-2xl shadow-blue-500/15 dark:bg-slate-900 lg:-translate-y-3' : 'border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-900'} ${plan.muted ? 'opacity-80' : ''}`}>
                {plan.badge && <span className={`absolute -top-3 left-6 rounded-full px-3 py-1 text-xs font-black ${plan.highlighted ? 'bg-blue-600 text-white' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'}`}>{plan.badge}</span>}
                <h3 className="text-lg font-bold">{t(`landing.pricing.${plan.key}.name`)}</h3>
                <p className="mt-3"><span className="text-3xl font-black">{t(`landing.pricing.${plan.key}.price`)}</span>{plan.period && <span className="text-slate-500"> / {plan.period}</span>}</p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">{list(t, `landing.pricing.${plan.key}.features`).map(feature => <li key={feature} className="flex items-start gap-2.5"><span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${plan.muted ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/15' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15'}`}><FiCheck className="h-3 w-3"/></span>{feature}</li>)}</ul>
                {plan.muted
                  ? <button type="button" disabled className="mt-6 w-full cursor-not-allowed rounded-xl bg-slate-200 px-4 py-3 text-sm font-bold text-slate-500 dark:bg-slate-800">{t('landing.pricing.soon')}</button>
                  : <button type="button" onClick={onStart} className={`mt-6 w-full justify-center ${plan.highlighted ? 'btn-primary' : 'btn-secondary'}`}>{t('landing.hero.primary')}</button>}
              </article>
            </Reveal>)}
          </div>
        </div>
      </section>

      <section id="subjects" className="mx-auto max-w-5xl px-4 pt-20 sm:px-6">
        <Reveal><h2 className="text-center text-3xl font-black sm:text-4xl">Fanlar</h2><p className="mt-3 text-center text-slate-500">Hozir ochiq fanlar — konspekt, test, flashcard va AI Tutor bilan.</p></Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">{subjects.filter(subject => subject.active).map(subject => <div key={subject.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900"><span className={`block h-2 w-12 rounded-full bg-gradient-to-r ${subject.color}`}/><h3 className="mt-4 text-lg font-bold">{subject.title}</h3><p className="mt-1 text-sm text-slate-500">{subject.short}</p></div>)}</div>
        <div className="mt-6"><SubjectRequestForm/></div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <Reveal><h2 className="text-center text-3xl font-black sm:text-4xl">{t('landing.faq.title')}</h2></Reveal>
        <div className="mt-8 space-y-3">
          {faq.map((item, index) => <Reveal key={item.q} delay={index * 0.04}><div className="rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900">
            <button type="button" aria-expanded={faqOpen === index} onClick={() => setFaqOpen(faqOpen === index ? -1 : index)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-bold">{item.q}<FiChevronDown className={`shrink-0 transition ${faqOpen === index ? 'rotate-180' : ''}`}/></button>
            {faqOpen === index && <p className="px-5 pb-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.a}</p>}
          </div></Reveal>)}
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[36px] bg-gradient-to-br from-emerald-600 via-teal-600 to-blue-700 p-8 text-center text-white shadow-2xl sm:p-14">
          <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10"/>
          <div aria-hidden="true" className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-white/10"/>
          <h2 className="relative text-3xl font-black sm:text-4xl">{t('landing.cta.title')}</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-emerald-50">{t('landing.cta.text')}</p>
          <button type="button" onClick={onStart} className="relative mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-4 font-black text-emerald-700 shadow-xl transition hover:-translate-y-0.5 hover:shadow-2xl">{t('landing.cta.button')} <FiArrowRight/></button>
        </Reveal>
      </section>
    </main>

    <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-white/10">
      <p className="font-bold text-slate-700 dark:text-slate-300">Certificate Academy</p>
      <p className="mt-1">{t('landing.footer')} · © {YEAR}</p>
      <p id="contact" className="mt-2">Aloqa: {BOT ? <a className="font-semibold text-emerald-600 hover:underline" href={`https://t.me/${BOT}`} target="_blank" rel="noreferrer">Telegram @{BOT}</a> : 'yuqoridagi “Fan so‘rash” formasi orqali yozing'}</p>
    </footer>
  </div>
}
