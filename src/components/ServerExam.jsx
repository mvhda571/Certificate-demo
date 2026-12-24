import { useCallback, useEffect, useRef, useState } from 'react'
import { HiArrowRight as FiArrowRight, HiCheck as FiCheck, HiClock as FiClock, HiRefresh as FiRefresh, HiX as FiX } from 'react-icons/hi'
import { fetchJson } from '../utils/fetchJson'
import { apiErrorText } from '../utils/apiErrors'
import { MathText } from './MathText'
import { ReportQuestionButton } from './ReportQuestionButton'
import { ShareResultButtons } from './ShareResultButtons'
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
        {detail && !ok && <span className="w-full text-xs font-bold text-emerald-700 dark:text-emerald-300">To‘g‘ri: {LETTERS[detail.answer[i]]}</span>}
      </label>
    })}
  </div>
}

const PLACEHOLDERS = { text: 'Javobni yozing', math: 'Masalan: 5/6, 2+3√5 yoki π/3' }

function OpenQuestion({ question, value, onChange, detail }) {
  const parts = question.parts?.length ? question.parts : [{ label: '', text: '' }]
  const values = Array.isArray(value) ? value : [value ?? '']
  return <div className="mt-3 space-y-2">{question.type === 'written' && <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">Yechimni qog‘ozda to‘liq yozing, bu yerga har bandning yakuniy javobini kiriting. Haqiqiy imtihonda yechim yo‘li ham baholanadi: test tugagach namunaviy yechim bilan solishtiring.</p>}{parts.map((part, i) => <label key={i} className="block text-sm">
    {part.label && <b className="mr-2">{part.label})</b>}{part.text && <MathText text={part.text}/>}{question.type === 'written' && <span className="ml-1 text-xs text-slate-500">({question.weights[i]} ball)</span>}
    <input disabled={Boolean(detail)} value={detail ? detail.selected[i] : values[i] ?? ''} onChange={event => { const next = [...values]; next[i] = event.target.value; onChange(parts.length === 1 ? next[0] : next) }} placeholder={PLACEHOLDERS[question.hint] || 'Masalan: 12, -3 yoki 5/6'} maxLength={200}
      className={`mt-1 w-full rounded-xl border px-3 py-2 dark:bg-slate-900 ${detail ? (detail.partsCorrect?.[i] ?? detail.correct ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'border-red-400 bg-red-50 dark:bg-red-500/10') : 'border-slate-300 dark:border-slate-600'}`}/>
    {question.hint === 'math' && !detail && <span className="mt-1 flex gap-2">{['√', 'π', '^'].map(sign => <button type="button" key={sign} aria-label={`${sign} belgisini qo‘shish`} onClick={event => { const next = [...values]; next[i] = `${values[i] ?? ''}${sign}`; onChange(parts.length === 1 ? next[0] : next); event.currentTarget.closest('label').querySelector('input').focus() }} className="rounded-lg border border-slate-300 px-3 py-1 font-semibold dark:border-slate-600">{sign}</button>)}</span>}
  </label>)}</div>
}

