import { Component } from 'react'
import { useTranslation } from 'react-i18next'

function PageError() {
  const { t } = useTranslation()
  return <div role="alert" className="card-panel grid min-h-[50vh] place-items-center p-8 text-center"><div>
    <h1 className="text-xl font-bold">{t('pageError.title')}</h1>
    <p className="mt-2 text-slate-500">{t('pageError.text')}</p>
    <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-5">{t('pageError.reload')}</button>
  </div></div>
}

// Bitta bo'limdagi xato butun saytni oq ekranga aylantirmaydi. Boshqa sahifaga o'tilsa (resetKey) xato tozalanadi.
export class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(previous) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }
  render() {
    if (!this.state.failed) return this.props.children
    return this.props.fallback === undefined ? <PageError/> : this.props.fallback
  }
}
