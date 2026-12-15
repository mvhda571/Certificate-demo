import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Send, User } from '../components/AppIcons'
import { FiChevronDown, FiInfo, FiKey, FiStar } from 'react-icons/fi'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GoogleAccountCard } from '../components/GoogleAccountCard'
import { useUserStore } from '../store/useUserStore'
import { useMistakesStore } from '../store/useMistakesStore'
import { clickCheckoutUrl, paymeCheckoutUrl, PREMIUM_PRICE_SOM } from '../utils/payments'

export function ProfilePage() {
  const { t } = useTranslation()
  const { profile, points, updateProfile, changePassword, realtimeStatus, pointsSyncStatus } = useUserStore()
  const mistakeCount = useMistakesStore(state => state.mistakes.length)
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [passwordStatus, setPasswordStatus] = useState({ type: 'idle', text: '' })
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [syncInfoOpen, setSyncInfoOpen] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: profile })
  useEffect(() => { reset(profile, { keepDirtyValues: true }) }, [profile, reset])
  const submit = async data => {
    try {
      await updateProfile(data)
      toast.success('Profil saqlandi')
    } catch {
      toast.error(t('auth.errUnavailable'))
    }
  }
  const submitPassword = async event => {
    event.preventDefault()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus({ type: 'error', text: 'Yangi parollar mos kelmadi.' })
      return
    }
    setPasswordSaving(true)
    setPasswordStatus({ type: 'idle', text: '' })
    try {
      await changePassword(passwordForm)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setPasswordStatus({ type: 'success', text: 'Parol o‘zgartirildi. Boshqa qurilmalardagi seanslar yakunlandi.' })
    } catch (error) {
      const messages = {
        invalid_current_password: 'Joriy parol noto‘g‘ri.',
        weak_password: 'Yangi parol kamida 12 belgidan iborat bo‘lishi kerak.',
        password_unchanged: 'Yangi parol joriy paroldan farq qilishi kerak.',
        password_not_set: 'Bu akkauntda mahalliy parol o‘rnatilmagan. Google akkauntingizdan foydalaning.',
        rate_limited: 'Urinishlar ko‘payib ketdi. Birozdan keyin qayta urinib ko‘ring.',
      }
      setPasswordStatus({ type: 'error', text: messages[error.message] || 'Parolni o‘zgartirib bo‘lmadi.' })
    } finally {
      setPasswordSaving(false)
    }
  }
  return <div className="space-y-5">
    <section className="hero-panel flex flex-wrap items-center gap-4 !p-5 sm:!p-6">
      {profile.photoURL ? <img src={profile.photoURL} alt="Google profil rasmi" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover shadow"/> : <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-lg font-black text-white">{(profile.name || 'U').slice(0,2).toUpperCase()}</span>}
      <div className="min-w-0 flex-1">
        <p className="eyebrow">Shaxsiy kabinet</p>
        <h1 className="page-title truncate">{profile.displayName || profile.name}</h1>
        <p className="mt-1 text-sm text-slate-500">{points} XP · Maqsad: {profile.targetGrade}</p>
        {realtimeStatus !== 'idle' && <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <p role="status" className="text-xs text-slate-500">{t(`realtimeSync.${realtimeStatus}`)}</p>
          <button type="button" aria-expanded={syncInfoOpen} onClick={() => setSyncInfoOpen(value => !value)} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"><FiInfo/> Sinxronlash nima?</button>
          {syncInfoOpen && <p className="basis-full text-xs leading-5 text-slate-500">Bu profil ma’lumotlarini qurilmalar orasida jonli yangilaydi. Sinxronlash ishlamasa ham, profilni saqlash davom etadi.</p>}
        </div>}
        {(pointsSyncStatus === 'syncing' || pointsSyncStatus === 'error') && <p role="status" className="mt-1 text-xs text-slate-500">{t(`pointsSync.${pointsSyncStatus}`)}</p>}
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <div className="text-right">
          <button type="button" disabled title="Haqiqiy ulash uchun Telegram bot hali sozlanmagan." className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm opacity-60"><Send/> Telegram ulash</button>
          <p className="mt-1 text-[11px] text-slate-400">Bot sozlanmagan</p>
        </div>
        <button type="button" aria-expanded={passwordOpen} aria-controls="password-panel" onClick={() => setPasswordOpen(value => !value)} className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm"><FiKey/> Parol <FiChevronDown className={`transition ${passwordOpen ? 'rotate-180' : ''}`}/></button>
      </div>
    </section>
    <GoogleAccountCard profile={profile}/>
    <form onSubmit={handleSubmit(submit)} className="card-panel p-5 sm:p-6">
      <div className="flex items-center gap-2"><User className="text-blue-600"/><h2 className="font-bold">Profil sozlamalari</h2></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Ism" error={errors.name?.message}><input {...register('name',{required:'Ism majburiy',minLength:{value:3,message:'Kamida 3 ta belgi'}})} className="form-input"/></Field>
        <Field label="Telegram username (ixtiyoriy)" error={errors.telegram?.message}><input placeholder="@username" {...register('telegram',{pattern:{value:/^$|^@[a-zA-Z0-9_]{5,}$/,message:'@username formatida kiriting'}})} className="form-input"/></Field>
        <Field label="Shahar (ixtiyoriy)" error={errors.city?.message}><input {...register('city',{maxLength:{value:100,message:'100 belgidan oshmasin'}})} maxLength={100} className="form-input" placeholder="Masalan, Toshkent"/></Field>
        <Field label="Maqsad daraja"><select {...register('targetGrade')} className="form-input"><option>A+</option><option>A</option><option>B+</option><option>B</option><option>C+</option><option>C</option><option>B1</option><option>B2</option><option>C1</option></select></Field>
        <Field label="Imtihon sanasi (ixtiyoriy)"><input type="date" {...register('examDate')} className="form-input"/></Field>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">Telegram username’ni saqlash botga ulash degani emas; bot hozircha sozlanmagan. Shahar va hosting aniqlagan davlat kodi admin statistikasida ko‘rinadi, xom IP saqlanmaydi.</p>
      <button className="btn-primary mt-4 w-full sm:w-auto"><Send/> O‘zgarishlarni saqlash</button>
    </form>
    {passwordOpen && <form id="password-panel" onSubmit={submitPassword} className="card-panel space-y-4 p-5 sm:p-6">
      <div><h2 className="font-bold">Parolni o‘zgartirish</h2><p className="mt-1 text-sm text-slate-500">Yangi parol kamida 12 belgidan iborat bo‘lsin. Joriy parolni tasdiqlash talab qilinadi.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Joriy parol"><input type="password" autoComplete="current-password" required maxLength={128} value={passwordForm.currentPassword} onChange={event => setPasswordForm(state => ({ ...state, currentPassword: event.target.value }))} className="form-input"/></Field>
        <Field label="Yangi parol"><input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={passwordForm.newPassword} onChange={event => setPasswordForm(state => ({ ...state, newPassword: event.target.value }))} className="form-input"/></Field>
        <Field label="Yangi parolni qayta kiriting"><input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={passwordForm.confirmPassword} onChange={event => setPasswordForm(state => ({ ...state, confirmPassword: event.target.value }))} className="form-input"/></Field>
      </div>
      {passwordStatus.text && <p role="status" className={`text-sm ${passwordStatus.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{passwordStatus.text}</p>}
      <button disabled={passwordSaving} className="btn-primary w-full disabled:opacity-60">{passwordSaving ? 'Saqlanmoqda...' : 'Parolni yangilash'}</button>
    </form>}
    {profile.role !== 'admin' && <PremiumCard profile={profile}/>}
    {profile.role !== 'admin' && <Link to="/mistakes" className="group card-panel flex items-center gap-4 p-5 transition hover:border-red-300 sm:p-6"><span className="icon-box bg-red-50 text-red-500 dark:bg-red-500/10"><AlertCircle/></span><div className="min-w-0 flex-1"><h2 className="font-bold">{t('mistakes.profileLink')}</h2><p className="mt-1 text-sm text-slate-500">{t('mistakes.profileLinkHint', { count: mistakeCount })}</p></div><ArrowRight className="h-5 w-5 shrink-0 text-red-500 transition group-hover:translate-x-1"/></Link>}
  </div>
}

function PremiumCard({ profile }) {
  const active = profile.premiumUntil && new Date(profile.premiumUntil).getTime() > new Date().getTime()
  const clickUrl = clickCheckoutUrl(profile.userId)
  const paymeUrl = paymeCheckoutUrl(profile.userId)
  const configured = Boolean(clickUrl || paymeUrl)
  return <section className="card-panel p-5 sm:p-6">
    <div className="flex items-center gap-2"><FiStar className="text-amber-500"/><h2 className="font-bold">Premium obuna</h2></div>
    {active
      ? <p className="mt-2 text-sm text-emerald-600">Premium faol: {new Date(profile.premiumUntil).toLocaleDateString('uz-UZ')} gacha. AI Tutor’dan cheklovsiz foydalanasiz.</p>
      : <p className="mt-2 text-sm text-slate-500">Premium bilan AI Tutor’ga kuniga 10 ta emas, cheklovsiz savol berasiz. Narxi: {PREMIUM_PRICE_SOM.toLocaleString('uz-UZ')} so‘m / oy.</p>}
    <div className="mt-4 flex flex-wrap gap-2">
      {clickUrl
        ? <a href={clickUrl} target="_blank" rel="noreferrer" className="btn-primary inline-flex items-center gap-2 px-3 py-2 text-sm">Click orqali to‘lash</a>
        : <button type="button" disabled title="Click hali sozlanmagan." className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm opacity-60">Click orqali to‘lash</button>}
      {paymeUrl
        ? <a href={paymeUrl} target="_blank" rel="noreferrer" className="btn-primary inline-flex items-center gap-2 px-3 py-2 text-sm">Payme orqali to‘lash</a>
        : <button type="button" disabled title="Payme hali sozlanmagan." className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm opacity-60">Payme orqali to‘lash</button>}
    </div>
    {!configured && !active && <DemoCheckout/>}
    {!configured && <p className="mt-2 text-[11px] text-slate-400">To‘lov tizimlari hali ulanmagan.</p>}
  </section>
}

// Click/Payme shartnomasi tuzilguncha taqdimot uchun soxta to'lov oynasi: pul olinmaydi, premium 7 kunga
// yoqiladi. Server (/api/payments/demo) uni har bir akkauntga faqat bir marta beradi va haqiqiy kalitlar
// qo'shilishi bilan o'chiradi.
function DemoCheckout() {
  const [demo, setDemo] = useState(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/payments/demo', { credentials: 'same-origin' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (!cancelled) setDemo(data) })
      .catch(() => { if (!cancelled) setDemo(null) })
    return () => { cancelled = true }
  }, [])

  if (!demo?.enabled) return null

  const pay = async (event) => {
    event.preventDefault()
    setStatus('paying')
    setError('')
    try {
      const response = await fetch('/api/payments/demo', { method: 'POST', credentials: 'same-origin' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error === 'demo_already_used' ? 'Demo to‘lov bu akkauntda allaqachon ishlatilgan.' : 'To‘lovni amalga oshirib bo‘lmadi. Qayta urinib ko‘ring.')
        setStatus('idle')
        return
      }
      setStatus('done')
      useUserStore.setState((state) => ({ profile: { ...state.profile, premiumUntil: data.premiumUntil } }))
      toast.success('Premium yoqildi!')
    } catch {
      setError('Internet bilan muammo. Qayta urinib ko‘ring.')
      setStatus('idle')
    }
  }

  return <>
    <button type="button" onClick={() => { setOpen(true); setStatus('idle'); setError('') }} className="btn-primary mt-3 w-full text-sm sm:w-auto">Demo to‘lovni sinab ko‘rish</button>
    {open && <div className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-label="Demo to‘lov">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-slate-950 shadow-2xl dark:bg-slate-900 dark:text-white">
        {status === 'done'
          ? <div className="text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-600 dark:bg-emerald-500/15">✓</div>
              <h3 className="mt-4 text-lg font-black">To‘lov qabul qilindi</h3>
              <p className="mt-2 text-sm text-slate-500">Premium {demo.days} kunga yoqildi. AI Tutor endi cheklovsiz.</p>
              <button type="button" onClick={() => setOpen(false)} className="btn-primary mt-5 w-full">Yopish</button>
            </div>
          : <form onSubmit={pay}>
              <div className="flex items-center justify-between"><h3 className="text-lg font-black">Premium — 1 oy</h3><span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">DEMO</span></div>
              <p className="mt-1 text-2xl font-black">{PREMIUM_PRICE_SOM.toLocaleString('uz-UZ')} so‘m</p>
              <label className="mt-4 block text-sm font-semibold">Karta raqami<input readOnly value="8600 0000 0000 0000" className="form-input mt-1.5 font-mono"/></label>
              <label className="mt-3 block text-sm font-semibold">Amal qilish muddati<input readOnly value="12/30" className="form-input mt-1.5 font-mono"/></label>
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">Bu taqdimot uchun demo to‘lov — hech qanday pul yechilmaydi.</p>
              {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
              <button disabled={status === 'paying'} className="btn-primary mt-4 w-full disabled:opacity-60">{status === 'paying' ? 'To‘lanmoqda...' : 'To‘lash'}</button>
              <button type="button" onClick={() => setOpen(false)} className="mt-2 w-full py-2 text-sm text-slate-500">Bekor qilish</button>
            </form>}
      </div>
    </div>}
  </>
}

function Field({ label, error, children }) { return <label className="block"><span className="mb-2 block text-sm font-semibold">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-500">{error}</span>}</label> }