function EssayQuestion({ value = '', onChange, detail }) {
  const text = detail ? detail.selected || '' : value
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  return <div className="mt-3">
    <textarea aria-label="Esse matni" rows={12} maxLength={5000} disabled={Boolean(detail)} value={text} onChange={event => onChange(event.target.value)} placeholder="Esseni shu yerga yozing" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-6 dark:border-slate-600 dark:bg-slate-900"/>
    <p className="mt-1 text-xs text-slate-500">{words} so‘z. Esse avtomatik baholanmaydi va umumiy ballga qo‘shilmaydi.</p>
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
      setSession({ ...data, deadlineMs: new Date(data.deadline).getTime() - offset })
    }, failure => { if (alive) setError(failure.message) })
    return () => { alive = false }
  }, [draft, startKey])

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

  const submitRef = useRef(submit)
  useEffect(() => { submitRef.current = submit })
  useEffect(() => {
    if (!session || result) return undefined
    const tick = () => {
      const left = Math.max(0, Math.round((session.deadlineMs - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) submitRef.current()
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [result, session])

  const shell = children => <div ref={scrollRef} className="fixed inset-0 z-[90] overflow-y-auto bg-slate-100 dark:bg-slate-950">{children}</div>
  if (!session) return shell(<div className="mx-auto max-w-xl p-8 text-center">
    {error ? <><p className="font-semibold text-red-600">{apiErrorText(error)}</p><button type="button" onClick={onClose} className="btn-secondary mt-4">Yopish</button></> : <p className="text-slate-500">Savollar yuklanmoqda…</p>}
  </div>)

  const { questions } = session
  const answeredCount = questions.filter((_, i) => isAnswered(answers[i])).length
  const details = result?.details || []
  const grade = result ? estimateGrade(result.percent) : null
  const weakTopics = result ? [...new Set(details.filter(d => !d.correct && d.topicId != null).map(d => d.topicId))].map(id => topics.find(topic => topic.id === id)).filter(Boolean) : []
  const extraActions = result && actions ? actions(result) : []

  return shell(<>
    <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
        <div className="min-w-0"><p className="truncate text-xs font-bold uppercase tracking-wider text-orange-600">{subtitle}</p><h2 className="truncate text-lg font-black">{session.title}</h2></div>
        {result ? <button type="button" onClick={onClose} className="icon-button" aria-label="Yopish"><FiX/></button> : <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="text-xs font-semibold text-slate-500 sm:text-sm">{answeredCount}/{questions.length}</span>
          <span role="timer" aria-label="Qolgan vaqt" className={`flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-lg font-black ${remaining !== null && remaining <= 60 ? 'bg-red-50 text-red-600 dark:bg-red-500/10' : 'bg-slate-100 dark:bg-slate-800'}`}><FiClock className="h-4 w-4"/>{formatTime(remaining ?? session.durationSeconds)}</span>
          {onExit && <button type="button" onClick={() => setConfirm('exit')} className="icon-button" aria-label={t('examUi.exit')}><FiX/></button>}
        </div>}
      </div>
      {!result && <div className="mx-auto mt-2 h-1.5 max-w-3xl overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${answeredCount / questions.length * 100}%` }}/></div>}
    </div>

    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      {draft && !result && <p role="status" className="mb-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">{t('examUi.resumed')}</p>}
      {!result && <p className="mb-4 text-xs text-slate-500">Vaqt: {Math.round(session.durationSeconds / 60)} daqiqa. Vaqt tugasa test avtomatik yakunlanadi. To‘g‘ri javob va izohlar test yakunlangach ko‘rsatiladi.</p>}
      {result && <div className="mb-8 rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900">
        <div ref={resultCardRef} className="flex flex-wrap items-center gap-5 bg-white p-1 dark:bg-slate-900">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-orange-100 text-xl font-black text-orange-600 dark:bg-orange-500/15">{result.maxPoints ? result.points : `${result.earned}/${result.max}`}</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Certificate Academy · {session.title}</p>
            <p className="text-xl font-black">{result.percent}% · {grade ? `Taxminiy daraja: ${grade}` : 'Taxminan sertifikat darajasiga yetmadi'}</p>
            <p className="mt-1 text-xs text-slate-500">Taxminiy: haqiqiy imtihonda ball Rasch modeli bo‘yicha hisoblanadi, shuning uchun daraja farq qilishi mumkin. Rasmiy chegaralar 75 ballik shkalada: A+ uchun 70 ball, ya’ni taxminan 93%.</p>
            <p className="mt-1 text-sm font-semibold text-emerald-600">{result.xpAwarded > 0 ? `+${result.xpAwarded} XP (yangi to‘g‘ri javoblar uchun)` : result.dailyLimit ? 'Bugungi test XP chegarasiga yetildi' : 'XP faqat avvalgi eng yaxshi natijangizdan oshgan to‘g‘ri javoblar uchun beriladi'}</p>
            {result.timedOut && <p className="mt-1 text-xs font-bold text-red-500">Vaqt tugadi — kechikib yuborilgan javoblar hisobga olinmadi.</p>}
          </div>
        </div>
        {result.sections && <div className="mt-5"><p className="text-sm font-bold">Bo‘limlar bo‘yicha natija ({result.points} / {result.maxPoints} ball)</p><ul className="mt-3 space-y-2">{result.sections.map(row => <li key={row.name} className="text-sm"><div className="flex justify-between gap-3"><span>{row.name}</span><b className="shrink-0">{row.earned} / {row.max}</b></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-orange-500" style={{ width: `${row.earned / row.max * 100}%` }}/></div></li>)}</ul></div>}
        <ShareResultButtons cardRef={resultCardRef} fileName={`natija-${session.title}`} shareText={`Certificate Academy: ${session.title} — ${result.percent}%`} className="mt-5"/>
        {weakTopics.length > 0 && onOpenTopic && <div className="mt-5"><p className="text-sm font-bold">Takrorlash kerak bo‘lgan mavzular</p><div className="mt-3 flex flex-wrap gap-2">{weakTopics.map(topic => <button type="button" key={topic.id} onClick={() => onOpenTopic(topic.id)} className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-left text-xs font-semibold text-orange-700 hover:bg-orange-50 dark:border-orange-500/30 dark:bg-slate-900 dark:text-orange-300">{topic.id}. {topic.title}</button>)}</div></div>}
        <div className="mt-6 flex flex-wrap gap-3">
          {onRetry && <button type="button" onClick={onRetry} className="btn-secondary"><FiRefresh/> Yangi variant</button>}
          {extraActions.map(action => <button type="button" key={action.label} onClick={action.onClick} className={action.primary ? 'btn-primary flex-1 bg-orange-500 hover:bg-orange-600' : 'btn-secondary'}>{action.label} {action.primary && <FiArrowRight/>}</button>)}
          {!extraActions.length && <button type="button" onClick={onClose} className="btn-primary flex-1 bg-orange-500 hover:bg-orange-600">Yopish</button>}
        </div>
      </div>}

      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-200">{apiErrorText(error)}</p>}
      <div className="space-y-6 rounded-3xl bg-white p-6 shadow-sm dark:bg-slate-900 sm:p-8">{questions.map((question, index) => {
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
          {detail && detail.type !== 'essay' && <div className={`mt-3 flex gap-2 rounded-xl px-4 py-3 text-sm leading-6 ${detail.correct ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-200'}`}>
            {detail.correct ? <FiCheck className="mt-1 shrink-0"/> : <FiX className="mt-1 shrink-0"/>}
            <span><b>{detail.correct ? 'To‘g‘ri.' : 'Noto‘g‘ri. To‘g‘ri javob: '}</b>{!detail.correct && <MathText text={answerText(detail)}/>}{detail.explanation && <> <b>Nega:</b> <MathText text={detail.explanation}/></>}</span>
          </div>}
          {detail?.id && <ReportQuestionButton questionId={detail.id} context={question.text}/>}
        </article>
      })}</div>
      {!result && <button type="button" disabled={submitting} onClick={() => setConfirm('submit')} className="btn-primary mt-6 w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50">{submitting ? 'Tekshirilmoqda…' : `Testni yakunlash (${answeredCount}/${questions.length})`}</button>}
    </div>
    {confirm && !result && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 p-4"><div role="dialog" aria-modal="true" aria-labelledby="exam-confirm" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900">
      <h2 id="exam-confirm" className="text-xl font-black">{t(confirm === 'exit' ? 'examUi.exitTitle' : 'examUi.submitTitle')}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{confirm === 'exit' ? t('examUi.exitText') : answeredCount < questions.length ? t('examUi.unanswered', { count: questions.length - answeredCount }) : t('examUi.allAnswered')}</p>
      <div className="mt-6 flex justify-end gap-3"><button type="button" autoFocus onClick={() => setConfirm('')} className="btn-secondary">{t('examUi.back')}</button><button type="button" onClick={() => { const action = confirm; setConfirm(''); if (action === 'exit') onExit(); else void submit() }} className="btn-primary bg-orange-500 hover:bg-orange-600">{t(confirm === 'exit' ? 'examUi.exit' : 'examUi.submit')}</button></div>
    </div></div>}
  </>)
}

