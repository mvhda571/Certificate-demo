import { examMood } from './nishon/examMood'
import { MyNishon } from './nishon/MyNishon'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HiArrowRight as FiArrowRight, HiCheck as FiCheck, HiClock as FiClock, HiRefresh as FiRefresh, HiX as FiX } from 'react-icons/hi'
import { fetchJson } from '../utils/fetchJson'
import { apiErrorText } from '../utils/apiErrors'
import { testTitle } from '../utils/examResult'
import { EssayCheck } from './EssayCheck'
import { MathText } from './MathText'
import { ReportQuestionButton } from './ReportQuestionButton'
import { ShareResultButtons } from './ShareResultButtons'
import { countWords } from '../utils/essay'
import { clearDraft, readDraft, saveDraft } from '../utils/examDraft'
import { useUserStore } from '../store/useUserStore'
import { useTranslation } from 'react-i18next'
import { answerText, estimateGrade, LETTERS } from '../utils/examResult'

const formatTime = seconds => `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

export function SingleQuestion({ question, value, onChange, detail }) {
  return <div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => {
    let tone = 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
    if (!detail && value === optionIndex) tone = 'border-orange-500 bg-orange-50 text-orange-900 dark:bg-orange-500/10 dark:text-orange-200'
    if (detail && optionIndex === detail.answer) tone = 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200'
    if (detail && optionIndex === detail.selected && !detail.correct) tone = 'border-red-400 bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-200'
    return <button type="button" key={`${optionIndex}-${option}`} disabled={Boolean(detail)} aria-pressed={value === optionIndex} onClick={() => onChange(optionIndex)} className={`rounded-xl border p-3 text-left text-sm transition ${tone}`}>{LETTERS[optionIndex]}. <MathText text={option}/></button>
  })}</div>
}

function MatchingQuestion({ question, value = [], onChange, detail }) {
  const { t } = useTranslation()
  return <div className="mt-3 space-y-3">
    <ol className="grid gap-1 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">{question.options.map((option, i) => <li key={i}><b>{LETTERS[i]}.</b> <MathText text={option}/></li>)}</ol>
    {question.prompts.map((prompt, i) => {
      const picked = detail ? detail.selected[i] : value[i]
      const ok = detail && picked === detail.answer[i]
      return <label key={i} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm ${detail ? (ok ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-red-400 bg-red-50 dark:bg-red-500/10') : 'border-slate-200 dark:border-slate-700'}`}>
        <span><b>{i + 1}.</b> <MathText text={prompt}/></span>
        <select disabled={Boolean(detail)} value={picked ?? ''} onChange={event => { const next = [...value]; next[i] = event.target.value === '' ? null : Number(event.target.value); onChange(next) }} className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900">
          <option value="">—</option>
          {question.options.map((_, optionIndex) => <option key={optionIndex} value={optionIndex}>{LETTERS[optionIndex]}</option>)}
        </select>
        {detail && !ok && <span className="w-full text-xs font-bold text-emerald-700 dark:text-emerald-300">{t('ui.exam.correct')}: {LETTERS[detail.answer[i]]}</span>}
      </label>
    })}
  </div>
}

const PLACEHOLDERS = { text: 'ui.exam.phText', math: 'ui.exam.phMath' }

