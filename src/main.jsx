import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Toaster } from 'sonner'
import { I18nextProvider } from 'react-i18next'
import i18n from './i18n'
import { RealtimeProvider } from '@neon/realtime-react'
import { realtimeClient } from './realtime/client'
import { registerSW } from 'virtual:pwa-register'
import { captureReferralFromUrl } from './utils/referral'

// Taklif havolasi (?ref=KOD) bilan kelinsa kod ro'yxatdan o'tishgacha saqlanadi.
captureReferralFromUrl()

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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      {realtimeClient
        ? <RealtimeProvider client={realtimeClient}><App /></RealtimeProvider>
        : <App />}
      <Toaster richColors closeButton expand position="top-right" duration={3800} />
    </I18nextProvider>
  </StrictMode>,
)
