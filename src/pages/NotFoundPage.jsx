import { Home } from '../components/AppIcons'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
export function NotFoundPage(){const{t}=useTranslation();return <div className="card-panel grid min-h-[70vh] place-items-center p-8 text-center"><div><p className="text-8xl font-black text-blue-600">404</p><h1 className="mt-4 text-2xl font-bold">{t('ui.notFound.title')}</h1><p className="mt-2 text-slate-500">{t('ui.notFound.text')}</p><Link to="/" className="btn-primary mt-6"><Home/> {t('dashboard')}</Link></div></div>}
