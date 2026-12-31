import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SnowEffect } from './components/Snow'
import { Toaster } from 'sonner'
import { MotionConfig } from 'framer-motion'
import { I18nextProvider } from 'react-i18next'
import i18n, { languageReady } from './i18n'
import { RealtimeProvider } from '@neon/realtime-react'
import { realtimeClient } from './realtime/client'
import { registerSW } from 'virtual:pwa-register'
import { startCloudSync } from './utils/cloudState'
import { rememberTelegram } from './utils/fullscreen'
import { reportError, startMonitoring } from './utils/monitoring'
import './store/useTestStore'
import './store/useMistakesStore'
import './store/academyStore'
import './store/useLearningStore'

// Offline rejim: ilova o'rnatilganda yoki qayta tashrifda konspekt/flashcard va statik fayllar keshdan ochiladi.
// Yangi versiya chiqsa, service worker avtomatik yangilanadi (foydalanuvchidan tasdiq so'ralmaydi).
// Yangilanish brauzer o'zi tekshirguncha kutmasin: sahifaga qaytilganda va har 15 daqiqada yangi versiya so'raladi.
if ('serviceWorker' in navigator) registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return
    const check = () => { if (navigator.onLine) registration.update().catch(() => {}) }
    setInterval(check, 15 * 60 * 1000)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
  },
})

// Telegram Mini App: sayt bot ichida ochilganda Telegram imzolagan ma'lumot bilan parolsiz kirish (server tekshiradi).
// Ma'lumot URL'dan darhol olib tashlanadi; kirish tugagach ilova chiziladi, shunda u yangi sessiyani ko'radi.
// Taklif havolasi (?ref=ID): ro'yxatdan o'tishda server shu cookie'dan kim taklif qilganini oladi (30 kun).
const referral = new URLSearchParams(window.location.search).get('ref')
if (/^([\da-f-]{36}|[A-Za-z0-9]{4,12})$/i.test(referral || '')) document.cookie = `cert_ref=${referral}; Max-Age=2592000; Path=/; SameSite=Lax; Secure`

rememberTelegram(window.location.hash)
const tgWebAppData = new URLSearchParams(window.location.hash.slice(1)).get('tgWebAppData')
if (tgWebAppData) window.history.replaceState(null, '', window.location.pathname + window.location.search)
const telegramLogin = tgWebAppData
  ? fetch('/api/auth/telegram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ initData: tgWebAppData }),
  }).catch(() => {})
  : Promise.resolve()

startCloudSync()
startMonitoring()

// React render xatolari ham monitoringga tushadi (konsolga yozish saqlanadi).
const rootOptions = {
  onUncaughtError: (error) => { console.error(error); reportError(error, 'react') },
  onCaughtError: (error) => { console.error(error); reportError(error, 'react-boundary') },
}

Promise.allSettled([telegramLogin, languageReady]).then(() => createRoot(document.getElementById('root'), rootOptions).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      {/* Harakatni kamaytirishni so'raganlarda siljish o'chadi, faqat fade qoladi. */}
      <MotionConfig reducedMotion="user"><ErrorBoundary>{realtimeClient
        ? <RealtimeProvider client={realtimeClient}><App /></RealtimeProvider>
        : <App />}</ErrorBoundary></MotionConfig>
      <SnowEffect />
      <Toaster richColors closeButton expand position="top-right" duration={3800} />
    </I18nextProvider>
  </StrictMode>,
))
