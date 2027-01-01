import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { HiArrowLeft as FiArrowLeft, HiArrowRight as FiArrowRight, HiBookOpen as FiBookOpen, HiCheck as FiCheck, HiDownload as FiDownload, HiExternalLink as FiExternalLink, HiDocumentText as FiFileText, HiGlobe as FiGlobe, HiLockClosed as FiLock, HiPlay as FiPlay, HiX as FiX } from 'react-icons/hi'
import { useHistoryGrades } from '../hooks/useHistoryGrades'
import { useLearningStore } from '../store/useLearningStore'
import { bestTopicPercent, useTestStore } from '../store/useTestStore'
import { TeacherAdvice } from '../components/TeacherAdvice'
import { KonspektLesson } from '../components/KonspektCourse'
import { ServerExam } from '../components/ServerExam'
import { attemptFromResult } from '../utils/examResult'
import { findKonspektCourse, historyTracks, isLaw, isPro, localize, TEST_DURATION_SECONDS, TOPIC_TEST_SIZE } from '../data/konspekt'
import { useKonspektCourse } from '../hooks/useKonspektCourse'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { ExamProctorModals, useExamProctor } from '../hooks/useExamProctor'
import { useLessonView } from '../hooks/useLessonView'
import { LessonBackButton } from '../components/LessonBackButton'
import { TranslationBadge } from '../components/TranslationBadge'
import { ContentStatus } from '../components/ContentStatus'
import { ProLock } from '../components/ProLock'
import { WeakTopicPrompt } from '../components/nishon/WeakTopicPrompt'
import { overlayMotion } from '../utils/modalMotion'
import PdfFrame from '../components/PdfFrame'

const EXAM_SIZES = { midterm: 20, final: 30 }

const newAttemptId = () => Date.now()
const PASS_PERCENT = 70
const trackIcons = { ozbekiston: FiBookOpen, jahon: FiGlobe }

function TrackChooser({ grade, tracks }) {
  const { t, i18n } = useTranslation()
  return <div className="space-y-7">
    <Link to="/subjects/tarix" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><FiArrowLeft/> {t('konspekt.backToGrades')}</Link>
    <section className="hero-panel"><p className="eyebrow text-orange-600">{t('konspekt.historyGrade', { grade })}</p><h1 className="page-title">{t('konspekt.chooseTrack')}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{t('konspekt.tracksInfo', { grade })}</p></section>
    <section className="grid gap-5 sm:grid-cols-2">{tracks.map(item => {
      const track = localize(item, i18n.language)
      const Icon = trackIcons[track.id] || FiBookOpen
      return <Link key={track.id} to={`/subjects/tarix/grade/${grade}/${track.id}`} className="group card-panel p-6 transition hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-500/10"><Icon className="h-6 w-6"/></span>
        <h2 className="mt-5 text-2xl font-black">{track.title}</h2>
        <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{track.description}</p>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold text-orange-600 dark:border-slate-800">{t('konspekt.openLessons')} <FiArrowRight className="transition group-hover:translate-x-1"/></div>
      </Link>
    })}</section>
  </div>
}

export function HistoryGradePage() {
  const { gradeId, track } = useParams()
  const tracks = historyTracks[gradeId]
  if (tracks && !track) return <TrackChooser grade={gradeId} tracks={tracks}/>
  if (track && !tracks?.some(item => item.id === track)) return <Navigate to={`/subjects/tarix/grade/${gradeId}`} replace />
  return <HistoryProgram key={`${gradeId}-${track || ''}`} grade={gradeId} track={track}/>
}

