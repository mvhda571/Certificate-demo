import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Toaster } from 'sonner'
import { I18nextProvider } from 'react-i18next'
import i18n from './i18n'
import { RealtimeProvider } from '@neon/realtime-react'
import { realtimeClient } from './realtime/client'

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
