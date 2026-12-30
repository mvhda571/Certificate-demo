import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi'
import { apiErrorText } from '../utils/apiErrors'
import { fetchJson } from '../utils/fetchJson'
import { MathText } from './MathText'
import { SingleQuestion } from './ServerExam'

const SUBJECTS = [['matematika', 'matematika'], ['ona-tili', 'ona-tili-adabiyot'], ['tarix', 'tarix'], ['fizika', 'fizika'], ['kimyo', 'kimyo'], ['biologiya', 'biologiya'], ['huquq', 'huquq']]

// Landing'dan: ro'yxatdan o'tmasdan 5 ta savol. Javoblarni server tekshiradi, natija saqlanmaydi.
export function DemoTest({ onStart, onBack }) {
  const { t } = useTranslation()
  const [subject, setSubject] = useState('')
  const [questions, setQuestions] = useState(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const scroller = useRef(null)
  const toTop = () => scroller.current?.scrollTo({ top: 0 })

  useEffect(() => {
    if (!subject) return undefined
    let alive = true
    fetchJson(`/api/tests/demo?subject=${subject}`).then(data => { if (alive) setQuestions(data.questions) }, failure => { if (alive) { setError(failure.message); setSubject('') } })
    return () => { alive = false }
  }, [subject])

  const reset = () => { setSubject(''); setQuestions(null); setAnswers({}); setResult(null); setError(''); toTop() }
  const check = async () => {
    setChecking(true); setError('')
    try {
      setResult(await fetchJson('/api/tests/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject, answers: questions.map((_, i) => answers[i] ?? null) }) }))
      toTop()
    } catch (failure) { setError(failure.message) } finally { setChecking(false) }
  }
  const done = Object.keys(answers).length
  const note = t('demo.langNote')

  return <div ref={scroller} className="fixed inset-0 z-[100] overflow-y-auto bg-slate-100 text-slate-950 dark:bg-slate-950 dark:text-white">
    <main className={`mx-auto max-w-2xl px-4 pt-4 ${questions && !result ? '' : 'pb-16'}`}>
      <button type="button" onClick={subject ? reset : onBack} className="inline-flex items-center gap-2 rounded-xl py-2 pr-3 text-sm font-semibold text-slate-600 dark:text-slate-300"><FiArrowLeft/> {t(subject ? 'demo.other' : 'landing.back')}</button>
      <h1 className="mt-3 text-3xl font-black tracking-tight">{result ? t('demo.result', { earned: result.earned, max: result.max }) : t('demo.title')}</h1>
      {!result && <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('demo.hint')} {note}</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{apiErrorText(error)}</p>}

      {!subject && <><h2 className="mt-7 text-lg font-bold">{t('demo.pick')}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{SUBJECTS.map(([id, label]) => <button key={id} type="button" onClick={() => { setError(''); setSubject(id) }} className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 text-left font-bold shadow-sm transition hover:shadow-md dark:bg-slate-900">{t(`auth.onboarding.subjects.${label}`)} <FiArrowRight className="shrink-0 text-emerald-600"/></button>)}</div></>}
      {subject && !questions && <p role="status" className="mt-8 text-sm text-slate-500">{t('demo.loading')}</p>}

      {result && <section className="mt-5 rounded-3xl bg-slate-950 p-6 text-white dark:bg-slate-800">
        <h2 className="text-xl font-black">{t('demo.ctaTitle')}</h2><p className="mt-2 text-sm leading-6 text-slate-300">{t('demo.ctaText')}</p>
        <button type="button" onClick={onStart} className="btn-primary mt-5 w-full sm:w-auto">{t('demo.cta')} <FiArrowRight/></button>
      </section>}

      {questions && <ol className="mt-6 space-y-4">{questions.map((question, i) => {
        const detail = result?.details[i]
        return <li key={question.index} className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-900">
          <p className="font-semibold leading-7">{i + 1}. <MathText text={question.text}/></p>
          <SingleQuestion question={question} value={answers[i]} detail={detail} onChange={value => setAnswers(current => ({ ...current, [i]: value }))}/>
          {detail && <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300"><b className={detail.correct ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>{t(detail.correct ? 'demo.correct' : 'demo.wrong')}.</b> {t('demo.why')}: <MathText text={detail.explanation}/></p>}
        </li>
      })}</ol>}
      {questions && !result && <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-slate-200 bg-slate-100/95 px-4 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95"><p className="text-sm text-slate-500 dark:text-slate-400">{t('demo.answered', { done, total: questions.length })}</p><button type="button" onClick={check} disabled={!done || checking} className="btn-primary mt-2 w-full disabled:opacity-50">{t('demo.check')}</button></div>}
      {result && <button type="button" onClick={onStart} className="btn-primary mt-6 w-full">{t('demo.cta')} <FiArrowRight/></button>}
    </main>
  </div>
}
