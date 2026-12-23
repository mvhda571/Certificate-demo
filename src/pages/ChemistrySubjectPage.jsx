import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiBeaker, HiBookOpen, HiLockClosed } from 'react-icons/hi'

// Kimyo fani sahifasi: hozircha bitta bo'lim — 3D laboratoriya. Konspekt darslari keyin qo'shiladi.
export function ChemistrySubjectPage() {
  const { t } = useTranslation()
  return <div className="space-y-7">
    <Link to="/subjects" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft /> {t('konspekt.backToSubjects')}</Link>
    <section className="hero-panel bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,.15),transparent_35%)]">
      <p className="eyebrow">{t('lab.eyebrow')}</p>
      <h1 className="page-title">{t('lab.subjectTitle')}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('lab.subjectInfo')}</p>
    </section>
    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <Link to="/subjects/kimyo/laboratoriya" className="group card-panel p-6 transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10"><HiBeaker className="h-6 w-6" /></span>
        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-500">{t('lab.labCount')}</p>
        <h2 className="mt-2 text-2xl font-black">{t('lab.labCard')}</h2>
        <p className="mt-2 min-h-10 text-sm text-slate-500 dark:text-slate-400">{t('lab.labCardText')}</p>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold text-emerald-600 dark:border-slate-800">{t('lab.enter')} <HiArrowRight className="transition group-hover:translate-x-1" /></div>
      </Link>
      <div aria-disabled="true" className="card-panel cursor-not-allowed p-6 opacity-70">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800"><HiBookOpen className="h-6 w-6" /></span>
        <h2 className="mt-5 text-2xl font-black text-slate-500">{t('lab.lessonsTitle')}</h2>
        <p className="mt-2 min-h-10 text-sm text-slate-500 dark:text-slate-400">{t('lab.lessonsText')}</p>
        <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-sm font-bold text-slate-400 dark:border-slate-800"><HiLockClosed /> {t('soon')}</div>
      </div>
    </section>
  </div>
}