function OpenQuestion({ question, value, onChange, detail }) {
  const { t } = useTranslation()
  const parts = question.parts?.length ? question.parts : [{ label: '', text: '' }]
  const values = Array.isArray(value) ? value : [value ?? '']
  return <div className="mt-3 space-y-2">{question.type === 'written' && <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">{t('ui.exam.writtenHint')}</p>}{parts.map((part, i) => <label key={i} className="block text-sm">
    {part.label && <b className="mr-2">{part.label})</b>}{part.text && <MathText text={part.text}/>}{question.type === 'written' && <span className="ml-1 text-xs text-slate-500">({t('ui.exam.points', { count: question.weights[i] })})</span>}
    <input disabled={Boolean(detail)} value={detail ? detail.selected[i] : values[i] ?? ''} onChange={event => { const next = [...values]; next[i] = event.target.value; onChange(parts.length === 1 ? next[0] : next) }} placeholder={t(PLACEHOLDERS[question.hint] || 'ui.exam.phNumber')} maxLength={200}
      className={`mt-1 w-full rounded-xl border px-3 py-2 dark:bg-slate-900 ${detail ? (detail.partsCorrect?.[i] ?? detail.correct ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-red-400 bg-red-50 dark:bg-red-500/10') : 'border-slate-300 dark:border-slate-600'}`}/>
    {question.hint === 'math' && !detail && <span className="mt-1 flex gap-2">{['√', 'π', '^'].map(sign => <button type="button" key={sign} aria-label={t('ui.exam.addSign', { sign })} onClick={event => { const next = [...values]; next[i] = `${values[i] ?? ''}${sign}`; onChange(parts.length === 1 ? next[0] : next); event.currentTarget.closest('label').querySelector('input').focus() }} className="rounded-lg border border-slate-300 px-3 py-1 font-semibold dark:border-slate-600">{sign}</button>)}</span>}
  </label>)}</div>
}

