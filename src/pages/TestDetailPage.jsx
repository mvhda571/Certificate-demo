import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { examSubjects } from '../data/examSubjects'
import { useTestStore } from '../store/useTestStore'
import { ExamProctorModals, useExamProctor } from '../hooks/useExamProctor'
import { ServerExam } from '../components/ServerExam'
import { attemptFromResult } from '../utils/examResult'

// Mavzular bo'yicha sinov testi: savollar, vaqt va baholash serverda (/api/tests/start, /api/tests/submit).
export function TestDetailPage() {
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
  return <>
    <ExamProctorModals proctor={proctor}/>
    {attempt === 0 && <section className="card-panel p-8 text-center"><h1 className="text-2xl font-black">{subject.title} · sinov testi</h1><p className="mt-2 text-sm text-slate-500">20 savol · 40 daqiqa. Vaqt server bo‘yicha hisoblanadi.</p><button onClick={() => askStart(() => setAttempt(Date.now()))} className="btn-primary mt-5">Testni boshlash</button></section>}
    {attempt > 0 && <ServerExam key={attempt} start={{ source: 'exam', subject: id }} subtitle={`${subject.title} · sinov testi`}
      onFinished={result => { void proctor.finishExam(); completeTest(attemptFromResult(result, { title: `${subject.title} sinov testi` })) }}
      onClose={close} onExit={proctor.confirmExit} onRetry={() => proctor.askStart(() => setAttempt(Date.now()))}/>}
  </>
}
