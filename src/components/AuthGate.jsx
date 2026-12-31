import { lazy, Suspense, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FiArrowLeft, FiArrowRight, FiBookOpen, FiCheckCircle, FiCpu, FiEye, FiEyeOff, FiLock, FiMail, FiMoon, FiSun, FiTarget, FiUser } from 'react-icons/fi'
import { useUserStore } from '../store/useUserStore'
import { useThemeStore } from '../store/themeStore'
import { useGoogleAuth } from '../hooks/useGoogleAuth'
import { fetchJson } from '../utils/fetchJson'
import { loadChunk } from '../utils/loadChunk'
import { CHECK_MS, GATHER_MS, greenReveal, SHAKE_MS, wait } from '../utils/authMotion'
import { registerAccount, saveOnboarding, verifyAccount } from '../utils/localAccounts'
import { AuthRing } from './AuthRing'
import { BrandLogo } from './BrandLogo'
import { LanguageSwitcher } from './LanguageSwitcher'
import { OnboardingSteps } from './OnboardingSteps'
import { ResetPassword } from './ResetPassword'
import { VerifyEmail } from './VerifyEmail'
import { SnowToggle } from './Snow'
import { LandingPage } from './LandingPage'

// Formulalar kutubxonasi (KaTeX) faqat sinov savollari ochilganda yuklanadi.
const DemoTest = lazy(() => loadChunk(() => import('./DemoTest')).then((module) => ({ default: module.DemoTest })))

const EMPTY_FORM = { firstName: '', lastName: '', email: '', password: '' }
const fade = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.22 } }
const INPUT = 'form-input rounded-2xl bg-slate-50 py-3.5 pl-11 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:bg-slate-800/70 dark:focus:bg-slate-800'

function AuthTopBar() {
  const { t } = useTranslation()
  const { darkMode, toggleDarkMode } = useThemeStore()
  return <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
    <div className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-slate-950 shadow"><BrandLogo className="h-9 w-9"/></span><b className="hidden text-slate-900 dark:text-white sm:block">Certificate Academy</b></div>
    <div className="flex items-center gap-2">
      <LanguageSwitcher/>
      <SnowToggle className="h-9 w-9"/>
      <button type="button" onClick={toggleDarkMode} aria-label={darkMode ? t('auth.themeLight') : t('auth.themeDark')} title={darkMode ? t('auth.themeLight') : t('auth.themeDark')} className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
        {darkMode ? <FiSun className="h-4 w-4 text-amber-400"/> : <FiMoon className="h-4 w-4"/>}<span className="hidden sm:inline">{darkMode ? t('auth.themeLight') : t('auth.themeDark')}</span>
      </button>
    </div>
  </header>
}

// Yozuv inputning ichida (placeholder) turadi, tepada alohida label yo'q.
function Field({ icon: Icon, children }) {
  return <label className="relative block"><Icon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>{children}</label>
}

