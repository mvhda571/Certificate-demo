import { useCallback, useEffect, useState } from 'react'
import { PaymentCardsPanel, PremiumRequestsPanel } from '../components/PremiumAdminPanels'
import { formatDateTime, formatNumber } from '../utils/format'


const stageLabels = {
  grade9: '9-sinf',
  grade10: '10-sinf',
  grade11: '11-sinf',
  graduate: 'Abituriyent',
  student: 'Talaba',
  adult: 'Ishlaydi / boshqa',
}

const subjectLabels = {
  'ona-tili-adabiyot': 'Ona tili va adabiyot',
  matematika: 'Matematika',
  tarix: 'Tarix',
  'ingliz-tili': 'Ingliz tili',
  fizika: 'Fizika',
  kimyo: 'Kimyo',
  biologiya: 'Biologiya',
  boshqa: 'Boshqa',
}

const categoryLabels = {
  technical: 'Texnik muammo',
  content: 'Dars mazmuni',
  suggestion: 'Taklif',
  other: 'Boshqa',
}

const statusLabels = {
  new: 'Yangi',
  in_progress: 'Ko‘rib chiqilmoqda',
  resolved: 'Yopildi',
}

function formatDate(value) {
  return value ? formatDateTime(value) : 'Ma’lumot yo‘q'
}

const countryNames = new Intl.DisplayNames(['uz'], { type: 'region' })

function formatCountry(code) {
  if (!code) return 'Aniqlanmadi'
  return `${countryNames.of(code) || code} (${code})`
}

function formatDatabaseSize(value) {
  const bytes = Number(value)
  return Number.isFinite(bytes) ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : 'Ma’lumot yo‘q'
}


function formatRevenue(tiyin) {
  return `${formatNumber((Number(tiyin) || 0) / 100)} so‘m`
}

async function requestJson(path, options) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(options?.body ? { 'Content-Type': 'application/json' } : {}) },
    ...options,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'So‘rov bajarilmadi')
  return result
}