function EssayQuestion({ value = '', onChange, detail }) {
  const { t } = useTranslation()
  const text = detail ? detail.selected || '' : value
  const words = countWords(text)
  return <div className="mt-3">
    <textarea aria-label={t('ui.exam.essayLabel')} rows={12} maxLength={5000} disabled={Boolean(detail)} value={text} onChange={event => onChange(event.target.value)} placeholder={t('ui.exam.essayPh')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-6 dark:border-slate-600 dark:bg-slate-900"/>
    <p className="mt-1 text-xs text-slate-500">{t(detail ? 'essay.words' : 'ui.exam.essayNote', { count: words })}</p>
  </div>
}

const isAnswered = value => Array.isArray(value) ? value.some(item => item !== null && item !== undefined && String(item).trim() !== '') : value !== undefined && value !== null && String(value).trim() !== ''

/**
 * Server test sessiyasi: savollar /api/tests/start dan javobsiz keladi, vaqt server deadline'i bo'yicha,
 * yakunlanganda /api/tests/submit natija, to'g'ri javob va izohni qaytaradi.
 */
export function ServerExam({ start, subtitle, onFinished, onClose, onExit, onRetry, onOpenTopic, topics = [], actions }) {
  const { t } = useTranslation()
  const userId = useUserStore(state => state.profile.userId || state.profile.email)
  const startKey = JSON.stringify(start)
  // Yakunlanmagan test bo'lsa, o'sha savollar va javoblar bilan davom etadi (vaqt serverda to'xtamagan).
  const [draft] = useState(() => readDraft(userId, startKey))
  const [session, setSession] = useState(draft?.session || null)
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [answers, setAnswers] = useState(draft?.answers || {})
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [remaining, setRemaining] = useState(null)
  const resultCardRef = useRef(null)
  const scrollRef = useRef(null)

  useEffect(() => {
    if (draft) return undefined
    let alive = true
    fetchJson('/api/tests/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: startKey }).then(data => {
      if (!alive) return
      // Brauzer soati noto'g'ri bo'lsa ham vaqt server soati bo'yicha hisoblanadi.
      const offset = new Date(data.serverNow).getTime() - Date.now()
      const deadlineMs = new Date(data.deadline).getTime() - offset
      // Ikki qismli imtihon (kimyo, biologiya): avval testlar, keyin yozma ish, har birining o'z vaqti bor.
      setSession({ ...data, deadlineMs, partDeadlineMs: data.parts ? deadlineMs - data.parts[1].seconds * 1000 : null })
    }, failure => { if (alive) setError(failure.message) })
    return () => { alive = false }
  }, [draft, startKey, attempt])

  useEffect(() => { if (session && !result) saveDraft(userId, startKey, session, answers) }, [answers, result, session, startKey, userId])

  const submit = useCallback(async () => {
    if (!session || submitting || result) return
    setSubmitting(true)
    try {
      const graded = await fetchJson('/api/tests/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: session.sessionId, answers }) })
      clearDraft(userId, startKey)
      setResult(graded)
      onFinished?.(graded, session)
      scrollRef.current?.scrollTo({ top: 0 })
    } catch (failure) { if (failure.message === 'not_found') clearDraft(userId, startKey); setError(failure.message) } finally { setSubmitting(false) }
  }, [answers, onFinished, result, session, startKey, submitting, userId])

  const nextPart = useCallback(async () => {
    if (!session?.partDeadlineMs || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const data = await fetchJson('/api/tests/part', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: session.sessionId, answers }) })
      const offset = new Date(data.serverNow).getTime() - Date.now()
      setSession(current => ({ ...current, partDeadlineMs: null, partDone: true, deadlineMs: new Date(data.deadline).getTime() - offset }))
      scrollRef.current?.scrollTo({ top: 0 })
    } catch (failure) { setError(failure.message) } finally { setSubmitting(false) }
  }, [answers, session, submitting])

  const finishRef = useRef(submit)
  useEffect(() => { finishRef.current = session?.partDeadlineMs ? nextPart : submit })
  useEffect(() => {
    if (!session || result) return undefined
    const tick = () => {
      const left = Math.max(0, Math.round(((session.partDeadlineMs || session.deadlineMs) - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) finishRef.current()
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [result, session])

  // Sahifa ustida, body ichida chiziladi: sayt sarlavhasi (z-999) taymer va chiqish tugmasini yopib qolmasin.
  const shell = children => createPortal(<div ref={scrollRef} className="fixed inset-0 z-[1100] overflow-y-auto bg-slate-100 text-slate-950 dark:bg-slate-950 dark:text-slate-100">{children}</div>, document.body)
  if (!session) return shell(<div className="mx-auto max-w-xl p-8 text-center">
    {error ? <><p className="font-semibold text-red-600">{apiErrorText(error)}</p><div className="mt-4 flex justify-center gap-3"><button type="button" onClick={() => { setError(''); setAttempt(value => value + 1) }} className="btn-primary">{t('konspekt.retry')}</button><button type="button" onClick={onClose} className="btn-secondary">{t('ui.close')}</button></div></> : <p className="text-slate-500">{t('ui.exam.loading')}</p>}
  </div>)

  const { questions } = session
  const title = testTitle(t, session)
  const firstPart = Boolean(session.partDeadlineMs)
  const split = session.parts?.[0].count || 0
  // Imtihon paytida faqat joriy qism ko'rinadi, natijada hammasi.
  const shown = index => Boolean(result) || !split || (index < split) === firstPart
  const visibleCount = questions.filter((_, i) => shown(i)).length
  const answeredCount = questions.filter((_, i) => shown(i) && isAnswered(answers[i])).length
  const details = result?.details || []
  const grade = result ? estimateGrade(result.percent) : null
  const weakTopics = result ? [...new Set(details.filter(d => !d.correct && d.topicId != null).map(d => d.topicId))].map(id => topics.find(topic => topic.id === id)).filter(Boolean) : []
  const extraActions = result && actions ? actions(result) : []

  return shell(<>
    <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 pb-3 pt-[calc(.75rem+var(--tg-top,0px))] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
        <div className="min-w-0"><p className="truncate text-xs font-bold uppercase tracking-wider text-orange-600">{subtitle}</p><h2 className="truncate text-lg font-black">{title}</h2></div>
        {result ? <button type="button" onClick={onClose} className="icon-button" aria-label={t('ui.close')}><FiX/></button> : <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="text-xs font-semibold text-slate-500 sm:text-sm">{answeredCount}/{visibleCount}</span>
          <span role="timer" aria-label={t('ui.exam.timeLeft')} className={`flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-lg font-black ${remaining !== null && remaining <= 60 ? 'bg-red-50 text-red-600 dark:bg-red-500/10' : 'bg-slate-100 dark:bg-slate-800'}`}><FiClock className="h-4 w-4"/>{formatTime(remaining ?? session.durationSeconds)}</span>
          {onExit && <button type="button" onClick={() => setConfirm('exit')} className="icon-button" aria-label={t('examUi.exit')}><FiX/></button>}
        </div>}
      </div>
      {!result && <div className="mx-auto mt-2 h-1.5 max-w-3xl overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${answeredCount / visibleCount * 100}%` }}/></div>}
    </div>

    <div className={`mx-auto max-w-3xl px-4 pt-6 ${result ? 'pb-16' : ''}`}>
      {draft && !result && <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">{t('examUi.resumed')}</p>}
      {!result && <p className="mb-4 text-xs text-slate-500">{split ? t(firstPart ? 'examUi.part1' : 'examUi.part2', { minutes: session.parts[firstPart ? 0 : 1].seconds / 60, next: session.parts[1].seconds / 60 }) : t('ui.exam.info', { minutes: Math.round(session.durationSeconds / 60) })}</p>}
      {result && <div className="mb-8 rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900">
        <div ref={resultCardRef} className="flex flex-wrap items-center gap-5 bg-white p-1 dark:bg-slate-900 sm:flex-nowrap">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-orange-100 text-xl font-black text-orange-600 dark:bg-orange-500/15">{result.maxPoints ? result.points : `${result.earned}/${result.max}`}</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Certificate Academy · {title}</p>
            <p className="mb-1 text-lg font-black text-violet-700 dark:text-violet-300">{t(`nishon.result.${examMood(result.percent)}`)}</p>
            <p className="text-xl font-black">{result.percent}% · {grade ? t('ui.exam.grade', { grade }) : t('ui.exam.noGrade')}</p>
            <p className="mt-1 text-xs text-slate-500">{t('ui.exam.gradeNote')}</p>
            <p className="mt-1 text-sm font-semibold text-emerald-600">{result.xpAwarded > 0 ? t('ui.exam.xpNew', { xp: result.xpAwarded }) : result.dailyLimit ? t('ui.exam.xpLimit') : t('ui.exam.xpNone')}</p>
            {result.timedOut && <p className="mt-1 text-xs font-bold text-red-500">{t('ui.exam.timedOut')}</p>}
          </div>
          <MyNishon mood={examMood(result.percent)} className="mx-auto h-36 w-auto sm:ml-auto sm:mr-0"/>
        </div>
        {result.sections && <div className="mt-5"><p className="text-sm font-bold">{t('ui.exam.sections', { points: result.points, max: result.maxPoints })}</p><ul className="mt-3 space-y-2">{result.sections.map(row => <li key={row.name} className="text-sm"><div className="flex justify-between gap-3"><span>{row.name}</span><b className="shrink-0">{row.earned} / {row.max}</b></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-orange-500" style={{ width: `${row.earned / row.max * 100}%` }}/></div></li>)}</ul></div>}
        <ShareResultButtons cardRef={resultCardRef} fileName={`natija-${title}`} shareText={`Certificate Academy: ${title} — ${result.percent}%`} className="mt-5"/>
        {weakTopics.length > 0 && onOpenTopic && <div className="mt-5"><p className="text-sm font-bold">{t('ui.exam.weak')}</p><div className="mt-3 flex flex-wrap gap-2">{weakTopics.map(topic => <button type="button" key={topic.id} onClick={() => onOpenTopic(topic.id)} className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-left text-xs font-semibold text-orange-700 hover:bg-orange-50 dark:border-orange-500/30 dark:bg-slate-900 dark:text-orange-300">{topic.id}. {topic.title}</button>)}</div></div>}
        <div className="mt-6 flex flex-wrap gap-3">
          {onRetry && <button type="button" onClick={onRetry} className="btn-secondary"><FiRefresh/> {t('ui.exam.newVariant')}</button>}
          {extraActions.map(action => <button type="button" key={action.label} onClick={action.onClick} className={action.primary ? 'btn-primary flex-1 bg-orange-500 hover:bg-orange-600' : 'btn-secondary'}>{action.label} {action.primary && <FiArrowRight/>}</button>)}
          {!extraActions.length && <button type="button" onClick={onClose} className="btn-primary flex-1 bg-orange-500 hover:bg-orange-600">{t('ui.close')}</button>}
        </div>
      </div>}

      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-200">{apiErrorText(error)}</p>}
      <div className="space-y-6 rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900 sm:p-8">{questions.map((question, index) => {
        if (!shown(index)) return null
        const detail = details[index]
        const props = { question, value: answers[index], onChange: value => setAnswers(current => ({ ...current, [index]: value })), detail }
        return <article key={index}>
          {question.section && question.section !== questions[index - 1]?.section && <p className="mb-3 text-xs font-bold uppercase tracking-wider text-orange-600">{question.section}</p>}
          {question.stem && question.stem !== questions[index - 1]?.stem && <div className="mb-4 whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-6 dark:bg-slate-800/60"><MathText text={question.stem}/>{question.image && <img src={question.image} alt={question.imageAlt || ''} className="mt-3 max-h-60 max-w-full rounded-lg"/>}</div>}
          <p className="-mt-2 overflow-x-auto overflow-y-hidden whitespace-pre-line pb-1 pt-2 font-semibold leading-7">{question.number || index + 1}. <MathText text={question.text}/></p>
          {question.image && !question.stem && <img src={question.image} alt={question.imageAlt || ''} className="mt-3 max-h-72 max-w-full rounded-xl border border-slate-200 dark:border-slate-700" loading="lazy"/>}
          {question.type === 'single' && <SingleQuestion {...props}/>}
          {question.type === 'matching' && <MatchingQuestion {...props}/>}
          {(question.type === 'open' || question.type === 'written') && <OpenQuestion {...props}/>}
          {question.type === 'essay' && <EssayQuestion {...props}/>}
          {detail?.type === 'essay' && <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 dark:bg-slate-800/60">{detail.explanation}</p>}
          {detail?.type === 'essay' && <EssayCheck sessionId={result.sessionId}/>}
          {detail && detail.type !== 'essay' && <div className={`mt-3 flex gap-2 rounded-xl px-4 py-3 text-sm leading-6 ${detail.correct ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-200'}`}>
            {detail.correct ? <FiCheck className="mt-1 shrink-0"/> : <FiX className="mt-1 shrink-0"/>}
            <span><b>{detail.correct ? t('ui.exam.right') : `${t('ui.exam.wrong')} `}</b>{!detail.correct && <MathText text={answerText(detail)}/>}{detail.explanation && <> <b>{t('ui.exam.why')}</b> <MathText text={detail.explanation}/></>}</span>
          </div>}
          {detail?.id && <ReportQuestionButton questionId={detail.id} context={question.text}/>}
        </article>
      })}</div>
      {/* Yakunlash tugmasi doim ekran pastida turadi. */}
      {!result && <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-slate-200 bg-slate-100/95 px-4 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95"><button type="button" disabled={submitting} onClick={() => setConfirm('submit')} className="btn-primary w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50">{submitting ? t('ui.exam.checking') : t(firstPart ? 'examUi.partFinish' : 'ui.exam.finish', { done: answeredCount, total: visibleCount })}</button></div>}
    </div>
    {confirm && !result && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4"><div role="dialog" aria-modal="true" aria-labelledby="exam-confirm" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900">
      <h2 id="exam-confirm" className="text-xl font-black">{t(confirm === 'exit' ? 'examUi.exitTitle' : firstPart ? 'examUi.partTitle' : 'examUi.submitTitle')}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{confirm === 'exit' ? t('examUi.exitText') : `${answeredCount < visibleCount ? t('examUi.unanswered', { count: visibleCount - answeredCount }) : t('examUi.allAnswered')}${firstPart ? ` ${t('examUi.partNext', { minutes: session.parts[1].seconds / 60 })}` : ''}`}</p>
      <div className="mt-6 flex justify-end gap-3"><button type="button" autoFocus onClick={() => setConfirm('')} className="btn-secondary">{t('examUi.back')}</button><button type="button" onClick={() => { const action = confirm; setConfirm(''); if (action === 'exit') onExit(); else void finishRef.current() }} className="btn-primary bg-orange-500 hover:bg-orange-600">{t(confirm === 'exit' ? 'examUi.exit' : firstPart ? 'examUi.partGo' : 'examUi.submit')}</button></div>
    </div></div>}
  </>)
}

