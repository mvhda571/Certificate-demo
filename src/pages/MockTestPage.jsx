import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiArrowRight } from 'react-icons/hi'
import { useTestStore } from '../store/useTestStore'
import { apiErrorText } from '../utils/apiErrors'
import { examSubjects } from '../data/examSubjects'
import { fetchJson } from '../utils/fetchJson'
import { ExamProctorModals, useExamProctor } from '../hooks/useExamProctor'
import { ServerExam } from '../components/ServerExam'
import { attemptFromResult } from '../utils/examResult'
import { listDrafts } from '../utils/examDraft'
import { useUserStore } from '../store/useUserStore'

// Milliy sertifikat fanlari (tuzilma: docs/milliy-sertifikat-reja.md).
// Savollar, vaqt va baholash serverda; brauzerga javoblar faqat test yakunlangach keladi.
const CLOSED = '1–32: bitta javobli test. 33–35: moslashtirish (A–F).'
const SCIENCE = '36–40: qisqa yozma javob. 41–43: yozma ish (to‘liq yechim).'
const MOCK_SUBJECTS = [
  { id: 'matematika', title: 'Matematika', total: 45, minutes: 150, badge: 'Milliy sertifikat formati', note: `${CLOSED} 36–45: a va b bandli yozma javob. Savollar rasmiy spetsifikatsiya bo‘limlari va ballari bo‘yicha tuzilgan.` },
  { id: 'fizika', title: 'Fizika', total: 45, minutes: 150, badge: 'Milliy sertifikat formati', note: `${CLOSED} 36–45: a va b bandli yozma javob.` },
  { id: 'kimyo', title: 'Kimyo', total: 43, minutes: 180, badge: 'Milliy sertifikat formati', note: `${CLOSED} ${SCIENCE}` },
  { id: 'biologiya', title: 'Biologiya', total: 43, minutes: 180, badge: 'Milliy sertifikat formati', note: `${CLOSED} ${SCIENCE}` },
  { id: 'tarix', title: 'Tarix', total: 45, minutes: 90, badge: 'Milliy sertifikat formati', note: `${CLOSED} 36–45: a va b bandli yozma javob. O‘zbekiston va jahon tarixi, 6–11-sinf.` },
  { id: 'ona-tili', title: 'Ona tili va adabiyot', total: 45, minutes: 180, badge: 'Milliy sertifikat formati', note: `${CLOSED} 18–32: matn bilan ishlash. 36–44: a va b bandli yozma javob. 45: esse (avtomatik baholanmaydi).` },
]

