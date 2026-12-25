import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FiActivity, FiAlertCircle, FiCheckSquare, FiChevronDown, FiCreditCard, FiDollarSign, FiGrid, FiInbox, FiMessageSquare, FiRefreshCw, FiSearch, FiSend, FiTrash2, FiTrendingUp, FiUsers, FiZap } from 'react-icons/fi'
import { PaymentCardsPanel, PremiumRequestsPanel } from '../components/PremiumAdminPanels'
import { QuestionReportsPanel } from '../components/QuestionReportsPanel'
import { QuestionReviewPanel } from '../components/QuestionReviewPanel'
import { MonitoringPanel } from '../components/MonitoringPanel'
import { formatDateTime, formatNumber } from '../utils/format'
import { premiumErrorText } from '../utils/premium'

const stageLabels = { grade9: '9-sinf', grade10: '10-sinf', grade11: '11-sinf', graduate: 'Abituriyent', student: 'Talaba', adult: 'Ishlaydi / boshqa' }
const subjectLabels = { 'ona-tili-adabiyot': 'Ona tili va adabiyot', matematika: 'Matematika', tarix: 'Tarix', 'ingliz-tili': 'Ingliz tili', fizika: 'Fizika', kimyo: 'Kimyo', biologiya: 'Biologiya', boshqa: 'Boshqa' }
const reasonLabels = { university: 'OTMga kirish', bonus: 'Qo‘shimcha ball / imtiyoz', check: 'Bilimini sinash', career: 'Ish / malaka', other: 'Boshqa' }
const goalLabels = { konspekt: 'Konspekt', tests: 'Testlar', mock: 'Imtihon simulyatsiyasi', tutor: 'AI Tutor', flashcards: 'Flashcardlar', mistakes: 'Xatolar ustida ishlash' }
const sourceLabels = { telegram: 'Telegram', instagram: 'Instagram', friend: 'Do‘stidan', school: 'Maktab / o‘qituvchi', search: 'Google / qidiruv', other: 'Boshqa' }
const categoryLabels = { technical: 'Texnik muammo', content: 'Dars mazmuni', suggestion: 'Taklif', other: 'Boshqa' }
const statusLabels = { new: 'Yangi', in_progress: 'Ko‘rib chiqilmoqda', resolved: 'Yopildi' }
const ACCESS = {
  trial: ['Sinovda', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'],
  paid: ['Obuna faol', 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'],
  expired: ['Muddati tugagan', 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'],
  admin: ['Admin', 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'],
}
const TABS = [['overview', 'Umumiy', FiGrid], ['payments', 'To‘lovlar', FiCreditCard], ['users', 'O‘quvchilar', FiUsers], ['messages', 'Xabarlar', FiMessageSquare], ['reports', 'Xatolar', FiAlertCircle], ['questions', 'Savollar', FiCheckSquare], ['monitoring', 'Monitoring', FiActivity]]

const formatDate = value => value ? formatDateTime(value) : '—'
const countryNames = new Intl.DisplayNames(['uz'], { type: 'region' })
const formatCountry = code => code ? `${countryNames.of(code) || code} (${code})` : 'Aniqlanmadi'
const formatRevenue = tiyin => `${formatNumber((Number(tiyin) || 0) / 100)} so‘m`
const formatSize = value => Number.isFinite(Number(value)) ? `${(Number(value) / (1024 * 1024)).toFixed(1)} MB` : '—'

async function requestJson(path, options) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(options?.body ? { 'Content-Type': 'application/json' } : {}) },
    ...options,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'request_failed')
  return result
}

function initialTab() {
  const hash = window.location.hash.slice(1)
  return TABS.some(([id]) => id === hash) ? hash : 'overview'
}

export function AdminPage() {
  const [tab, setTab] = useState(initialTab)
  const [overview, setOverview] = useState(null)
  const [overviewKey, setOverviewKey] = useState(0)

  useEffect(() => {
    let active = true
    requestJson('/api/admin/overview')
      .then(result => { if (active) setOverview(result) })
      .catch(error => { if (active) toast.error(error.message === 'forbidden' ? 'Bu bo‘lim faqat admin uchun.' : 'Statistikani yuklab bo‘lmadi.') })
    return () => { active = false }
  }, [overviewKey])

  const refreshOverview = useCallback(() => setOverviewKey(key => key + 1), [])
  const openTab = (id) => {
    setTab(id)
    window.history.replaceState(null, '', `#${id}`)
    refreshOverview()
  }
  const counts = { payments: overview?.overview?.pending_requests, messages: overview?.overview?.new_feedback }

  return <div className="space-y-5">
    <section className="relative flex flex-wrap items-end justify-between gap-3 overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 p-6 text-white shadow-xl sm:p-7">
      <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-2xl"/>
      <div className="relative"><p className="text-xs font-bold uppercase tracking-[.25em] text-emerald-300">Administrator</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Boshqaruv paneli</h1><p className="mt-1 text-sm text-slate-300">To‘lovlar, o‘quvchilar, xabarlar va platforma analitikasi.</p></div>
      <button type="button" onClick={refreshOverview} className="relative inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/20"><FiRefreshCw/> Yangilash</button>
    </section>
    <nav aria-label="Admin bo‘limlari" className="sticky top-2 z-20 flex gap-1 overflow-x-auto rounded-2xl bg-slate-100/95 p-1 backdrop-blur dark:bg-slate-800/95">
      {TABS.map(([id, label, Icon]) => <button key={id} type="button" onClick={() => openTab(id)} aria-current={tab === id ? 'page' : undefined} className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold transition ${tab === id ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}>
        <Icon/> {label}{counts[id] > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-red-500 px-1.5 text-[11px] text-white">{counts[id]}</span>}
      </button>)}
    </nav>
    {tab === 'overview' && <OverviewTab data={overview} onOpen={openTab}/>}
    {tab === 'payments' && <PaymentsTab/>}
    {tab === 'users' && <UsersTab/>}
    {tab === 'messages' && <MessagesTab onChange={refreshOverview}/>}
    {tab === 'reports' && <QuestionReportsPanel/>}
    {tab === 'questions' && <QuestionReviewPanel/>}
    {tab === 'monitoring' && <MonitoringPanel/>}
  </div>
}

function Stat({ label, value, hint, tone = 'slate' }) {
  const tones = { slate: 'bg-slate-50 dark:bg-slate-800/60', emerald: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-100', blue: 'bg-blue-50 text-blue-900 dark:bg-blue-500/10 dark:text-blue-100', red: 'bg-red-50 text-red-900 dark:bg-red-500/10 dark:text-red-100' }
  return <div className={`rounded-2xl p-4 ${tones[tone]}`}><p className="text-xs font-semibold opacity-70">{label}</p><p className="mt-1 text-2xl font-black">{value ?? 0}</p>{hint && <p className="mt-0.5 text-[11px] opacity-60">{hint}</p>}</div>
}

const subjectName = id => subjectLabels[id] || (id ? String(id).replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : 'Boshqa')
const sinceText = value => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (minutes < 60) return `${minutes} daq oldin`
  if (minutes < 1440) return `${Math.round(minutes / 60)} soat oldin`
  return formatDate(value).split(',')[0]
}

function Bars({ items }) {
  const max = Math.max(1, ...items.map(item => item.value))
  return <ul className="mt-3 space-y-2.5">{items.map(item => <li key={item.label}>
    <div className="flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{item.label}</span><span className="shrink-0 text-slate-500">{item.value}{item.extra ? ` · ${item.extra}` : ''}</span></div>
    <div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${Math.max(4, item.value / max * 100)}%` }}/></div>
  </li>)}</ul>
}

// Voronka, so'nggi faollik, fanlar va manbalar — admin bosh sahifasidagi analitika.
function Insights({ data }) {
  const f = data.funnel || {}
  const pct = value => f.registered ? `${Math.round((value || 0) / f.registered * 100)}%` : '0%'
  const funnel = [['Ro‘yxatdan o‘tgan', f.registered], ['Savollarga javob bergan', f.onboarded], ['Kamida 1 mavzu yoki test ishlagan', f.studied], ['Kamida 1 marta to‘lagan', f.paid]]
  return <>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card-panel p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold"><FiTrendingUp className="text-emerald-600"/> Voronka</h2>
        <p className="text-xs text-slate-500">O‘quvchilar qaysi bosqichda to‘xtab qolayotgani.</p>
        <ol className="mt-3 space-y-2">{funnel.map(([label, value], index) => <li key={label} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-500 text-sm font-black text-white">{index + 1}</span><span className="flex-1 text-sm font-semibold">{label}</span><b>{value ?? 0}</b><span className="w-11 text-right text-xs text-slate-500">{pct(value)}</span></li>)}</ol>
      </section>
      <section className="card-panel p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold"><FiZap className="text-amber-500"/> So‘nggi faollik</h2>
        <p className="text-xs text-slate-500">O‘quvchi mavzuni tugatsa yoki test ishlasa shu yerda chiqadi.</p>
        {data.recentActivity?.length
          ? <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">{data.recentActivity.map((event, index) => <li key={`${event.created_at}-${index}`} className="flex items-start gap-3 rounded-2xl border border-slate-100 p-3 text-sm dark:border-slate-800">
            <span className={`mt-0.5 rounded-lg px-2 py-0.5 text-[11px] font-bold ${event.event_type === 'test' ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>{event.event_type === 'test' ? 'Test' : 'Mavzu'}</span>
            <span className="min-w-0 flex-1"><b>{event.user_name}</b> <span className="text-slate-500">· {subjectName(event.subject_id)}</span><span className="block truncate text-slate-600 dark:text-slate-300">{event.lesson_title || '—'}</span></span>
            <span className="shrink-0 text-xs text-slate-400">{sinceText(event.created_at)}</span>
          </li>)}</ul>
          : <p className="mt-3 text-sm text-slate-500">Hali hech kim mavzu yoki test ishlamagan.</p>}
      </section>
    </div>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card-panel p-5 sm:p-6"><h2 className="font-bold">Eng ko‘p ishlangan fanlar · 30 kun</h2>{data.subjects?.length ? <Bars items={data.subjects.map(item => ({ label: subjectName(item.subject_id), value: item.events, extra: `${item.users} o‘quvchi` }))}/> : <p className="mt-3 text-sm text-slate-500">Ma’lumot yo‘q.</p>}</section>
      <section className="card-panel p-5 sm:p-6"><h2 className="font-bold">Bizni qayerdan bilishgan</h2>{data.sources?.length ? <Bars items={data.sources.map(item => ({ label: item.source === 'unknown' ? 'Ko‘rsatilmagan' : sourceLabels[item.source] || item.source, value: item.users }))}/> : <p className="mt-3 text-sm text-slate-500">Ma’lumot yo‘q.</p>}</section>
    </div>
  </>
}

function OverviewTab({ data, onOpen }) {
  const [period, setPeriod] = useState('day')
  const [analytics, setAnalytics] = useState(null)
  useEffect(() => {
    let active = true
    requestJson(`/api/admin/analytics?period=${period}`).then(result => { if (active) setAnalytics(result) }).catch(() => {})
    return () => { active = false }
  }, [period])
  const o = data?.overview
  if (!o) return <p role="status" className="py-8 text-center text-sm text-slate-500">Yuklanmoqda...</p>
  const todo = [
    o.pending_requests > 0 && ['payments', FiCreditCard, `${o.pending_requests} ta to‘lov cheki tasdiq kutyapti`, 'To‘lovlar bo‘limida chekni ko‘rib, tasdiqlang yoki rad eting.'],
    o.new_feedback > 0 && ['messages', FiInbox, `${o.new_feedback} ta yangi xabar`, 'O‘quvchilar taklif va savollariga javob yozing.'],
  ].filter(Boolean)
  return <div className="space-y-5">
    <section className="card-panel p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold"><FiAlertCircle className="text-amber-500"/> Bugun nima qilish kerak?</h2>
      {todo.length
        ? <div className="mt-3 grid gap-2 sm:grid-cols-2">{todo.map(([tab, Icon, title, hint]) => <button key={tab} type="button" onClick={() => onOpen(tab)} className="flex items-start gap-3 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-left transition hover:border-amber-400 dark:border-amber-500/30 dark:bg-amber-500/10"><Icon className="mt-0.5 shrink-0 text-amber-600"/><span><span className="block font-bold">{title}</span><span className="block text-sm text-slate-600 dark:text-slate-300">{hint}</span></span></button>)}</div>
        : <p className="mt-2 text-sm text-emerald-600">Hammasi joyida — kutayotgan to‘lov yoki xabar yo‘q.</p>}
    </section>
    <section className="card-panel p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-bold"><FiUsers className="text-blue-600"/> O‘quvchilar</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-5">
        <Stat label="Jami" value={o.total_users}/>
        <Stat label="Yangi (7 kun)" value={o.new_users_7d}/>
        <Stat label="Bepul sinovda" value={o.trial_users} tone="emerald"/>
        <Stat label="Obuna faol" value={o.premium_users} tone="blue"/>
        <Stat label="Muddati tugagan" value={o.expired_users} hint="To‘lov qilmagan" tone="red"/>
      </div>
    </section>
    <Insights data={data}/>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card-panel p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold"><FiDollarSign className="text-emerald-600"/> Moliya</h2>
        <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Jami daromad" value={formatRevenue(o.revenue_tiyin)}/><Stat label="To‘lovlar (30 kun)" value={o.payments_30d}/></div>
      </section>
      <section className="card-panel p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold"><FiActivity className="text-orange-500"/> Faollik (24 soat)</h2>
        <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Kirgan o‘quvchi" value={o.visitors_24h}/><Stat label="Hozir onlayn" value={o.active_sessions} hint="15 daqiqa ichida"/><Stat label="Tugallangan dars" value={o.completed_lessons} hint="Jami"/></div>
      </section>
    </div>
    <section className="card-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-bold">Faollik grafigi</h2><p className="text-sm text-slate-500">Tashriflar, kirishlar va yangi ro‘yxatdan o‘tishlar (Toshkent vaqti).</p></div>
        <select aria-label="Grafik davri" value={period} onChange={event => setPeriod(event.target.value)} className="form-input w-auto"><option value="day">Kunlik · 30 kun</option><option value="week">Haftalik · 12 hafta</option><option value="month">Oylik · 12 oy</option></select>
      </div>
      {analytics?.series?.length > 0 && <ActivityChart series={analytics.series}/>}
    </section>
    <p className="text-xs text-slate-400">Ma’lumotlar bazasi hajmi: {formatSize(o.database_size_bytes)}</p>
  </div>
}

function PaymentsTab() {
  return <div className="space-y-5">
    <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-100">
      <p className="font-bold">Qanday ishlaydi?</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5"><li>Pastda <b>“Karta qo‘shish”</b> tugmasi bilan pul tushadigan kartangizni kiriting.</li><li>O‘quvchi shu kartaga obuna summasini o‘tkazib, chek skrinshotini yuboradi.</li><li>“To‘lov cheklari” ro‘yxatida chekni ko‘ring va <b>Tasdiqlash</b>ni bosing — o‘quvchiga 30 kunlik obuna avtomatik qo‘shiladi.</li></ol>
    </section>
    <PaymentCardsPanel/>
    <PremiumRequestsPanel/>
  </div>
}

function UsersTab() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState({ search: '', offset: 0 })
  const [data, setData] = useState({ users: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ search: query.search, limit: '30', offset: String(query.offset) })
    requestJson(`/api/admin/users?${params}`)
      .then(result => { if (active) setData({ users: result.users, total: result.total }) })
      .catch(() => { if (active) toast.error('O‘quvchilarni yuklab bo‘lmadi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [query, reloadKey])
  const go = next => { setLoading(true); setQuery(next) }
  return <section className="card-panel p-5 sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-lg font-bold">O‘quvchilar</h2><p className="text-xs text-slate-500">{data.users.length ? `${query.offset + 1}–${query.offset + data.users.length}` : 0} / {data.total}</p></div>
      <form onSubmit={event => { event.preventDefault(); go({ search: search.trim(), offset: 0 }) }} className="flex w-full gap-2 sm:w-auto"><span className="relative flex-1"><FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} className="form-input pl-9" placeholder="Ism, email yoki shahar"/></span><button className="btn-secondary shrink-0">Qidirish</button></form>
    </div>
    <div className="mt-4 space-y-2">
      {data.users.map(user => <UserRow key={user.id} user={user} onChanged={() => setReloadKey(key => key + 1)}/>)}
      {loading && <p role="status" className="py-4 text-center text-sm text-slate-500">Yuklanmoqda...</p>}
      {!loading && data.users.length === 0 && <p className="py-5 text-center text-sm text-slate-500">{query.search ? 'Qidiruv bo‘yicha topilmadi.' : 'Hozircha o‘quvchi yo‘q.'}</p>}
    </div>
    <div className="mt-4 flex justify-end gap-2"><button type="button" disabled={loading || query.offset === 0} onClick={() => go({ ...query, offset: Math.max(0, query.offset - 30) })} className="btn-secondary disabled:opacity-50">Oldingi</button><button type="button" disabled={loading || query.offset + data.users.length >= data.total} onClick={() => go({ ...query, offset: query.offset + 30 })} className="btn-secondary disabled:opacity-50">Keyingi</button></div>
  </section>
}

function UserRow({ user, onChanged }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const access = user.access || {}
  const [baseLabel, tone] = ACCESS[access.status] || ACCESS.trial
  const label = access.status === 'paid' ? (access.pro ? 'Pro faol' : 'Standart faol') : baseLabel
  const name = user.display_name || `${user.first_name} ${user.last_name}`
  const grant = async (days, plan = 'standard') => {
    const text = days === -1 ? `${name} obunasini bekor qilasizmi?` : `${name} ga ${days} kunlik ${plan === 'pro' ? 'Pro' : 'Standart'} obuna qo‘shilsinmi?`
    if (!window.confirm(text)) return
    setBusy(true)
    try {
      await requestJson('/api/admin/users/access', { method: 'PATCH', body: JSON.stringify({ userId: user.id, days, plan }) })
      toast.success(days === -1 ? 'Obuna bekor qilindi.' : `${days} kun qo‘shildi.`)
      onChanged()
    } catch (error) {
      toast.error(premiumErrorText(error.message))
    } finally {
      setBusy(false)
    }
  }
  const resetNickname = async () => {
    if (!window.confirm(`${name}: «${user.nickname}» niki o‘chirilsinmi?`)) return
    setBusy(true)
    try {
      await requestJson('/api/admin/users/access', { method: 'PATCH', body: JSON.stringify({ userId: user.id, resetNickname: true }) })
      toast.success('Nik o‘chirildi.')
      onChanged()
    } catch (error) {
      toast.error(premiumErrorText(error.message))
    } finally {
      setBusy(false)
    }
  }
  // Tasodifan bosib yubormaslik uchun email qayta yoziladi.
  const remove = async () => {
    setConfirming(false)
    setBusy(true)
    try {
      await requestJson('/api/admin/users/delete', { method: 'DELETE', body: JSON.stringify({ userId: user.id }) })
      toast.success('O‘quvchi o‘chirildi.')
      onChanged()
    } catch (error) {
      toast.error(premiumErrorText(error.message))
      setBusy(false)
    }
  }
  return <article className="rounded-2xl border border-slate-200 dark:border-slate-700">
    {confirming && <div className="fixed inset-0 z-[200] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby={`delete-${user.id}`} onClick={() => setConfirming(false)}>
      <div onClick={event => event.stopPropagation()} className="w-full max-w-sm rounded-[24px] bg-white p-6 text-center shadow-2xl dark:bg-slate-900">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-2xl text-red-600 dark:bg-red-500/10"><FiTrash2/></span>
        <h3 id={`delete-${user.id}`} className="mt-4 text-lg font-black">Rostdan ham o‘chirmoqchimisiz?</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300"><b>{name}</b> ({user.email}) akkaunti, natijalari va xabarlari butunlay o‘chiriladi. Buni qaytarib bo‘lmaydi.</p>
        <div className="mt-5 flex gap-2">
          <button type="button" autoFocus onClick={() => setConfirming(false)} className="btn-secondary flex-1">Yo‘q</button>
          <button type="button" onClick={remove} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700">Ha, o‘chirish</button>
        </div>
      </div>
    </div>}
    <div className="flex items-center">
    <button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left sm:p-4">
      {user.photo_url ? <img loading="lazy" src={user.photo_url} alt="" referrerPolicy="no-referrer" className="h-10 w-10 shrink-0 rounded-full object-cover"/> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-black text-white">{name.slice(0, 2).toUpperCase()}</span>}
      <span className="min-w-0 flex-1"><span className="block truncate font-bold">{name}</span><span className="block truncate text-xs text-slate-500">{user.email}</span></span>
      <span className={`hidden rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline ${tone}`}>{label}{access.endsAt ? ` · ${formatDate(access.endsAt).split(',')[0]} gacha` : ''}</span>
      <span className="hidden text-xs font-semibold text-slate-500 md:inline">{user.xp} XP</span>
      <FiChevronDown className={`shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}/>
    </button>
    {/* O'chirish tugmasi qatorning o'zida ham ko'rinadi — admin uni qidirib yurmasin. */}
    {user.role === 'student' && <button type="button" disabled={busy} onClick={() => setConfirming(true)} aria-label={`${name} — o‘chirish`} title="O‘quvchini o‘chirish" className="mr-3 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10"><FiTrash2/></button>}
    </div>
    {open &&<div className="border-t border-slate-100 p-4 text-sm dark:border-slate-700">
      <span className={`mb-3 inline-block rounded-full px-2.5 py-1 text-[11px] font-bold sm:hidden ${tone}`}>{label}</span>
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        <p><b>Kim:</b> {stageLabels[user.learner_stage] || '—'}</p>
        <p><b>Maqsadi:</b> {reasonLabels[user.prep_reason] || '—'}{user.prep_reason_note ? ` (${user.prep_reason_note})` : ''}</p>
        <p><b>Maqsad daraja:</b> {user.target_grade || '—'}</p>
        <p className="sm:col-span-2 lg:col-span-3"><b>Fanlar:</b> {user.focus_subjects?.length ? user.focus_subjects.map(id => subjectLabels[id] || id).join(', ') : '—'}</p>
        <p className="sm:col-span-2"><b>Platformadan kerak:</b> {user.platform_goals?.length ? user.platform_goals.map(id => goalLabels[id] || id).join(', ') : '—'}</p>
        <p><b>Qayerdan bildi:</b> {sourceLabels[user.referral_source] || '—'}</p>
        {user.nickname && <p><b>Reytingdagi nik:</b> {user.nickname} <button type="button" disabled={busy} onClick={resetNickname} className="text-red-600 underline">o‘chirish</button></p>}
        <p><b>Shahar:</b> {user.city || '—'}</p>
        <p><b>Ro‘yxatdan o‘tgan:</b> {formatDate(user.created_at)}</p>
        <p><b>Sinov tugashi:</b> {formatDate(access.trialEndsAt)}</p>
        <p><b>Oxirgi faollik:</b> {formatDate(user.last_seen_at)}</p>
        <p><b>Oxirgi kirgan davlat:</b> {formatCountry(user.last_login_country)}</p>
        <p><b>XP / streak:</b> {user.xp} / {user.streak}</p>
        <p><b>Tugallangan dars:</b> {user.completed_lessons}</p>
        <p><b>AI savollari (bugun):</b> {user.ai_quota?.unlimited ? 'Cheksiz' : user.ai_quota?.available ? `${user.ai_quota.used} / ${user.ai_quota.limit}` : '—'}</p>
      </div>
      {user.recent_lessons?.length > 0 && <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700"><p className="text-xs font-bold uppercase text-slate-500">So‘nggi mavzular</p><ul className="mt-1 space-y-0.5">{user.recent_lessons.map((lesson, index) => <li key={`${lesson.lessonId}-${index}`}>{lesson.title || lesson.lessonId} <span className="text-slate-500">· {formatDate(lesson.completedAt)}</span></li>)}</ul></div>}
      {user.role === 'student' && <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-700">
        <button type="button" disabled={busy} onClick={() => grant(30)} className="btn-primary px-3 py-2 text-sm disabled:opacity-60">+30 kun Standart</button>
        <button type="button" disabled={busy} onClick={() => grant(30, 'pro')} className="btn-primary bg-orange-500 px-3 py-2 text-sm hover:bg-orange-600 disabled:opacity-60">+30 kun Pro</button>
        <button type="button" disabled={busy} onClick={() => grant(7)} className="btn-secondary px-3 py-2 text-sm disabled:opacity-60">+7 kun</button>
        {access.status === 'paid' && <button type="button" disabled={busy} onClick={() => grant(-1)} className="rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-500/30">Obunani bekor qilish</button>}
        <button type="button" disabled={busy} onClick={() => setConfirming(true)} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"><FiTrash2/> O‘chirish</button>
      </div>}
    </div>}
  </article>
}

function MessagesTab({ onChange }) {
  const [status, setStatus] = useState('all') // javob berilgan/yopilgan xabarlar ham ko'rinib tursin
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  useEffect(() => {
    let active = true
    requestJson(`/api/admin/feedback?status=${status}&limit=500`)
      .then(result => { if (active) setItems(result.feedback) })
      .catch(() => { if (active) toast.error('Xabarlarni yuklab bo‘lmadi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [status, reloadKey])
  const reload = useCallback(() => { setLoading(true); setReloadKey(key => key + 1); onChange() }, [onChange])
  return <section className="card-panel p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">O‘quvchilar xabarlari</h2><p className="text-sm text-slate-500">Javob yozsangiz, o‘quvchi uni “Adminga yozish” sahifasida ko‘radi.</p></div>
      <select value={status} onChange={event => { setLoading(true); setStatus(event.target.value) }} className="form-input w-auto" aria-label="Xabar holati"><option value="new">Yangi</option><option value="in_progress">Ko‘rib chiqilmoqda</option><option value="resolved">Yopilgan</option><option value="all">Hammasi</option></select>
    </div>
    <div className="mt-4 space-y-3">
      {items.map(item => <MessageItem key={item.id} item={item} onSaved={reload}/>)}
      {loading && <p role="status" className="py-4 text-center text-sm text-slate-500">Yuklanmoqda...</p>}
      {!loading && items.length === 0 && <p className="py-5 text-center text-sm text-slate-500">Bu holatda xabar yo‘q.</p>}
    </div>
  </section>
}

function MessageItem({ item, onSaved }) {
  const [reply, setReply] = useState(item.admin_reply || '')
  const [busy, setBusy] = useState(false)
  const send = async (body, done) => {
    setBusy(true)
    try {
      await requestJson('/api/admin/feedback/update', { method: 'PATCH', body: JSON.stringify({ id: item.id, ...body }) })
      toast.success(done)
      onSaved()
    } catch (error) {
      toast.error(premiumErrorText(error.message))
    } finally {
      setBusy(false)
    }
  }
  return <article className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0"><p className="font-bold">{item.display_name || item.email} <span className="font-normal text-slate-500">· {item.email}</span></p><p className="text-xs text-slate-500">{categoryLabels[item.category] || item.category} · {formatDate(item.created_at)}</p></div>
      <select aria-label="Xabar holati" value={item.status} disabled={busy} onChange={event => send({ status: event.target.value }, 'Holat saqlandi.')} className="form-input w-auto py-1.5 text-xs">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
    </div>
    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">{item.message}</p>
    <form onSubmit={event => { event.preventDefault(); send({ reply }, 'Javob yuborildi.') }} className="mt-3 space-y-2">
      <textarea value={reply} onChange={event => setReply(event.target.value)} rows={2} maxLength={2000} className="form-input resize-y text-sm" placeholder="O‘quvchiga javob yozing..."/>
      <div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-400">{item.replied_at ? `Javob berilgan: ${formatDate(item.replied_at)}` : ''}</span><button disabled={busy || reply.trim().length < 2} className="btn-primary px-3 py-2 text-sm disabled:opacity-50"><FiSend/> {item.admin_reply ? 'Javobni yangilash' : 'Javob yuborish'}</button></div>
    </form>
  </article>
}

function ActivityChart({ series }) {
  const width = 720
  const height = 240
  const padding = 24
  const keys = [['visits', 'Tashriflar', '#2563eb'], ['unique_users', 'Noyob akkauntlar', '#10b981'], ['logins', 'Kirishlar', '#f97316'], ['registrations', 'Yangi akkauntlar', '#e11d48']]
  const maximum = Math.max(1, ...series.flatMap(point => keys.map(([key]) => Number(point[key]) || 0)))
  const x = index => padding + (series.length <= 1 ? 0 : index * (width - padding * 2) / (series.length - 1))
  const y = value => height - padding - (Number(value) || 0) * (height - padding * 2) / maximum
  const labelStep = Math.max(1, Math.ceil(series.length / 6))
  return <div className="mt-5">
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">{keys.map(([key, label, color]) => <span key={key} className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }}/>{label}</span>)}</div>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Faollik grafigi" className="h-56 w-full overflow-visible">
      {[0, 1, 2, 3].map(step => <line key={step} x1={padding} x2={width - padding} y1={padding + step * (height - padding * 2) / 3} y2={padding + step * (height - padding * 2) / 3} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 5"/>)}
      {keys.map(([key, label, color]) => <g key={key}>
        <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={series.map((point, index) => `${x(index)},${y(point[key])}`).join(' ')}/>
        {series.map((point, index) => <circle key={`${key}-${point.label}`} cx={x(index)} cy={y(point[key])} r="3" fill={color}><title>{`${point.label} · ${label}: ${point[key]}`}</title></circle>)}
      </g>)}
    </svg>
    <div className="mt-1 flex justify-between text-[10px] text-slate-500">{series.map((point, index) => index % labelStep === 0 || index === series.length - 1 ? <span key={point.label}>{point.label}</span> : null)}</div>
  </div>
}
