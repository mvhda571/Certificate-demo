import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { examSubjects } from '../data/examSubjects'
import { useTestStore } from '../store/useTestStore'
import { ExamProctorModals, useExamProctor } from '../hooks/useExamProctor'
import { ServerExam } from '../components/ServerExam'
import { attemptFromResult } from '../utils/examResult'

// Mavzular bo'yicha sinov testi: savollar, vaqt va baholash serverda (/api/tests/start, /api/tests/submit).
export function TestDetailPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const subject = examSubjects.find(item => item.id === id)
  const [attempt, setAttempt] = useState(0)
  const close = () => navigate('/tests', { replace: true })
  const proctor = useExamProctor(close)
  const { askStart } = proctor
  const completeTest = useTestStore(state => state.completeTest)
  useEffect(() => { askStart(() => setAttempt(Date.now())) }, [askStart])
  if (!subject) return <Navigate to="/tests" replace/>
  const title = t('ui.trial.title', { subject: t(`mock.subjects.${id === 'ona-tili' ? 'til' : id}`) })
  return <>
    <ExamProctorModals proctor={proctor}/>
    {attempt === 0 && <section className="card-panel p-8 text-center"><h1 className="text-2xl font-black">{title}</h1><p className="mt-2 text-sm text-slate-500">{t('ui.trial.info')}</p><button onClick={() => askStart(() => setAttempt(Date.now()))} className="btn-primary mt-5">{t('konspekt.startTest')}</button></section>}
    {attempt > 0 && <ServerExam key={attempt} start={{ source: 'exam', subject: id }} subtitle={title}
      onFinished={result => { void proctor.finishExam(); completeTest(attemptFromResult(result, { title })) }}
      onClose={close} onExit={proctor.confirmExit} onRetry={() => proctor.askStart(() => setAttempt(Date.now()))}/>}
  </>
}