export function MockTestPage() {
  const { t } = useTranslation()
  const userId = useUserStore(state => state.profile.userId || state.profile.email)
  // Sahifa ochilganda (yoki test yopilganda) yakunlanmagan mock'lar qayta o'qiladi.
  const [now] = useState(() => Date.now())
  const [view, setView] = useState('catalog')
  const [subject, setSubject] = useState(null)
  const [variants, setVariants] = useState(null)
  const [error, setError] = useState('')
  const [exam, setExam] = useState(null)
  const proctor = useExamProctor(() => setExam(null))
  const completeTest = useTestStore(state => state.completeTest)

  useEffect(() => {
    if (!subject) return undefined
    let alive = true
    fetchJson(`/api/tests/mock?subject=${subject.id}`).then(data => { if (alive) setVariants(data.variants) }, failure => { if (alive) { setVariants([]); setError(failure.message) } })
    return () => { alive = false }
  }, [subject])

  const startVariant = variant => proctor.askStart(() => setExam({ key: Date.now(), variant, start: { source: 'mock', subject: subject.id, variant: variant.id } }))
  const finished = result => { void proctor.finishExam(); completeTest(attemptFromResult(result, { variantId: exam.variant.id })) }
  const resumeDraft = draft => {
    setVariants(null); setError(''); setSubject(MOCK_SUBJECTS.find(item => item.id === draft.start.subject)); setView('variants')
    proctor.askStart(() => setExam({ key: Date.now(), variant: { id: draft.start.variant }, start: draft.start }))
  }
  const errorBox = error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-200">{apiErrorText(error)}</p>

  const drafts = exam ? [] : listDrafts(userId).filter(draft => draft.start.source === 'mock' && MOCK_SUBJECTS.some(item => item.id === draft.start.subject))

  if (view === 'catalog') return <div className="space-y-6">
    {drafts.map(draft => <section key={draft.session.sessionId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-300 bg-orange-50 p-4 dark:border-orange-500/30 dark:bg-orange-500/10"><div><h2 className="font-black">{t('mock.resumeTitle')}</h2><p className="mt-1 text-sm">{t('mock.resumeText', { title: t(`mock.subjects.${draft.start.subject}`), done: Object.keys(draft.answers).length, total: draft.session.questions.length, minutes: Math.max(1, Math.round((draft.session.deadlineMs - now) / 60000)) })}</p></div><button type="button" onClick={() => resumeDraft(draft)} className="btn-primary bg-orange-500 hover:bg-orange-600">{t('mock.resume')} <HiArrowRight/></button></section>)}
    <section className="hero-panel"><p className="eyebrow">{t('mock.eyebrow')}</p><h1 className="page-title">{t('mock.title')}</h1><p className="mt-3 text-sm text-slate-500">{t('mock.info')}</p></section>
    <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
      <button onClick={() => setView('platform-subjects')} className="group card-panel flex items-center gap-4 p-5 text-left transition hover:-translate-y-1 hover:border-emerald-400 sm:p-7"><div className="min-w-0 flex-1"><p className="eyebrow">{t('mock.trial')}</p><h2 className="mt-2 text-xl font-black sm:text-2xl">{t('mock.trialTitle')}</h2><p className="mt-2 text-sm text-slate-500">{t('mock.trialText', { count: examSubjects.length })}</p></div><HiArrowRight className="h-5 w-5 shrink-0 text-emerald-500"/></button>
      <button onClick={() => setView('subjects')} className="group card-panel flex items-center gap-4 p-5 text-left transition hover:-translate-y-1 hover:border-blue-400 sm:p-7"><div className="min-w-0 flex-1"><p className="eyebrow">{t('mock.format')}</p><h2 className="mt-2 text-xl font-black sm:text-2xl">{t('mock.full')}</h2><p className="mt-2 text-sm text-slate-500">{t('mock.fullText')}</p></div><HiArrowRight className="h-5 w-5 shrink-0 text-blue-500"/></button>
    </div>
  </div>

  if (view === 'platform-subjects') return <div className="space-y-6"><button onClick={() => setView('catalog')} className="btn-secondary">← {t('mock.back')}</button><section className="hero-panel"><p className="eyebrow">{t('mock.trial')}</p><h1 className="page-title">{t('mock.chooseSubject')}</h1><p className="mt-3 text-sm text-slate-500">{t('mock.trialInfo')}</p></section><div className="grid gap-5 sm:grid-cols-2">{examSubjects.map(item => <Link key={item.id} to={`/tests/${item.id}`} className="card-panel p-6 transition hover:-translate-y-1 hover:border-emerald-400"><h2 className="text-xl font-black">{t(`mock.subjects.${{ 'ona-tili': 'til', adabiyot: 'adabiyot' }[item.id] || item.id}`)}</h2><p className="mt-2 text-sm text-slate-500">{t('mock.size', { count: 20, minutes: 40 })}</p><span className="btn-primary mt-5">{t('mock.open')}</span></Link>)}</div></div>

  if (view === 'subjects') return <div className="space-y-6"><button onClick={() => setView('catalog')} className="btn-secondary">← {t('mock.back')}</button><section className="hero-panel"><p className="eyebrow">{t('mock.format')}</p><h1 className="page-title">{t('mock.chooseSubject')}</h1><p className="mt-3 text-sm text-slate-500">{t('mock.fullInfo')}</p></section><div className="grid gap-4 sm:grid-cols-2">{MOCK_SUBJECTS.map(item => <button key={item.id} onClick={() => { setVariants(null); setSubject(item); setError(''); setView('variants') }} className="card-panel p-6 text-left hover:border-blue-500"><b className="text-xl">{t(`mock.subjects.${item.id}`)}</b><p className="mt-2 text-sm font-semibold text-blue-600">{t('mock.format')}</p><p className="mt-2 text-sm text-slate-500">{t('mock.size', { count: item.total, minutes: item.minutes })}</p></button>)}</div></div>

  return <div className="space-y-6">
    <ExamProctorModals proctor={proctor}/>
    <button onClick={() => setView('subjects')} className="btn-secondary">← {t('mock.backSubjects')}</button>
    <section className="hero-panel"><p className="eyebrow text-blue-600">{t(`mock.subjects.${subject.id}`)} · {t('mock.size', { count: subject.total, minutes: subject.minutes })}</p><h1 className="page-title">{t('mock.chooseVariant')}</h1><p className="mt-3 text-sm text-slate-500">{subject.note} {t('mock.approx')}</p></section>
    {errorBox}
    {!variants?.length ? <div role="status" className="card-panel p-8 text-center"><p className="font-bold">{variants == null ? t('mock.loading') : t('mock.empty')}</p></div>
      : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{variants.map(variant => <button key={variant.id} onClick={() => startVariant(variant)} className="card-panel p-6 text-left transition hover:-translate-y-1 hover:border-blue-400"><b className="text-lg">{variant.label}</b><p className="mt-2 text-sm text-slate-500">{t('mock.size', { count: variant.count, minutes: subject.minutes })}</p><span className="btn-primary mt-5">{t('mock.start')}</span></button>)}</div>}
    {exam && <ServerExam key={exam.key} start={exam.start} subtitle={`${subject.title} · ${subject.badge}`} onFinished={finished} onClose={() => setExam(null)} onExit={proctor.confirmExit} onRetry={() => startVariant(exam.variant)}/>}
  </div>
}
