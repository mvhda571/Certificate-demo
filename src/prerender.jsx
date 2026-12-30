// Build vaqtida landing'ni HTML'ga aylantirish uchun (scripts/prerender.mjs). Brauzer bundle'iga kirmaydi.
import { renderToString } from 'react-dom/server'
import { I18nextProvider } from 'react-i18next'
import i18n from './i18n'
import { BootScreen } from './components/BootScreen'
import { LandingPage } from './components/LandingPage'

export function render() {
  return `<div data-boot>${renderToString(<BootScreen/>)}</div><div data-prerender>${renderToString(<I18nextProvider i18n={i18n}><LandingPage onStart={() => {}} onLogin={() => {}} onDemo={() => {}}/></I18nextProvider>)}</div>`
}