export function AdminPage() {
  const [overview, setOverview] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [analyticsPeriod, setAnalyticsPeriod] = useState('day')
  const [quotaStorage, setQuotaStorage] = useState(null)
  const [users, setUsers] = useState([])
  const [totalUsers, setTotalUsers] = useState(0)
  const [feedback, setFeedback] = useState([])
  const [feedbackStatus, setFeedbackStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [activeSearch, setActiveSearch] = useState('')
  const [userOffset, setUserOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboardData = useCallback(async (userSearch, selectedStatus, offset, period) => {
    const query = new URLSearchParams({ status: selectedStatus })
    const userQuery = new URLSearchParams({ search: userSearch, limit: '50', offset: String(offset) })
    const analyticsQuery = new URLSearchParams({ period })
    return Promise.all([
      requestJson('/api/admin/overview'),
      requestJson(`/api/admin/users?${userQuery}`),
      requestJson(`/api/admin/feedback?${query}`),
      requestJson(`/api/admin/analytics?${analyticsQuery}`),
    ]).then(([overviewResult, usersResult, feedbackResult, analyticsResult]) => ({ overviewResult, usersResult, feedbackResult, analyticsResult }))
  }, [])

  useEffect(() => {
    let active = true
    fetchDashboardData('', 'all', 0, 'day').then(({ overviewResult, usersResult, feedbackResult, analyticsResult }) => {
      if (!active) return
      setOverview(overviewResult.overview)
      setQuotaStorage(overviewResult.quotaStorage)
      setUsers(usersResult.users)
      setTotalUsers(usersResult.total)
      setFeedback(feedbackResult.feedback)
      setAnalytics(analyticsResult)
    }).catch(loadError => {
      if (!active) return
      console.error('[admin] Dashboard data could not be loaded:', loadError.message)
      setError(loadError.message === 'unauthenticated' || loadError.message === 'forbidden'
        ? 'Ushbu bo‘limga ruxsatingiz yo‘q. Admin akkaunt bilan qayta kiring.'
        : 'Ma’lumotlarni yuklab bo‘lmadi. Server holatini tekshiring.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [fetchDashboardData])

  const loadData = async (userSearch, selectedStatus, offset = userOffset, period = analyticsPeriod) => {
    setLoading(true)
    setError('')
    try {
      const { overviewResult, usersResult, feedbackResult, analyticsResult } = await fetchDashboardData(userSearch, selectedStatus, offset, period)
      setOverview(overviewResult.overview)
      setQuotaStorage(overviewResult.quotaStorage)
      setUsers(usersResult.users)
      setTotalUsers(usersResult.total)
      setFeedback(feedbackResult.feedback)
      setAnalytics(analyticsResult)
      setAnalyticsPeriod(period)
      setUserOffset(offset)
    } catch (loadError) {
      console.error('[admin] Dashboard data could not be loaded:', loadError.message)
      setError(loadError.message === 'unauthenticated' || loadError.message === 'forbidden'
        ? 'Ushbu bo‘limga ruxsatingiz yo‘q. Admin akkaunt bilan qayta kiring.'
        : 'Ma’lumotlarni yuklab bo‘lmadi. Server holatini tekshiring.')
    } finally {
      setLoading(false)
    }
  }

  const searchUsers = (event) => {
    event.preventDefault()
    setActiveSearch(search.trim())
    loadData(search.trim(), feedbackStatus, 0)
  }

  const changeFeedbackStatus = async (id, status) => {
    setError('')
    try {
      const result = await requestJson('/api/admin/feedback/update', {
        method: 'PATCH',
        body: JSON.stringify({ id, status }),
      })
      setFeedback(items => items.map(item => item.id === id ? { ...item, ...result.feedback } : item))
    } catch (updateError) {
      console.error('[admin] Feedback status update failed:', updateError.message)
      setError('Xabar holatini saqlab bo‘lmadi. Qayta urinib ko‘ring.')
    }
  }

  return <div className="space-y-6">
    <section className="hero-panel"><p className="eyebrow">Himoyalangan bo‘lim</p><h1 className="page-title">Administrator paneli</h1><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Davlat kodi faqat Netlify bergan taxminiy ma’lumotdan olinadi; xom IP saqlanmaydi. Lokal rejimda davlat aniqlanmasligi mumkin. Dars faolligi faqat serverga yuborilgan yakunlash hodisalarini bildiradi.</p></section>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
    {loading && <p role="status" className="text-sm text-slate-500">Ma’lumotlar yuklanmoqda...</p>}
    {overview && <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Summary label="Jami foydalanuvchi" value={overview.total_users}/>
      <Summary label="Faol akkaunt" value={overview.active_users}/>
      <Summary label="Yangi (7 kun)" value={overview.new_users_7d}/>
      <Summary label="Tugallangan dars" value={overview.completed_lessons}/>
      <Summary label="Yangi fikrlar" value={overview.new_feedback}/>
      <Summary label="Kirishlar (24 soat)" value={overview.logins_24h}/>
      <Summary label="Kirgan foydalanuvchilar (24 soat)" value={overview.visitors_24h}/>
      <Summary label="Chiqishlar (24 soat)" value={overview.logouts_24h}/>
      <Summary label="Yaqinda faol seanslar (15 daqiqa)" value={overview.active_sessions}/>
      <Summary label="Premium obunachilar" value={overview.premium_users}/>
      <Summary label="Jami daromad" value={formatRevenue(overview.revenue_tiyin)}/>
      <Summary label="To‘lovlar (30 kun)" value={overview.payments_30d}/>
      <Summary label="Ma’lumotlar bazasi hajmi" value={formatDatabaseSize(overview.database_size_bytes)}/>
    </section>}
    <PremiumRequestsPanel/>
    <PaymentCardsPanel/>
    <section className="card-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg font-bold">Foydalanuvchi faolligi</h2><p className="text-sm text-slate-500">Tashriflar, noyob akkauntlar, loginlar, chiqishlar va yangi ro‘yxatdan o‘tishlar.</p></div>
        <select aria-label="Grafik davri" value={analyticsPeriod} onChange={event => loadData(activeSearch, feedbackStatus, userOffset, event.target.value)} className="form-input w-auto">
          <option value="day">Kunlik · 30 kun</option><option value="week">Haftalik · 12 hafta</option><option value="month">Oylik · 12 oy</option>
        </select>
      </div>
      {analytics?.series?.length > 0 && <ActivityChart series={analytics.series}/>}
      <p className="mt-3 text-xs text-slate-500">Vaqt: Toshkent. Chiqishlar faqat foydalanuvchi “Chiqish” tugmasini bosganda qayd etiladi; oynani yopish alohida chiqish hisoblanmaydi.</p>
    </section>
    {quotaStorage && quotaStorage !== 'upstash' && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">AI kvota hisoblagichi Upstash Redis’siz xotirada ishlayapti. Server nusxalari orasida umumiy bo‘lmagani uchun admin panelda har bir o‘quvchining aniq sarfini ko‘rsatib bo‘lmaydi.</p>}
    <section className="card-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold">Foydalanuvchilar</h2><p className="text-xs text-slate-500">Ko‘rsatilmoqda: {users.length ? userOffset + 1 : 0}–{userOffset + users.length} / {totalUsers}</p></div><form onSubmit={searchUsers} className="flex w-full gap-2 sm:w-auto"><input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} className="form-input min-w-0" placeholder="Ism, email yoki shahar"/><button className="btn-secondary shrink-0">Qidirish</button></form></div>
      <div className="mt-4 space-y-3">
        {users.map(user => <article key={user.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-bold">{user.display_name || `${user.first_name} ${user.last_name}`}</h3><p className="text-sm text-slate-500">{user.email}</p></div><span className="text-xs text-slate-500">{user.role} · {user.status}</span></div>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3"><p><b>Shahar:</b> {user.city || 'Kiritilmagan'}</p><p><b>Maqsad daraja:</b> {user.target_grade || 'Kiritilmagan'}</p><p><b>Kim:</b> {stageLabels[user.learner_stage] || 'Kiritilmagan'}</p><p><b>Fanlar:</b> {user.focus_subjects?.length ? user.focus_subjects.map(id => subjectLabels[id] || id).join(', ') : 'Kiritilmagan'}</p><p><b>Oxirgi kirish:</b> {formatDate(user.last_login_at)}</p><p><b>Oxirgi kirgan davlat:</b> {formatCountry(user.last_login_country)}</p><p><b>Oxirgi faollik:</b> {formatDate(user.last_seen_at)}</p><p><b>XP / streak:</b> {user.xp} / {user.streak}</p><p><b>AI savollari (bugun):</b> {formatQuota(user.ai_quota)}</p><p><b>Tugallangan dars:</b> {user.completed_lessons}</p><p><b>Oxirgi dars:</b> {formatDate(user.last_lesson_at)}</p><p><b>Ro‘yxatdan o‘tgan:</b> {formatDate(user.created_at)}</p><p><b>Premium:</b> {user.premium_until && new Date(user.premium_until) > new Date() ? formatDate(user.premium_until) + ' gacha' : 'Yo‘q'}</p></div>
          {user.recent_sessions?.length > 0 && <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700"><p className="text-xs font-bold uppercase text-slate-500">So‘nggi kirishlar</p><ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">{user.recent_sessions.map((session, index) => <li key={`${user.id}-${session.signedInAt}-${index}`}>{formatDate(session.signedInAt)} · {formatCountry(session.countryCode)} · {session.endReason === 'logout' ? `chiqdi: ${formatDate(session.signedOutAt)}` : session.endReason === 'password_change' ? 'parol yangilanganda seans bekor qilingan' : 'chiqish qayd etilmagan'}</li>)}</ul></div>}
          {user.recent_lessons?.length > 0 && <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700"><p className="text-xs font-bold uppercase text-slate-500">So‘nggi mavzular</p><ul className="mt-2 space-y-1 text-sm">{user.recent_lessons.map((lesson, index) => <li key={`${lesson.subjectId}-${lesson.lessonId}-${index}`}><b>{lesson.title || lesson.lessonId || 'Mavzu'}</b> <span className="text-slate-500">({lesson.subjectId || 'fan'}) · {formatDate(lesson.completedAt)}</span></li>)}</ul></div>}
        </article>)}
        {!loading && users.length === 0 && <p className="py-5 text-center text-sm text-slate-500">{activeSearch ? 'Qidiruv bo‘yicha foydalanuvchi topilmadi.' : 'Hozircha foydalanuvchi yo‘q.'}</p>}
      </div>
      <div className="mt-4 flex justify-end gap-2"><button type="button" disabled={loading || userOffset === 0} onClick={() => loadData(activeSearch, feedbackStatus, Math.max(0, userOffset - 50))} className="btn-secondary disabled:opacity-50">Oldingi</button><button type="button" disabled={loading || userOffset + users.length >= totalUsers} onClick={() => loadData(activeSearch, feedbackStatus, userOffset + 50)} className="btn-secondary disabled:opacity-50">Keyingi</button></div>
    </section>
    <section className="card-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Fikr-mulohazalar qutisi</h2><p className="text-sm text-slate-500">Xabar holatini shu yerdan yangilang.</p></div><select value={feedbackStatus} onChange={event => { setFeedbackStatus(event.target.value); loadData(activeSearch, event.target.value) }} className="form-input w-auto"><option value="all">Barchasi</option><option value="new">Yangi</option><option value="in_progress">Ko‘rib chiqilmoqda</option><option value="resolved">Yopildi</option></select></div>
      <div className="mt-4 space-y-3">
        {feedback.map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold text-blue-600">{categoryLabels[item.category] || item.category} · {formatDate(item.created_at)}</p><p className="mt-2 whitespace-pre-wrap text-sm">{item.message}</p><p className="mt-2 text-xs text-slate-500">{item.display_name || item.email} · {item.email}</p></div><select aria-label="Xabar holati" value={item.status} onChange={event => changeFeedbackStatus(item.id, event.target.value)} className="form-input w-auto text-xs">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        </article>)}
        {!loading && feedback.length === 0 && <p className="py-5 text-center text-sm text-slate-500">Bu holatda xabar yo‘q.</p>}
      </div>
    </section>
  </div>
}

function Summary({ label, value }) {
  return <article className="card-panel p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-black">{value ?? 0}</p></article>
}

function formatQuota(quota) {
  if (quota?.unlimited) return 'Cheksiz'
  return quota?.available
    ? `${quota.used} / ${quota.limit}`
    : `Sarf noma’lum · limit ${quota?.limit ?? '—'}`
}

function ActivityChart({ series }) {
  const width = 720
  const height = 240
  const padding = 24
  const keys = [
    ['visits', 'Tashriflar', '#2563eb'],
    ['unique_users', 'Noyob akkauntlar', '#10b981'],
    ['logins', 'Loginlar', '#f97316'],
    ['logouts', 'Chiqishlar', '#a855f7'],
    ['registrations', 'Yangi akkauntlar', '#e11d48'],
  ]
  const maximum = Math.max(1, ...series.flatMap(point => keys.map(([key]) => Number(point[key]) || 0)))
  const x = index => padding + (series.length <= 1 ? 0 : index * (width - padding * 2) / (series.length - 1))
  const y = value => height - padding - (Number(value) || 0) * (height - padding * 2) / maximum
  const labelStep = Math.max(1, Math.ceil(series.length / 6))

  return <div className="mt-5">
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">{keys.map(([key, label, color]) => <span key={key} className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }}/>{label}</span>)}</div>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Tashriflar, loginlar, chiqishlar va yangi akkauntlar grafigi" className="h-56 w-full overflow-visible">
      {[0, 1, 2, 3].map(step => <line key={step} x1={padding} x2={width - padding} y1={padding + step * (height - padding * 2) / 3} y2={padding + step * (height - padding * 2) / 3} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 5"/> )}
      {keys.map(([key, label, color]) => <g key={key}>
        <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={series.map((point, index) => `${x(index)},${y(point[key])}`).join(' ')}/>
        {series.map((point, index) => <circle key={`${key}-${point.label}`} cx={x(index)} cy={y(point[key])} r="3" fill={color}><title>{`${point.label} · ${label}: ${point[key]}`}</title></circle>)}
      </g>)}
    </svg>
    <div className="mt-1 flex justify-between text-[10px] text-slate-500">{series.map((point, index) => index % labelStep === 0 || index === series.length - 1 ? <span key={point.label}>{point.label}</span> : null)}</div>
  </div>
}