// Konspekt dasturi boshqa fanlarda ham ishlatiladi: `entry`, qaytish havolasi va sarlavha tashqaridan beriladi.
export function HistoryProgram({ grade, track, entry: entryOverride, backTo: backToOverride, backLabel, eyebrow }) {
  const { t, i18n } = useTranslation()
  const historyGrades = useHistoryGrades()
  const entry = entryOverride || findKonspektCourse(grade, track)
  // Konspekt interfeys tilida (tarjimasi bo'lsa); mavzu id'lari va progress kalitlari tildan qat'i nazar bir xil.
  const { course, lang: courseLang, loading, error, retry } = useKonspektCourse(entry)
  const konspekt = localize(entry, i18n.language)
  // Konspektning o'z davri bo'lsa (masalan, Jahon tarixi), darslik PDF'siz alohida dastur sifatida ko'rsatiladi.
  const data = konspekt?.period ? { period: konspekt.period, pdf: konspekt.pdf, count: course.topics.length, lessons: course.topics.map(topic => ({ id: topic.id, title: topic.title })) } : historyGrades[grade]
  const subjectKey = konspekt?.key || `tarix-${grade}`
  const trackTitle = localize(historyTracks[grade]?.find(item => item.id === track), i18n.language)?.title
  const backTo = backToOverride || (track ? `/subjects/tarix/grade/${grade}` : '/subjects/tarix')
  const { completed, completeLesson } = useLearningStore()
  const completeTest = useTestStore(state => state.completeTest)
  const attempts = useTestStore(state => state.attempts)
  const [activeId, setActiveId] = useState(() => course?.topics.find(topic => !completed[`${subjectKey}:${topic.id}`])?.id || 1)
  const [weakNext, setWeakNext] = useState(null)
  const [skippedWeak, setSkippedWeak] = useState([])
  const [viewer, setViewer] = useState(false)
  const [activeTest, setActiveTest] = useState(null)
  const proctor = useExamProctor(() => setActiveTest(null))
  const lessonView = useLessonView()
  const active = data?.lessons.find(item => item.id === activeId)
  const activeTopic = course?.topics.find(topic => topic.id === activeId)
  // Birinchi mavzularda karta kam bo'lsa (kimyo: mavzuga 3 ta), test ham qisqaroq — sahifada haqiqiy son ko'rsatiladi.
  const testableTopics = (course?.topics || []).filter(topic => topic.id <= activeId)
  const topicTestSize = isLaw(entry) ? activeTopic?.quiz?.length || 0 : Math.min(TOPIC_TEST_SIZE, (activeTopic?.quiz?.length || 0) + testableTopics.reduce((sum, topic) => sum + (topic.flashcards?.length || 0), 0))
  const completeCount = data?.lessons.filter(item => completed[`${subjectKey}:${item.id}`]).length || 0
  if (!data) return <Navigate to="/subjects/tarix" replace />

  const isDone = (id) => Boolean(completed[`${subjectKey}:${id}`])
  const bestOf = (id) => bestTopicPercent(attempts, subjectKey, id)
  const passed = (id) => bestOf(id) >= PASS_PERCENT || (isDone(id) && bestOf(id) < 0)
  // Mavzular istalgan tartibda ochiladi (tartib faqat tavsiya); mavzu testdan 70% olinganda "yakunlangan" bo'ladi.
  // Pro kurslarda qaysi mavzu ochiqligini obuna bo'yicha server hal qiladi (topic.locked).
  const showTopic = (id) => { setWeakNext(null); setActiveId(id); setActiveTest(null); lessonView.openLesson() }
  // Mavzu testi 70% dan past bo'lsa, keyingi mavzuga o'tishdan oldin Nishon bir marta qayta topshirishni taklif qiladi.
  const openTopic = (id) => {
    const best = bestOf(activeId)
    if (id > activeId && best >= 0 && best < PASS_PERCENT && !skippedWeak.includes(activeId)) setWeakNext({ id, percent: best })
    else showTopic(id)
  }
  // Oraliq va yakuniy test ham ochiq; Pro kursda barcha mavzulari ochiq bo'lgandagina (obuna).
  const examUnlocked = (exam) => !loading && !course.topics.slice(0, exam.lastTopic).some(topic => topic.locked)

  const programTitle = isPro(entry) ? konspekt.title : t('konspekt.program', { grade, title: trackTitle || konspekt?.title || t('ui.history5.subject') })
  const topicNotice = activeTopic && i18n.language !== 'uz' && !activeTopic.translated ? t(entry?.official ? 'konspekt.officialText' : 'konspekt.notTranslated') : null

  // Savollar, vaqt va baholash serverda (/api/tests/start, /api/tests/submit); test to'liq ekranga rozilikdan keyin boshlanadi.
  const startTest = (kind) => proctor.askStart(() => {
    const exam = kind === 'topic' ? null : course[kind]
    setActiveTest({
      kind, attempt: newAttemptId(), topicId: kind === 'topic' ? activeTopic.id : undefined,
      subtitle: exam ? `${programTitle} · ${exam.scope}` : programTitle,
      start: { source: 'konspekt', key: subjectKey, part: kind, ...(kind === 'topic' ? { topicId: activeTopic.id } : {}), lang: courseLang },
    })
  })

  const submitTest = (result) => {
    void proctor.finishExam()
    const topicTitle = activeTest.kind === 'topic' ? course.topics.find(item => item.id === activeTest.topicId)?.title : result.title
    completeTest(attemptFromResult(result, { title: activeTest.kind === 'topic' ? result.title : `${programTitle}: ${result.title}` }))
    setActiveTest(current => current && { ...current, percent: result.percent })
    if (result.lessonCompleted && !isDone(activeTest.topicId)) completeLesson(subjectKey, activeTest.topicId, topicTitle)
  }

  const testActions = (result) => {
    if (activeTest?.kind !== 'topic') return []
    const topicId = activeTest.topicId
    const actions = []
    if (Math.max(result.percent, bestOf(topicId)) < PASS_PERCENT) actions.push({ label: t('konspekt.redo'), onClick: () => { setActiveTest(null); startTest('topic') } })
    if (topicId === course.midterm.lastTopic) actions.push({ label: t('konspekt.midterm'), onClick: () => { setActiveTest(null); startTest('midterm') } })
    if (topicId === course.topics.length) actions.push({ label: t('konspekt.final'), primary: true, onClick: () => { setActiveTest(null); startTest('final') } })
    else actions.push({ label: t('konspekt.nextTopic'), primary: true, onClick: () => openTopic(topicId + 1) })
    return actions
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><Link to={backTo} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><FiArrowLeft/> {backLabel || (track ? t('konspekt.backToTracks') : t('konspekt.backToGrades'))}</Link><div className="min-w-52"><div className="flex justify-between text-xs"><span>{t('konspekt.progress')}</span><b>{Math.round(completeCount/data.lessons.length*100)}%</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-orange-500" style={{width:`${completeCount/data.lessons.length*100}%`}}/></div></div></div>
    <section className="hero-panel"><div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><p className="eyebrow text-orange-600">{eyebrow || `${t('konspekt.historyGrade', { grade })}${trackTitle ? ` · ${trackTitle}` : ''}`}</p><h1 className="page-title">{data.period}</h1><p className="mt-3 text-sm text-slate-500">{t('konspekt.stats', { count: data.count, lessons: data.lessons.length, done: completeCount })}</p>{course && !loading && !entry?.official && <TranslationBadge className="mt-3" translated={courseLang === 'uz' ? 0 : course.topics.filter(topic => topic.translated).length} total={data.lessons.length}/>}</div>{data.pdf && <div className="flex overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"><button onClick={() => setViewer(true)} className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold"><FiFileText/> {t('konspekt.viewPdf')}</button><a href={data.pdf} download aria-label={t('ui.download')} className="grid place-items-center border-l border-slate-200 px-3 dark:border-slate-700"><FiDownload/></a><a href={data.pdf} target="_blank" rel="noreferrer" aria-label={t('ui.openNewWindow')} className="grid place-items-center border-l border-slate-200 px-3 dark:border-slate-700"><FiExternalLink/></a></div>}</div></section>
    <div className="grid gap-6 xl:grid-cols-[350px_1fr]">
      <aside className={`card-panel h-fit p-3 xl:max-h-[75vh] xl:overflow-y-auto ${lessonView.listClass}`}><p className="px-3 py-2 text-xs font-bold uppercase tracking-widest text-slate-400">{course ? t('konspekt.planTitle') : t('konspekt.bookTopics')}</p>{data.lessons.map((item, index) => { const done = completed[`${subjectKey}:${item.id}`]; const section = course?.topics[index]?.section; const newSection = section && section !== course.topics[index - 1]?.section; return <div key={item.id}>{newSection && <p className="px-3 pb-1 pt-4 text-[11px] font-black uppercase tracking-wider text-orange-500">{section}</p>}<button onClick={() => openTopic(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${activeId === item.id ? 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-black ${done ? 'bg-orange-500 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{done ? <FiCheck/> : !course?.topics[index]?.locked ? item.id : <FiLock/>}</span><span className="font-semibold">{item.title}</span></button>{course && item.id === course.midterm.lastTopic && <button disabled={!examUnlocked(course.midterm)} onClick={() => startTest('midterm')} className="my-2 ml-11 inline-flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-bold text-orange-600 disabled:bg-transparent disabled:text-slate-300 dark:bg-orange-500/10">{examUnlocked(course.midterm) ? <FiPlay/> : <FiLock/>} {t('konspekt.midtermButton', { scope: course.midterm.scope, count: EXAM_SIZES.midterm })}</button>}</div>})}{course && <button disabled={!examUnlocked(course.final)} onClick={() => startTest('final')} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-bold text-white disabled:bg-slate-100 disabled:text-slate-400 dark:bg-orange-600 dark:disabled:bg-slate-800"><FiPlay/> {t('konspekt.finalButton', { count: EXAM_SIZES.final })}</button>}</aside>
      {course ? <article className={`card-panel min-w-0 p-6 sm:p-8 ${lessonView.lessonClass}`}><LessonBackButton onClick={lessonView.backToList}/>{loading ? <ContentStatus error={error} retry={retry}/> : activeTopic.locked ? <ProLock title={activeTopic.title}/> : <KonspektLesson key={activeTopic.id} topic={activeTopic} done={passed(activeTopic.id)} best={bestOf(activeTopic.id)} isLast={activeTopic.id === course.topics.length} midtermAfter={activeTopic.id === course.midterm.lastTopic} testSize={topicTestSize} durationMinutes={TEST_DURATION_SECONDS / 60} notice={topicNotice} onStartTest={() => startTest('topic')} onNext={() => openTopic(activeTopic.id + 1)} onFinal={() => startTest('final')} onMidterm={() => startTest('midterm')}/>}</article> : <article className={`card-panel p-6 sm:p-8 ${lessonView.lessonClass}`}><LessonBackButton onClick={lessonView.backToList}/>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow text-orange-600">{t('ui.history5.topic', { id: active.id })}</p><h2 className="mt-2 text-3xl font-black">{t('ui.history5.heading', { id: active.id, title: active.title })}</h2></div><span className="pill bg-slate-100 text-slate-500 dark:bg-slate-800">{t('ui.history5.pages', { pages: active.pages })}</span></div>
        <section className="mt-7"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-500">{t('ui.history5.explain')}</p><p className="mt-3 text-base leading-8 text-slate-600 dark:text-slate-300">{active.summary}</p><p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-200">{active.facts.map((fact, index) => <strong key={fact} className="mr-2 font-extrabold text-slate-950 dark:text-white">{fact}{index < active.facts.length - 1 ? ';' : '.'}</strong>)}</p></section>
        <section className="mt-7 rounded-2xl bg-slate-50 p-5 dark:bg-slate-800/70"><h3 className="font-bold">{t('ui.history5.facts')}</h3><ul className="mt-4 space-y-3">{active.facts.map((fact) => <li key={fact} className="flex gap-3 text-sm leading-6"><FiCheck className="mt-1 shrink-0 text-orange-500"/><span>{fact}</span></li>)}</ul></section>
        <section className="mt-7 rounded-2xl border border-orange-200 p-5 dark:border-orange-500/20"><h3 className="font-bold">{t('ui.history5.quick')}</h3><ol className="mt-3 space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{active.quickQuestions.map((question, index) => <li key={question}><b>{index + 1}.</b> {question}</li>)}</ol></section>
        <TeacherAdvice subject="tarix" lesson={active}/>
        <div className="mt-7 flex justify-end"><button onClick={() => completeLesson(subjectKey, active.id, active.title)} className="btn-primary bg-orange-700 hover:bg-orange-800"><FiCheck/>{completed[`${subjectKey}:${active.id}`] ? t('ui.history5.done') : t('ui.history5.complete')}</button></div>
      </article>}
    </div>
    <ExamProctorModals proctor={proctor}/>
    <AnimatePresence>{weakNext && <WeakTopicPrompt percent={weakNext.percent} need={PASS_PERCENT} onClose={() => setWeakNext(null)}
      onRetry={() => { setWeakNext(null); setActiveTest(null); startTest('topic') }}
      onContinue={() => { setSkippedWeak(list => [...list, activeId]); showTopic(weakNext.id) }}/>}</AnimatePresence>
    {activeTest && <ServerExam key={activeTest.attempt} start={activeTest.start} subtitle={activeTest.subtitle} topics={course.topics} onFinished={submitTest} onClose={() => setActiveTest(null)} onExit={proctor.confirmExit} onRetry={() => { const kind = activeTest.kind; setActiveTest(null); startTest(kind) }} onOpenTopic={openTopic} actions={testActions}/>}
    <AnimatePresence>{viewer && <motion.div {...overlayMotion} className="fixed inset-0 z-[80] flex flex-col bg-slate-950/90 p-3 sm:p-6"><div className="mx-auto flex w-full max-w-6xl items-center justify-between rounded-t-2xl bg-white px-4 py-3 dark:bg-slate-900"><b>{t('ui.history5.book', { grade })}</b><div className="flex gap-2"><a href={data.pdf} download className="btn-primary"><FiDownload/> {t('ui.download')}</a><button onClick={() => setViewer(false)} className="icon-button"><FiX/></button></div></div><PdfFrame title={t('ui.history5.book', { grade })} src={data.pdf}/></motion.div>}</AnimatePresence>
  </div>
}
