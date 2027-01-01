import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiArrowRight, FiCheckCircle } from 'react-icons/fi'
import { useUserStore } from '../store/useUserStore'
import { useLearningStore } from '../store/useLearningStore'
import { studyPlan } from '../utils/studyPlan'

const GOAL_LINKS = { konspekt: '/subjects', tests: '/tests', mock: '/tests', tutor: '/tutor', flashcards: '/flashcards', mistakes: '/mistakes' }

// Bosh sahifadagi asosiy tugma uchun: rejadagi birinchi tugallanmagan dars.
export function NextLesson({ render }) {
  const { i18n } = useTranslation()
  const profile = useUserStore(state => state.profile)
  const completed = useLearningStore(state => state.completed)
  return render(studyPlan(profile, completed, i18n.language).find(row => row.topic))
}

// Ro'yxatdan o'tishdagi javoblar (sinf, fanlar, kerakli bo'limlar) asosida keyingi darslar.
export function StudyPlanCard() {
  const { t, i18n } = useTranslation()
  const profile = useUserStore(state => state.profile)
  const completed = useLearningStore(state => state.completed)
  const rows = studyPlan(profile, completed, i18n.language)
  if (!rows.length) return null
  const goals = [...new Map((profile.platformGoals || []).filter(id => id !== 'konspekt' && GOAL_LINKS[id]).map(id => [GOAL_LINKS[id], id])).values()]
  return <section className="card-panel p-4 sm:p-6">
    <p className="eyebrow">{t('plan.eyebrow')}</p>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-black">{t('plan.title')}</h2>{profile.targetGrade && <span className="pill bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{t('auth.yourGoal')}: {profile.targetGrade}</span>}</div>
    <ul className="mt-4 space-y-2">{rows.map(row => <li key={row.subject}><Link to={row.to} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-400 dark:border-slate-700">
      <div className="min-w-0 flex-1"><p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">{t(`auth.onboarding.subjects.${row.subject}`)} · {t('plan.grade', { grade: row.grade })}{row.track ? ` · ${row.track}` : ''}</p><p className="mt-1 font-bold leading-6">{row.topic ? `${row.topic.id}. ${row.topic.title}` : t('plan.allDone')}</p><p className="mt-1 text-xs text-slate-500">{t('plan.done', { done: row.done, total: row.total })}</p></div>
      {row.topic ? <FiArrowRight className="h-5 w-5 shrink-0 text-emerald-500"/> : <FiCheckCircle className="h-5 w-5 shrink-0 text-emerald-500"/>}
    </Link></li>)}</ul>
    <div className="mt-4 flex flex-wrap gap-2">{goals.map(id => <Link key={id} to={GOAL_LINKS[id]} className="btn-secondary">{t(`auth.onboarding.goals.${id}`)}</Link>)}<Link to="/profile" className="px-3 py-2 text-sm font-semibold text-slate-500 underline">{t('plan.change')}</Link></div>
  </section>
}
