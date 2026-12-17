import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { HiArrowLeft, HiRefresh } from 'react-icons/hi'
import { examSubjects } from '../utils/examSubjects'
import { useTestStore } from '../store/useTestStore'
import { ExamProctorModals, useExamProctor } from '../hooks/useExamProctor'
import { startServerTest, submitServerTest } from '../utils/serverTests'

const difficultyLabel = { easy: 'Oson', medium: 'O‘rta', hard: 'Qiyin' }
const difficultyClass = { easy: 'bg-emerald-50 text-emerald-700', medium: 'bg-amber-50 text-amber-700', hard: 'bg-red-50 text-red-700' }
const certificateGrade = percent => percent >= 93 ? 'A+' : percent >= 86 ? 'A' : percent >= 78 ? 'B+' : percent >= 70 ? 'B' : percent >= 62 ? 'C+' : percent >= 55 ? 'C' : 'O‘tmadi'

// Savollar va to'g'ri javoblar serverda: brauzer faqat savol + variantlarni oladi, foizni server hisoblaydi.
export function TestDetailPage() {
  const navigate = useNavigate()
  const proctor = useExamProctor(() => navigate('/tests', { replace: true }))
  const { askStart } = proctor
  const { id } = useParams(); const subject = examSubjects.find(item => item.id === id)
  const [exam, setExam] = useState(null); const [status, setStatus] = useState('idle'); const [error, setError] = useState('')
  const [answers, setAnswers] = useState({}); const [result, setResult] = useState(null)
  const recordServerTest = useTestStore(state => state.recordServerTest)

  const load = useCallback(async () => {
    setStatus('loading'); setError(''); setAnswers({}); setResult(null); setExam(null)
    try { setExam(await startServerTest(id)); setStatus('ready') } catch (loadError) { setError(loadError.message); setStatus('error') }
  }, [id])

  useEffect(() => { askStart(load) }, [askStart, load])
  if (!subject) return <Navigate to="/tests" replace/>
  const retake = () => askStart(load)
  const questions = exam?.questions || []

  const submit = async () => {
    if (!exam || status === 'submitting') return
    setStatus('submitting'); setError('')
    try {
      const scored = await submitServerTest(exam.sessionId, answers)
      const byId = new Map(scored.results.map(item => [item.id, item]))
      const graded = questions.map(question => ({ ...question, answer: byId.get(question.id)?.correctOption, explanation: byId.get(question.id)?.explanation || '' }))
      const errors = graded.filter(question => answers[question.id] !== question.answer).map(question => ({ ...question, selectedOption: answers[question.id], front: question.text, back: question.options[question.answer] }))
      setExam(value => ({ ...value, questions: graded }))
      setResult({ correct: scored.correct, total: scored.total, percent: scored.percent })
      setStatus('done')
      void proctor.finishExam()
      recordServerTest({ id: Date.now(), testId: id, type: 'mock', title: exam.title, score: scored.correct, total: scored.total, percent: scored.percent, certificateLevel: certificateGrade(scored.percent), questions: graded, errors, reward: scored.reward })
    } catch (submitError) { setError(submitError.message); setStatus('ready') }
  }

  return <div className="space-y-6"><ExamProctorModals proctor={proctor}/><div className="flex flex-wrap items-center justify-between gap-3"><Link to="/tests" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> Testlarga qaytish</Link><button onClick={retake} className="btn-secondary"><HiRefresh/> Yangi variant</button></div><section className="hero-panel"><p className="eyebrow">{subject.title}</p><h1 className="page-title">Milliy Sertifikat sinov testi</h1><p className="mt-2 text-sm text-slate-500">20 savol: 4 ta oson, 10 ta o‘rta, 6 ta qiyin. Natija serverda tekshiriladi.</p></section>
    {status === 'loading' && <div role="status" className="card-panel p-8 text-center font-bold">Savollar yuklanmoqda...</div>}
    {error && <div role="alert" className="card-panel border-red-200 p-5 text-sm text-red-600">{error} {status === 'error' && <button onClick={retake} className="btn-secondary ml-3">Qayta urinish</button>}</div>}
    {questions.map((question,index)=><article key={question.id} className="card-panel p-6"><div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{index+1}. {question.text}</h2><span className={`pill shrink-0 ${difficultyClass[question.difficulty]}`}>{difficultyLabel[question.difficulty]}</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2">{question.options.map((option,optionIndex)=><button key={`${option}-${optionIndex}`} disabled={Boolean(result) || status === 'submitting'} onClick={()=>setAnswers({...answers,[question.id]:optionIndex})} className={`rounded-xl border p-3 text-left text-sm ${answers[question.id]===optionIndex?'border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-500/10 dark:text-blue-200':'border-slate-200 dark:border-slate-700'}`}>{String.fromCharCode(65+optionIndex)}. {option}</button>)}</div>{result&&<p className={`mt-3 text-sm ${answers[question.id]===question.answer?'text-emerald-600':'text-red-600'}`}>{answers[question.id]!==question.answer&&question.options[question.answer]!==undefined&&<b className="mr-1">To‘g‘ri javob: {question.options[question.answer]}.</b>}{question.explanation}</p>}</article>)}
    {questions.length > 0 && <div className="flex justify-end">{result?<div className="card-panel flex items-center gap-5 p-5"><div><p className="text-sm text-slate-500">Natija</p><b className="text-2xl">{result.correct}/{result.total} · {result.percent}%</b></div><button onClick={retake} className="btn-primary"><HiRefresh/> Qayta ishlash</button></div>:<button disabled={Object.keys(answers).length<questions.length || status === 'submitting'} onClick={submit} className="btn-primary disabled:opacity-40">{status === 'submitting' ? 'Tekshirilmoqda...' : 'Testni yakunlash'}</button>}</div>}
  </div>
}