function AuthForm({ onSignedIn, onForgot, initialMode = 'register' }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState(EMPTY_FORM)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  // Halqa: null | { state: 'pending' | 'ok' | 'fail', x, y, from }. Ko'rinib turganda forma xira va bosilmaydi.
  const [ring, setRing] = useState(null)
  const startedAt = useRef(0)
  const center = useRef({ x: 0, y: 0 })
  const focused = useRef(null)
  const panelRef = useRef(null)
  const passwordRef = useRef(null)

  const startRing = (input) => {
    startedAt.current = performance.now()
    focused.current = document.activeElement
    setShowPassword(false)
    setError('')
    // Telefonda forma ekrandan uzun bo'lishi mumkin: halqa uning ko'rinib turgan qismi o'rtasida chiqadi.
    const panel = panelRef.current.getBoundingClientRect()
    const x = panel.width / 2
    const y = (Math.max(panel.top, 0) + Math.min(panel.bottom, window.visualViewport?.height || window.innerHeight)) / 2 - panel.top
    center.current = { x, y }
    const field = input?.getBoundingClientRect()
    setRing({ state: 'pending', x, y, from: field && { x: field.left - panel.left + 48 - x, y: field.top + field.height / 2 - panel.top - y } })
  }
  const settleRing = async (state, ms) => {
    await wait(startedAt.current + GATHER_MS - performance.now())
    setRing((current) => ({ ...current, state }))
    await wait(ms)
  }
  const openAccount = async (account, credential) => {
    await settleRing('ok', CHECK_MS)
    const panel = panelRef.current?.getBoundingClientRect()
    const open = () => onSignedIn(account, credential)
    if (panel) await greenReveal(panel.left + center.current.x, panel.top + center.current.y, open)
    else open()
  }
  const failRing = async () => {
    await settleRing('fail', SHAKE_MS)
    setRing(null)
    // `inert` fokusni olib qo'yadi: forma qaytganda o'quvchi o'sha joyda davom etadi.
    setTimeout(() => focused.current?.focus?.({ preventScroll: true }), 50)
  }
  const { buttonRef, error: googleError, isConfigured, setupError, retry } = useGoogleAuth({ onSignedIn: openAccount, onStart: startRing, onFail: failRing })
  const update = (key) => (event) => { setForm({ ...form, [key]: event.target.value }); setError('') }

  const changeMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setForm((current) => ({ ...EMPTY_FORM, email: current.email }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (mode === 'register' && form.password.length < 8) return setError('errPassword')
    startRing(passwordRef.current)
    const result = mode === 'register' ? await registerAccount(form) : await verifyAccount(form)
    if (result.error) {
      await failRing()
      return setError(result.error)
    }
    if (mode === 'register') {
      // Ro'yxatdan o'tgan o'quvchi parolni qayta yozmasdan darhol kiradi.
      const login = await verifyAccount(form)
      if (login.error) {
        setRing(null)
        toast.success(t('auth.registered'))
        changeMode('login')
        return
      }
      await openAccount(login.account)
    } else {
      await openAccount(result.account)
    }
  }

  const passwordToggleLabel = showPassword ? t('auth.hidePassword') : t('auth.showPassword')
  const perks = [[FiBookOpen, 'perkNotes'], [FiTarget, 'perkTests'], [FiCpu, 'perkTutor']]

  return <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/60 bg-white/90 shadow-[0_30px_80px_-30px_rgba(15,23,42,.35)] backdrop-blur dark:border-white/10 dark:bg-slate-900/90 lg:grid-cols-[1.05fr_.95fr]">
    <section className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-9 text-white lg:flex lg:flex-col lg:justify-between">
      <span className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10"/>
      <span className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-teal-300/20"/>
      <div className="relative flex items-center gap-3"><span className="grid h-12 w-12 place-items-center overflow-hidden rounded-2xl bg-slate-950/90 shadow-lg"><BrandLogo className="h-11 w-11"/></span><div><b>Certificate Academy</b><p className="text-sm text-emerald-100">{t('auth.brandTagline')}</p></div></div>
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-[.25em] text-emerald-100">{t('auth.heroEyebrow')}</p>
        <h1 className="mt-3 text-3xl font-black leading-tight xl:text-4xl">{t('auth.heroTitle')}</h1>
        <ul className="mt-6 space-y-3">{perks.map(([Icon, key]) => <li key={key} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold backdrop-blur"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15"><Icon/></span>{t(`auth.${key}`)}</li>)}</ul>
      </div>
      <p className="relative flex items-center gap-2 text-sm text-emerald-50"><FiCheckCircle/> {t('auth.trialBadge')}</p>
    </section>
    <section ref={panelRef} className="relative p-6 text-slate-950 dark:text-white sm:p-9 [@media(max-height:780px)]:sm:p-6">
      {ring && <AuthRing {...ring}/>}
      <motion.div inert={Boolean(ring)} initial={false} animate={{ opacity: ring ? 0.12 : 1 }} transition={{ duration: 0.2 }}>
      <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">{[['register', 'signUp'], ['login', 'signIn']].map(([key, label]) => <button type="button" key={key} onClick={() => changeMode(key)} className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-bold transition ${mode === key ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>{t(`auth.${label}`)}</button>)}</div>
      <h2 className="mt-6 text-2xl font-black tracking-tight sm:text-3xl [@media(max-height:780px)]:mt-4 [@media(max-height:780px)]:text-2xl">{mode === 'register' ? t('auth.signUpTitle') : t('auth.signInTitle')}</h2>
      <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400 [@media(max-height:780px)]:hidden">{mode === 'register' ? t('auth.signUpHint') : t('auth.signInHint')}</p>
      {isConfigured
        ? <>
          <div className="mt-5 min-h-11 [@media(max-height:780px)]:mt-3">
            <div ref={buttonRef} className="flex min-h-11 w-full justify-center"/>
            {googleError && <div role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-center text-xs text-red-600 dark:bg-red-500/10 dark:text-red-300"><p>{t(googleError)}</p><button type="button" onClick={retry} className="mt-2 font-bold underline">{t('auth.retry')}</button></div>}
          </div>
          <div className="my-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400 [@media(max-height:780px)]:my-3"><span className="h-px flex-1 bg-slate-200 dark:bg-slate-700"/>{t('auth.or')}<span className="h-px flex-1 bg-slate-200 dark:bg-slate-700"/></div>
        </>
        : <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-center text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{t(setupError)}</p>}
      <AnimatePresence mode="wait">
        <motion.div key={mode} {...fade}>
          <form onSubmit={submit} className="space-y-3 [@media(max-height:780px)]:space-y-2.5">
            {mode === 'register' && <div className="grid gap-3 sm:grid-cols-2">
              <Field icon={FiUser}><input required autoComplete="given-name" value={form.firstName} onChange={update('firstName')} className={INPUT} placeholder={t('auth.firstName')} aria-label={t('auth.firstName')}/></Field>
              <Field icon={FiUser}><input required autoComplete="family-name" value={form.lastName} onChange={update('lastName')} className={INPUT} placeholder={t('auth.lastName')} aria-label={t('auth.lastName')}/></Field>
            </div>}
            <Field icon={FiMail}><input required type="email" autoComplete="email" value={form.email} onChange={update('email')} className={INPUT} placeholder={t('auth.email')} aria-label={t('auth.email')}/></Field>
            <Field icon={FiLock}>
              <input ref={passwordRef} style={ring?.from ? { color: 'transparent' } : undefined} required minLength={mode === 'register' ? 8 : undefined} maxLength={128} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={form.password} onChange={update('password')} className={`${INPUT} pr-11`} placeholder={mode === 'register' ? t('auth.passwordPh') : t('auth.password')} aria-label={t('auth.password')}/>
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={passwordToggleLabel} title={passwordToggleLabel} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-white">{showPassword ? <FiEyeOff/> : <FiEye/>}</button>
            </Field>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">{t(`auth.${error}`)}</p>}
            <button disabled={Boolean(ring)} className="btn-primary w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-600 disabled:cursor-wait disabled:opacity-70">{mode === 'register' ? t('auth.signUpButton') : t('auth.signInButton')} <FiArrowRight/></button>
            {mode === 'register' && <p className="text-center text-xs leading-5 text-slate-500">{t('legal.consent')} <a href="/terms" target="_blank" rel="noopener" className="underline">{t('legal.terms')}</a> · <a href="/privacy" target="_blank" rel="noopener" className="underline">{t('legal.privacy')}</a>. {t('legal.minor')}</p>}
            {mode === 'login' && <button type="button" onClick={() => onForgot(form.email)} className="block w-full text-center text-sm font-bold text-emerald-600">{t('reset.link')}</button>}
            <p className="pt-1 text-center text-sm text-slate-500">{mode === 'register' ? t('auth.haveAccount') : t('auth.noAccount')} <button type="button" onClick={() => changeMode(mode === 'register' ? 'login' : 'register')} className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">{mode === 'register' ? t('auth.signIn') : t('auth.signUp')}</button></p>
          </form>
        </motion.div>
      </AnimatePresence>
      </motion.div>
    </section>
  </div>
}

// Yangi o'quvchiga onboarding tugashi bilan sinov muddati va obuna shartlari aytiladi.
function Welcome({ account, onStart }) {
  const { t } = useTranslation()
  return <div className="w-full max-w-lg rounded-[32px] border border-slate-200 bg-white p-8 text-center text-slate-950 shadow-2xl dark:border-white/10 dark:bg-slate-900 dark:text-white sm:p-10">
    <motion.div initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-4xl dark:bg-emerald-500/15">🎉</motion.div>
    <h2 className="mt-6 text-3xl font-black">{t('auth.welcomeTitle', { name: account.firstName })}</h2>
    <p className="mt-3 leading-7 text-slate-500 dark:text-slate-300">{t('auth.welcomeText', { level: account.targetGrade })}</p>
    {account.targetGrade && <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{t('auth.yourGoal')}: {account.targetGrade}</div>}
    <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10"><p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">{t('landing.pricing.trial.name')}</p><p className="mt-1 text-xl font-black">{t('landing.pricing.days')}</p><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{t('auth.planTrial')}</p></div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-800"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('landing.pricing.standard.name')}</p><p className="mt-1 text-xl font-black">{t('landing.pricing.standard.price')}<span className="text-xs font-semibold text-slate-500"> / {t('landing.pricing.perMonth')}</span></p><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{t('auth.planStandard')}</p></div>
    </div>
    <button type="button" onClick={onStart} autoFocus className="btn-primary mt-7 w-full">{t('auth.start')} <FiArrowRight/></button>
  </div>
}

export function AuthGate({ initialAccount = null }) {
  const setAuthenticatedUser = useUserStore((state) => state.setAuthenticatedUser)
  const authError = useUserStore((state) => state.authError)
  // Sessiyasi bor, lekin onboarding'ni tugatmagan foydalanuvchi (masalan, Google bilan kirgan) to'g'ridan-to'g'ri savollarga qaytadi.
  const [stage, setStage] = useState(initialAccount ? (initialAccount.emailCodeRequired ? 'verify' : 'onboarding') : 'landing')
  const [authMode, setAuthMode] = useState('register')
  const [resetEmail, setResetEmail] = useState(null)
  const [account, setAccount] = useState(initialAccount)
  const [credential, setCredential] = useState('')
  const { t } = useTranslation()

  const handleSignedIn = (signedInAccount, googleCredential = '') => {
    // Admin va avval kirgan o'quvchi tabrik oynasisiz darhol ichkariga kiradi: tabrik o'rniga yashil halqa bor.
    if (signedInAccount.role === 'admin' || signedInAccount.onboarded) return setAuthenticatedUser(signedInAccount, googleCredential)
    setAccount(signedInAccount)
    setCredential(googleCredential)
    setStage(signedInAccount.emailCodeRequired ? 'verify' : 'onboarding')
  }

  const handleOnboarded = async (answers) => {
    const result = await saveOnboarding(account.email, answers)
    if (result.error) {
      toast.error(t(`auth.${result.error}`))
      return
    }
    setAccount(result.account)
    setStage('welcome')
  }

  const enterApp = () => {
    setAuthenticatedUser(account, credential)
  }

  const openAuth = (mode) => { setAuthMode(mode); setStage('auth') }
  const changeEmail = async () => {
    await fetchJson('/api/auth/logout', { method: 'POST' }).catch(() => {})
    setAccount(null)
    openAuth('register')
  }
  if (stage === 'demo') return <Suspense fallback={<p className="grid min-h-screen place-items-center text-sm text-slate-500">{t('demo.loading')}</p>}><DemoTest onStart={() => openAuth('register')} onBack={() => setStage('landing')}/></Suspense>
  if (stage === 'landing') return <LandingPage onDemo={() => setStage('demo')} onStart={() => openAuth('register')} onLogin={() => openAuth('login')}/>

  // min-h-screen yozilmaydi: telefonda 100vh brauzer panelidan ham pastga tushadi va oxirgi tugma panel ostida qolib ketadi.
  return <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-slate-100 transition-colors dark:bg-slate-950">
    <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,.18),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,.15),transparent_38%)]"/>
    <AuthTopBar/>
    <main className="relative flex flex-1 flex-col items-center gap-3 px-4 pb-4 pt-1">
      {authError && <p role="alert" className="relative w-full max-w-xl rounded-xl bg-amber-50 px-4 py-3 text-center text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{t(`auth.${authError}`)}</p>}
      <AnimatePresence mode="wait">
        <motion.div key={stage} {...fade} className="flex w-full justify-center">
          {stage === 'auth' && <div className="flex w-full max-w-5xl flex-col gap-2">
            <button type="button" onClick={() => { setResetEmail(null); setStage('landing') }} className="inline-flex w-fit items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800"><FiArrowLeft/> {t('landing.back')}</button>
            {resetEmail === null ? <AuthForm key={authMode} initialMode={authMode} onSignedIn={handleSignedIn} onForgot={setResetEmail}/> : <ResetPassword initialEmail={resetEmail} onBack={() => { setAuthMode('login'); setResetEmail(null) }}/>}
          </div>}
          {stage === 'verify' && <VerifyEmail email={account.email} onVerified={(verified) => { setAccount(verified); setStage('onboarding') }} onSkipped={() => setStage('onboarding')} onChangeEmail={changeEmail}/>}
          {stage === 'onboarding' && <OnboardingSteps name={account.firstName} onComplete={handleOnboarded}/>}
          {stage === 'welcome' && <Welcome account={account} onStart={enterApp}/>}
        </motion.div>
      </AnimatePresence>
    </main>
  </div>
}
