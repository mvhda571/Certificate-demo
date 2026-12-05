import { useCallback, useEffect, useState } from 'react'

const dateFormatter = new Intl.DateTimeFormat('uz-UZ', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Tashkent',
})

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
  return value ? dateFormatter.format(new Date(value)) : 'Ma’lumot yo‘q'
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
  const [users, setUsers] = useState([])
  const [totalUsers, setTotalUsers] = useState(0)
  const [feedback, setFeedback] = useState([])
  const [feedbackStatus, setFeedbackStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [activeSearch, setActiveSearch] = useState('')
  const [userOffset, setUserOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboardData = useCallback(async (userSearch, selectedStatus, offset) => {
    const query = new URLSearchParams({ status: selectedStatus })
    const userQuery = new URLSearchParams({ search: userSearch, limit: '50', offset: String(offset) })
    return Promise.all([
      requestJson('/api/admin/overview'),
      requestJson(`/api/admin/users?${userQuery}`),
      requestJson(`/api/admin/feedback?${query}`),
    ]).then(([overviewResult, usersResult, feedbackResult]) => ({ overviewResult, usersResult, feedbackResult }))
  }, [])

  useEffect(() => {
    let active = true
    fetchDashboardData('', 'all', 0).then(({ overviewResult, usersResult, feedbackResult }) => {
      if (!active) return
      setOverview(overviewResult.overview)
      setUsers(usersResult.users)
      setTotalUsers(usersResult.total)
      setFeedback(feedbackResult.feedback)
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

  const loadData = async (userSearch, selectedStatus, offset = userOffset) => {
    setLoading(true)
    setError('')
    try {
      const { overviewResult, usersResult, feedbackResult } = await fetchDashboardData(userSearch, selectedStatus, offset)
      setOverview(overviewResult.overview)
      setUsers(usersResult.users)
      setTotalUsers(usersResult.total)
      setFeedback(feedbackResult.feedback)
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
    <section className="hero-panel"><p className="eyebrow">Himoyalangan bo‘lim</p><h1 className="page-title">Administrator paneli</h1><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Shahar foydalanuvchi tomonidan ixtiyoriy kiritiladi. Mavzu faolligi dars yakunlanganda qayd etiladi; avvalgi brauzer ma’lumotlari bu ro‘yxatga kirmaydi.</p></section>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
    {loading && <p role="status" className="text-sm text-slate-500">Ma’lumotlar yuklanmoqda...</p>}
    {overview && <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Summary label="Jami foydalanuvchi" value={overview.total_users}/>
      <Summary label="Faol akkaunt" value={overview.active_users}/>
      <Summary label="Yangi (7 kun)" value={overview.new_users_7d}/>
      <Summary label="Tugallangan dars" value={overview.completed_lessons}/>
      <Summary label="Yangi fikrlar" value={overview.new_feedback}/>
    </section>}
    <section className="card-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold">Foydalanuvchilar</h2><p className="text-xs text-slate-500">Ko‘rsatilmoqda: {users.length ? userOffset + 1 : 0}–{userOffset + users.length} / {totalUsers}</p></div><form onSubmit={searchUsers} className="flex w-full gap-2 sm:w-auto"><input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} className="form-input min-w-0" placeholder="Ism, email yoki shahar"/><button className="btn-secondary shrink-0">Qidirish</button></form></div>
      <div className="mt-4 space-y-3">
        {users.map(user => <article key={user.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-bold">{user.display_name || `${user.first_name} ${user.last_name}`}</h3><p className="text-sm text-slate-500">{user.email}</p></div><span className="text-xs text-slate-500">{user.role} · {user.status}</span></div>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3"><p><b>Shahar:</b> {user.city || 'Kiritilmagan'}</p><p><b>Oxirgi kirish:</b> {formatDate(user.last_login_at)}</p><p><b>Oxirgi faollik:</b> {formatDate(user.last_seen_at)}</p><p><b>XP / streak:</b> {user.xp} / {user.streak}</p><p><b>Tugallangan dars:</b> {user.completed_lessons}</p><p><b>Oxirgi dars:</b> {formatDate(user.last_lesson_at)}</p><p><b>Ro‘yxatdan o‘tgan:</b> {formatDate(user.created_at)}</p></div>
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
