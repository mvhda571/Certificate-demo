import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HiArrowRight } from 'react-icons/hi'
import { useTestStore } from '../store/useTestStore'
import { apiErrorText } from '../utils/apiErrors'
import { examSubjects } from '../data/examSubjects'
import { fetchJson } from '../utils/fetchJson'
import { ExamProctorModals, useExamProctor } from '../hooks/useExamProctor'
import { ServerExam } from '../components/ServerExam'
import { attemptFromResult } from '../utils/examResult'

// Milliy sertifikat fanlari (tuzilma: docs/milliy-sertifikat-reja.md); DTM variantlari boshqa imtihon, shuning uchun alohida.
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
  { id: 'matematika-dtm', title: 'Matematika (DTM)', total: 40, minutes: 90, badge: 'DTM kirish imtihoni variantlari', note: 'Bu milliy sertifikat emas: OTMga kirish imtihoni variantlari, faqat yopiq testlar.' },
]

export function MockTestPage() {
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
  const errorBox = error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-200">{apiErrorText(error)}</p>

  if (view === 'catalog') return <div className="space-y-6">
    <section className="hero-panel"><p className="eyebrow">Mock imtihonlar</p><h1 className="page-title">Test turini tanlang</h1><p className="mt-3 text-sm text-slate-500">Mavzular bo‘yicha sinov testi yoki Milliy sertifikat formatidagi to‘liq mock.</p></section>
    <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
      <button onClick={() => setView('platform-subjects')} className="group card-panel flex items-center gap-4 p-5 text-left transition hover:-translate-y-1 hover:border-emerald-400 sm:p-7"><div className="min-w-0 flex-1"><p className="eyebrow">Sinov testi</p><h2 className="mt-2 text-xl font-black sm:text-2xl">Mavzular bo‘yicha sinov testi</h2><p className="mt-2 text-sm text-slate-500">{examSubjects.length} ta fan, 20 ta aralash savol, 40 daqiqa.</p></div><HiArrowRight className="h-5 w-5 shrink-0 text-emerald-500"/></button>
      <button onClick={() => setView('subjects')} className="group card-panel flex items-center gap-4 p-5 text-left transition hover:-translate-y-1 hover:border-blue-400 sm:p-7"><div className="min-w-0 flex-1"><p className="eyebrow">Milliy sertifikat formati</p><h2 className="mt-2 text-xl font-black sm:text-2xl">To‘liq mock imtihon</h2><p className="mt-2 text-sm text-slate-500">6 ta fan: matematika, fizika, kimyo, biologiya, tarix, ona tili va adabiyot.</p></div><HiArrowRight className="h-5 w-5 shrink-0 text-blue-500"/></button>
    </div>
  </div>

  if (view === 'platform-subjects') return <div className="space-y-6"><button onClick={() => setView('catalog')} className="btn-secondary">← Orqaga</button><section className="hero-panel"><p className="eyebrow">Sinov testi</p><h1 className="page-title">Fanni tanlang</h1><p className="mt-3 text-sm text-slate-500">Har bir testda 20 ta aralashtirilgan savol, 40 daqiqa.</p></section><div className="grid gap-5 sm:grid-cols-2">{examSubjects.map(item => <Link key={item.id} to={`/tests/${item.id}`} className="card-panel p-6 transition hover:-translate-y-1 hover:border-emerald-400"><h2 className="text-xl font-black">{item.title}</h2><p className="mt-2 text-sm text-slate-500">20 savol · 40 daqiqa</p><span className="btn-primary mt-5">Testni ochish</span></Link>)}</div></div>

  if (view === 'subjects') return <div className="space-y-6"><button onClick={() => setView('catalog')} className="btn-secondary">← Orqaga</button><section className="hero-panel"><p className="eyebrow">Milliy sertifikat formati</p><h1 className="page-title">Fanni tanlang</h1><p className="mt-3 text-sm text-slate-500">Savollar soni, turlari va vaqti milliy sertifikat imtihoni tuzilishiga mos. Savollar original, natija taxminiy.</p></section><div className="grid gap-4 sm:grid-cols-2">{MOCK_SUBJECTS.map(item => <button key={item.id} onClick={() => { setVariants(null); setSubject(item); setError(''); setView('variants') }} className="card-panel p-6 text-left hover:border-blue-500"><b className="text-xl">{item.title}</b><p className="mt-2 text-sm font-semibold text-blue-600">{item.badge}</p><p className="mt-2 text-sm text-slate-500">{item.total} savol · {item.minutes} daqiqa</p></button>)}</div></div>

  return <div className="space-y-6">
    <ExamProctorModals proctor={proctor}/>
    <button onClick={() => setView('subjects')} className="btn-secondary">← Fanlarga qaytish</button>
    <section className="hero-panel"><p className="eyebrow text-blue-600">{subject.title} · {subject.total} savol · {subject.minutes} daqiqa</p><h1 className="page-title">Variantni tanlang</h1><p className="mt-3 text-sm text-slate-500">{subject.note} Natijadagi daraja taxminiy — haqiqiy imtihonda Rasch modeli ishlatiladi.</p></section>
    {errorBox}
    {!variants?.length ? <div role="status" className="card-panel p-8 text-center"><p className="font-bold">{variants == null ? 'Variantlar yuklanmoqda...' : 'Hozircha variant yo‘q.'}</p></div>
      : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{variants.map(variant => <button key={variant.id} onClick={() => startVariant(variant)} className="card-panel p-6 text-left transition hover:-translate-y-1 hover:border-blue-400"><b className="text-lg">{variant.label}</b><p className="mt-2 text-sm text-slate-500">{variant.count} savol · {subject.minutes} daqiqa</p><span className="btn-primary mt-5">Boshlash</span></button>)}</div>}
    {exam && <ServerExam key={exam.key} start={exam.start} subtitle={`${subject.title} · ${subject.badge}`} onFinished={finished} onClose={() => setExam(null)} onRetry={() => startVariant(exam.variant)}/>}
  </div>
}
