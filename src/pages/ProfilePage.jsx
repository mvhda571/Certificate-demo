import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Bell, Send, User } from '../components/AppIcons'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GoogleAccountCard } from '../components/GoogleAccountCard'
import { useUserStore } from '../store/useUserStore'
import { useMistakesStore } from '../store/useMistakesStore'

export function ProfilePage() {
  const { t } = useTranslation()
  const { profile, points, updateProfile, changePassword, notifications, toggleNotifications, realtimeStatus, pointsSyncStatus } = useUserStore()
  const mistakeCount = useMistakesStore(state => state.mistakes.length)
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [passwordStatus, setPasswordStatus] = useState({ type: 'idle', text: '' })
  const [passwordSaving, setPasswordSaving] = useState(false)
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
  return <div className="space-y-6">
    <section className="hero-panel flex flex-wrap items-center gap-4">
      {profile.photoURL ? <img src={profile.photoURL} alt="Google profil rasmi" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover shadow"/> : <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-xl font-black text-white">{(profile.name || 'U').slice(0,2).toUpperCase()}</span>}
      <div className="flex-1"><p className="eyebrow">Shaxsiy kabinet</p><h1 className="page-title">{profile.displayName || profile.name}</h1><p className="mt-1 text-sm text-slate-500">{points} XP · Maqsad: {profile.targetGrade}</p><p role="status" className="mt-1 text-xs text-slate-500">{t(`realtimeSync.${realtimeStatus}`)}</p>{pointsSyncStatus !== 'idle' && <p role="status" className="mt-1 text-xs text-slate-500">{t(`pointsSync.${pointsSyncStatus}`)}</p>}</div>
      <button onClick={toggleNotifications} className={`btn-secondary ${notifications ? 'text-emerald-600' : ''}`}><Bell/> Telegram {notifications ? 'yoqilgan' : 'o‘chiq'}</button>
    </section>
    <GoogleAccountCard profile={profile}/>
    <div className="grid gap-6">
      <form onSubmit={handleSubmit(submit)} className="card-panel p-6"><div className="flex items-center gap-2"><User className="text-blue-600"/><h2 className="font-bold">Profil sozlamalari</h2></div><div className="mt-5 space-y-4"><Field label="Ism" error={errors.name?.message}><input {...register('name',{required:'Ism majburiy',minLength:{value:3,message:'Kamida 3 ta belgi'}})} className="form-input"/></Field><Field label="Telegram username" error={errors.telegram?.message}><input placeholder="@username" {...register('telegram',{pattern:{value:/^$|^@[a-zA-Z0-9_]{5,}$/,message:'@username formatida kiriting'}})} className="form-input"/></Field><Field label="Shahar (ixtiyoriy)" error={errors.city?.message}><input {...register('city',{maxLength:{value:100,message:'100 belgidan oshmasin'}})} maxLength={100} className="form-input" placeholder="Masalan, Toshkent"/></Field><p className="-mt-2 text-xs text-slate-500">Shahar ma’lumoti faqat o‘zingiz kiritsangiz saqlanadi va admin panelida ko‘rinadi.</p><p className="-mt-2 text-xs text-slate-500">Tizim kirish vaqtini va hosting aniqlagan davlat kodini admin statistikasi uchun saqlaydi; xom IP manzili saqlanmaydi.</p><Field label="Maqsad daraja"><select {...register('targetGrade')} className="form-input"><option>A+</option><option>A</option><option>B+</option><option>B</option><option>C+</option><option>C</option><option>B1</option><option>B2</option><option>C1</option></select></Field><button className="btn-primary w-full"><Send/> Saqlash va botga ulash</button></div></form>
      <form onSubmit={submitPassword} className="card-panel space-y-4 p-6"><div><h2 className="font-bold">Parolni o‘zgartirish</h2><p className="mt-1 text-sm text-slate-500">Yangi parol kamida 12 belgidan iborat bo‘lsin. Joriy parolni tasdiqlash talab qilinadi.</p></div><Field label="Joriy parol"><input type="password" autoComplete="current-password" required maxLength={128} value={passwordForm.currentPassword} onChange={event => setPasswordForm(state => ({ ...state, currentPassword: event.target.value }))} className="form-input"/></Field><Field label="Yangi parol"><input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={passwordForm.newPassword} onChange={event => setPasswordForm(state => ({ ...state, newPassword: event.target.value }))} className="form-input"/></Field><Field label="Yangi parolni qayta kiriting"><input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={passwordForm.confirmPassword} onChange={event => setPasswordForm(state => ({ ...state, confirmPassword: event.target.value }))} className="form-input"/></Field>{passwordStatus.text && <p role="status" className={`text-sm ${passwordStatus.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{passwordStatus.text}</p>}<button disabled={passwordSaving} className="btn-primary w-full disabled:opacity-60">{passwordSaving ? 'Saqlanmoqda...' : 'Parolni yangilash'}</button></form>
    </div>
    {profile.role !== 'admin' && <Link to="/mistakes" className="group card-panel flex items-center gap-4 p-5 transition hover:border-red-300 sm:p-6"><span className="icon-box bg-red-50 text-red-500 dark:bg-red-500/10"><AlertCircle/></span><div className="min-w-0 flex-1"><h2 className="font-bold">{t('mistakes.profileLink')}</h2><p className="mt-1 text-sm text-slate-500">{t('mistakes.profileLinkHint', { count: mistakeCount })}</p></div><ArrowRight className="h-5 w-5 shrink-0 text-red-500 transition group-hover:translate-x-1"/></Link>}
  </div>
}

function Field({ label, error, children }) { return <label className="block"><span className="mb-2 block text-sm font-semibold">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-500">{error}</span>}</label> }
