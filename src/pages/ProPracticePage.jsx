import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HiArrowLeft, HiArrowRight, HiCheck, HiLockClosed, HiX } from 'react-icons/hi'
import { ContentStatus } from '../components/ContentStatus'
import { MathText } from '../components/MathText'
import { ProLock } from '../components/ProLock'
import { SingleQuestion } from '../components/ServerExam'
import { findKonspektCourse, localize } from '../data/konspekt'
import { apiErrorText } from '../utils/apiErrors'
import { fetchJson } from '../utils/fetchJson'

const URL = '/api/pro/practice'
const send = body => fetchJson(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
const dateText = ms => new Date(ms).toLocaleDateString('ru-RU')
const panelClass = 'card-panel p-6 sm:p-8'

function Progress({ progress }) {
  const { t } = useTranslation()
  return <div className="min-w-44">
    <div className="flex justify-between gap-3 text-xs"><span>{t('pro.practice.closed', progress)}</span>{progress.due > 0 && <b className="text-orange-600">{t('pro.practice.due', { count: progress.due })}</b>}</div>
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-orange-500" style={{ width: `${progress.closed / progress.total * 100}%` }}/></div>
  </div>
}

function TopicList({ fan, entry }) {
  const { i18n } = useTranslation()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let alive = true
    fetchJson(`${URL}?key=${entry.key}`).then(value => { if (alive) setData(value) }, failure => { if (alive) setError(failure.message) })
    return () => { alive = false }
  }, [entry.key, attempt])
  if (!data) return <section className={panelClass}><ContentStatus error={error} retry={() => { setError(''); setAttempt(value => value + 1) }}/></section>
  return <section className="grid gap-3 md:grid-cols-2">{data.topics.map(topic => <Link key={topic.id} to={`/pro/${fan}/mashq/${topic.id}`} className="card-panel flex items-center gap-4 p-4 transition hover:border-orange-300">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-black dark:bg-slate-800">{topic.locked ? <HiLockClosed/> : topic.id}</span>
    <span className="min-w-0 flex-1"><b className="block text-sm">{localize(entry.course.topics.find(item => item.id === topic.id), i18n.language)?.title}</b>{!topic.locked && <span className="mt-2 block"><Progress progress={topic}/></span>}</span>
  </Link>)}</section>
}

function ResultNote({ result }) {
  const { t } = useTranslation()
  const note = result.closed ? (result.nextDue ? t(result.calc ? 'pro.practice.typeClosed' : 'pro.practice.questionClosed', { date: dateText(result.nextDue) }) : t('pro.practice.finished')) : t(result.calc ? 'pro.practice.another' : 'pro.practice.again')
  return <div role="status" className={`mt-4 flex gap-2 rounded-xl px-4 py-3 text-sm leading-6 ${result.correct ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-200'}`}>
    {result.correct ? <HiCheck className="mt-1 shrink-0"/> : <HiX className="mt-1 shrink-0"/>}
    <span><b>{t(result.correct ? 'pro.practice.correct' : 'pro.practice.wrong')}</b> <MathText text={result.explanation}/> <span className="block">{note}</span></span>
  </div>
}

function Runner({ entry, topic, lang }) {
  const topicId = topic.id
  const { t } = useTranslation()
  // question — ekrandagi savol; next — javobdan keyin serverdan kelgan keyingi holat.
  const [view, setView] = useState(null)
  const [next, setNext] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let alive = true
    send({ key: entry.key, topicId, lang }).then(value => { if (alive) setView(value) }, failure => { if (alive) setError(failure.message) })
    return () => { alive = false }
  }, [entry.key, topicId, lang, attempt])

  if (error === 'pro_required' || error === 'subscription_required') return <section className={panelClass}><ProLock title={topic.title}/></section>
  if (!view) return <section className={panelClass}><ContentStatus error={error} retry={() => { setError(''); setAttempt(value => value + 1) }}/></section>

  const { question } = view
  const advance = value => { setView(value); setNext(null); setSelected(null) }
  const answer = async option => {
    if (selected !== null) return
    setSelected(option)
    setError('')
    try {
      const value = await send({ key: entry.key, topicId, lang, answer: { id: question.id, option } })
      // Natijasiz javob: savolga boshqa tabda javob berilgan — joriy savolga o'tamiz.
      if (value.result) setNext(value)
      else advance(value)
    } catch (failure) { setError(failure.message); setSelected(null) }
  }
  const progress = (next || view).progress
  return <section className={panelClass}>
    <Progress progress={progress}/>
    {!question ? <div className="py-12 text-center"><h2 className="text-2xl font-black">{t('pro.practice.done')}</h2><p className="mt-3 text-sm text-slate-500">{progress.nextDue ? t('pro.practice.doneText', { date: dateText(progress.nextDue) }) : t('pro.practice.allDone')}</p></div> : <div className="mt-6">
      {question.calc && <p className="text-xs font-bold uppercase tracking-wider text-orange-600">{t('pro.practice.streak', { count: question.streak })}</p>}
      <p className="mt-2 whitespace-pre-line text-lg font-semibold leading-8"><MathText text={question.text}/></p>
      <SingleQuestion question={question} value={selected} onChange={answer} detail={next?.result}/>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-200">{apiErrorText(error)}</p>}
      {next && <><ResultNote result={next.result}/><button type="button" autoFocus onClick={() => advance(next)} className="btn-primary mt-5 bg-orange-500 hover:bg-orange-600">{t('pro.practice.next')} <HiArrowRight/></button></>}
    </div>}
  </section>
}

export function ProPracticePage() {
  const { t, i18n } = useTranslation()
  const { fan, topicId } = useParams()
  const entry = findKonspektCourse('toplam', fan, 'pro')
  if (!entry) return <Navigate to="/pro" replace/>
  const topic = localize(entry.course.topics.find(item => String(item.id) === topicId), i18n.language)
  if (topicId && !topic) return <Navigate to={`/pro/${fan}/mashq`} replace/>
  return <div className="space-y-6">
    <Link to={topic ? `/pro/${fan}/mashq` : `/pro/${fan}/toplam`} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft/> {t(topic ? 'pro.practice.backToTopics' : 'pro.collection')}</Link>
    <section className="hero-panel"><p className="eyebrow text-orange-600">{t(`pro.subjects.${fan}`)} · {t('pro.practice.title')}</p><h1 className="page-title">{topic?.title || t('pro.practice.topics')}</h1>{!topic && <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">{t('pro.practice.info')}</p>}</section>
    {topic ? <Runner key={`${topic.id}:${i18n.language}`} entry={entry} topic={topic} lang={i18n.language}/> : <TopicList key={entry.key} fan={fan} entry={entry}/>}
  </div>
}
