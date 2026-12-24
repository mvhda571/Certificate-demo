import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FiAlertCircle, FiAward, FiCamera, FiCheck, FiChevronRight, FiCreditCard, FiKey, FiLogOut, FiMail, FiSend, FiTarget, FiTrash2, FiUser, FiZap } from 'react-icons/fi'
import { useUserStore } from '../store/useUserStore'
import { useMistakesStore } from '../store/useMistakesStore'
import { AccessStatus } from '../components/ProSubscriptionCard'
import { TelegramLinkCard } from '../components/TelegramLinkCard'
import { PaymentHistory } from '../components/PaymentHistory'
import { compressAvatar, getAccess, premiumErrorText } from '../utils/premium'

const STAGES = ['grade9', 'grade10', 'grade11', 'graduate', 'student', 'adult']
const SUBJECTS = ['ona-tili-adabiyot', 'matematika', 'tarix', 'ingliz-tili', 'fizika', 'kimyo', 'biologiya', 'boshqa']
const REASONS = [['university', 'reasonUniversity'], ['bonus', 'reasonBonus'], ['check', 'reasonCheck'], ['career', 'reasonCareer'], ['other', 'reasonOther']]
// Ikki alohida shkala: Milliy sertifikat fan darajalari va chet tili CEFR darajalari.
const SUBJECT_GRADES = ['A+', 'A', 'B+', 'B', 'C+', 'C']
const LANGUAGE_GRADES = ['B1', 'B2', 'C1']
const GOALS = [['konspekt', 'Konspekt o‘qish'], ['tests', 'Test ishlash'], ['mock', 'Imtihon simulyatsiyasi'], ['tutor', 'AI Tutor'], ['flashcards', 'Flashcardlar'], ['mistakes', 'Xatolar ustida ishlash']]

const ERRORS = {
  invalid_name: 'Ism 2–100 belgidan iborat bo‘lsin.',
  invalid_telegram: 'Telegram @username formatida bo‘lsin (kamida 5 belgi).',
  invalid_city: 'Shahar nomi 100 belgidan oshmasin.',
  invalid_exam_date: 'Imtihon sanasi noto‘g‘ri.',
  invalid_focus_subjects: 'Kamida bitta fanni tanlang.',
  invalid_prep_reason_note: 'Sabab 300 belgidan oshmasin.',
}

const TABS = [['personal', 'Shaxsiy', FiUser], ['goals', 'Maqsad', FiTarget], ['plan', 'Obuna', FiCreditCard], ['security', 'Xavfsizlik', FiKey]]

export function ProfilePage() {
  const { profile, points } = useUserStore()
  const mistakeCount = useMistakesStore(state => state.mistakes.length)
  const isAdmin = profile.role === 'admin'
  const [tab, setTab] = useState('personal')
  const tabs = isAdmin ? TABS.filter(([id]) => id === 'personal' || id === 'security') : TABS

  return <div className="mx-auto max-w-4xl space-y-5">
    <ProfileHeader profile={profile} points={points} mistakeCount={mistakeCount} isAdmin={isAdmin}/>
    <nav aria-label="Profil bo‘limlari" className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
      {tabs.map(([id, label, Icon]) => <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold transition ${tab === id ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}><Icon/> {label}</button>)}
    </nav>
    {tab === 'personal' && <PersonalSection profile={profile}/>}
    {tab === 'personal' && <TelegramLinkCard/>}
    {tab === 'goals' && !isAdmin && <GoalsSection profile={profile}/>}
    {tab === 'plan' && !isAdmin && <PlanSection profile={profile}/>}
    {tab === 'security' && <SecuritySection profile={profile}/>}
    {!isAdmin && <QuickLinks mistakeCount={mistakeCount}/>}
  </div>
}

function Avatar({ profile, size = 'h-24 w-24 text-2xl' }) {
  const initials = (profile.name || 'U').split(' ').filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  return profile.photoURL
    ? <img loading="lazy" src={profile.photoURL} alt="Profil rasmi" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover`}/>
    : <span className={`${size} grid place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 font-black text-white`}>{initials || 'U'}</span>
}

function ProfileHeader({ profile, points, mistakeCount, isAdmin }) {
  const { t } = useTranslation()
  const setAvatar = useUserStore(state => state.setAvatar)
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const access = getAccess(profile)

  const pick = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      await setAvatar(await compressAvatar(file))
      toast.success('Profil rasmi yangilandi.')
    } catch (error) {
      toast.error(premiumErrorText(error.message === 'avatar_failed' ? 'invalid_avatar' : error.message))
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    setMenuOpen(false)
    setBusy(true)
    try {
      await setAvatar('')
      toast.success('Profil rasmi olib tashlandi.')
    } catch {
      toast.error('Rasmni olib tashlab bo‘lmadi.')
    } finally {
      setBusy(false)
    }
  }

  const stats = [
    ['XP', points, FiZap, 'text-amber-500'],
    ['Streak', `${profile.streak || 0} kun`, FiAward, 'text-orange-500'],
    ['Xatolar', mistakeCount, FiAlertCircle, 'text-red-500'],
    ['Maqsad', profile.targetGrade || '—', FiTarget, 'text-emerald-500'],
  ]

  return <section className="card-panel overflow-hidden p-0">
    <div className="h-24 bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 sm:h-28"/>
    <div className="px-5 pb-5 sm:px-6">
      <div className="-mt-12 flex flex-wrap items-start gap-4">
        <div className="relative">
          <span className={`block rounded-full ring-4 ring-white dark:ring-slate-900 ${busy ? 'opacity-60' : ''}`}><Avatar profile={profile}/></span>
          <input ref={fileRef} type="file" accept="image/*" onChange={pick} className="sr-only" tabIndex={-1}/>
          <button type="button" disabled={busy} onClick={() => profile.photoURL ? setMenuOpen(value => !value) : fileRef.current?.click()} aria-label="Profil rasmini o‘zgartirish" title="Rasmni o‘zgartirish" className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-white shadow-lg ring-4 ring-white transition hover:bg-emerald-600 dark:ring-slate-900"><FiCamera/></button>
          {menuOpen && <div className="absolute left-0 top-full z-20 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => { setMenuOpen(false); fileRef.current?.click() }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><FiCamera/> Yangi rasm tanlash</button>
            <button type="button" onClick={remove} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"><FiTrash2/> Rasmni olib tashlash</button>
          </div>}
        </div>
        <div className="min-w-0 flex-1 pb-1 sm:pt-14">
          <h1 className="truncate text-2xl font-black">{profile.displayName || profile.name}</h1>
          <p className="flex min-w-0 items-center gap-1.5 truncate text-sm text-slate-500"><FiMail className="shrink-0"/>{profile.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{isAdmin ? t('roleAdmin') : profile.learnerStage ? t(`auth.onboarding.stages.${profile.learnerStage}`) : t('applicant')}</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{profile.authProvider === 'google' ? 'Google orqali' : 'Email orqali'}</span>
            {access.status === 'trial' && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">Sinov: {access.daysLeft} kun</span>}
            {access.status === 'paid' && <span className="rounded-full bg-blue-100 px-2.5 py-1 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">Obuna faol</span>}
            {access.status === 'expired' && <span className="rounded-full bg-red-100 px-2.5 py-1 text-red-700 dark:bg-red-500/15 dark:text-red-300">Obuna kerak</span>}
          </div>
        </div>
      </div>
      {!isAdmin && <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map(([label, value, Icon, color]) => <div key={label} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="flex items-center gap-1.5 text-xs text-slate-500"><Icon className={color}/> {label}</p><p className="mt-1 text-lg font-black">{value}</p></div>)}
      </div>}
    </div>
  </section>
}

function useSave() {
  const updateProfile = useUserStore(state => state.updateProfile)
  const [saving, setSaving] = useState(false)
  const save = async (fields) => {
    setSaving(true)
    try {
      await updateProfile(fields)
      toast.success('Saqlandi.')
      return true
    } catch (error) {
      toast.error(ERRORS[error.message] || 'Saqlab bo‘lmadi. Qayta urinib ko‘ring.')
      return false
    } finally {
      setSaving(false)
    }
  }
  return [saving, save]
}

function Field({ label, hint, children }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}</label>
}

function PersonalSection({ profile }) {
  const [form, setForm] = useState({ name: profile.displayName || profile.name, telegram: profile.telegram, city: profile.city })
  const [saving, save] = useSave()
  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }))
  return <form onSubmit={event => { event.preventDefault(); save(form) }} className="card-panel space-y-4 p-5 sm:p-6">
    <div><h2 className="text-lg font-bold">Shaxsiy ma’lumotlar</h2><p className="text-sm text-slate-500">Ismingiz reyting va sertifikatlarda ko‘rinadi.</p></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Ism va familiya"><input required minLength={2} maxLength={100} value={form.name} onChange={set('name')} className="form-input"/></Field>
      <Field label="Email" hint="Emailni o‘zgartirib bo‘lmaydi."><input value={profile.email} disabled className="form-input opacity-70"/></Field>
      <Field label="Telegram (ixtiyoriy)"><input value={form.telegram} onChange={set('telegram')} placeholder="@username" className="form-input"/></Field>
      <Field label="Shahar (ixtiyoriy)"><input maxLength={100} value={form.city} onChange={set('city')} placeholder="Masalan, Toshkent" className="form-input"/></Field>
    </div>
    <button disabled={saving} className="btn-primary w-full justify-center disabled:opacity-60 sm:w-auto"><FiCheck/> {saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
  </form>
}

function Chip({ selected, onClick, children }) {
  return <button type="button" onClick={onClick} aria-pressed={selected} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-center text-sm font-semibold transition ${selected ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'border-slate-200 hover:border-emerald-300 dark:border-slate-700'}`}>{selected && <FiCheck className="shrink-0"/>}{children}</button>
}

function GoalsSection({ profile }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    learnerStage: profile.learnerStage || 'grade11',
    focusSubjects: profile.focusSubjects?.length ? profile.focusSubjects : [],
    prepReason: profile.prepReason || 'university',
    prepReasonNote: profile.prepReasonNote || '',
    targetGrade: profile.targetGrade || 'A',
    examDate: profile.examDate || '',
    platformGoals: profile.platformGoals || [],
  })
  const [saving, save] = useSave()
  const toggle = (key, id) => setForm(current => ({ ...current, [key]: current[key].includes(id) ? current[key].filter(item => item !== id) : [...current[key], id] }))
  const submit = event => {
    event.preventDefault()
    if (!form.focusSubjects.length) return toast.error(ERRORS.invalid_focus_subjects)
    save({ ...form, prepReasonNote: form.prepReason === 'other' ? form.prepReasonNote : '' })
  }
  return <form onSubmit={submit} className="card-panel space-y-6 p-5 sm:p-6">
    <div><h2 className="text-lg font-bold">O‘qish maqsadi</h2><p className="text-sm text-slate-500">Shu ma’lumotlar asosida darslar va tavsiyalar sizga moslanadi.</p></div>
    <div><p className="mb-2 text-sm font-semibold">Hozir kimsiz?</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{STAGES.map(id => <Chip key={id} selected={form.learnerStage === id} onClick={() => setForm(current => ({ ...current, learnerStage: id }))}>{t(`auth.onboarding.stages.${id}`)}</Chip>)}</div></div>
    <div><p className="mb-2 text-sm font-semibold">Qaysi fanlarga tayyorlanyapsiz?</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{SUBJECTS.map(id => <Chip key={id} selected={form.focusSubjects.includes(id)} onClick={() => toggle('focusSubjects', id)}>{t(`auth.onboarding.subjects.${id}`)}</Chip>)}</div></div>
    <div><p className="mb-2 text-sm font-semibold">Nima maqsadda tayyorlanyapsiz?</p><div className="grid gap-2 sm:grid-cols-2">{REASONS.map(([id, key]) => <Chip key={id} selected={form.prepReason === id} onClick={() => setForm(current => ({ ...current, prepReason: id }))}>{t(`auth.${key}`)}</Chip>)}</div>
      {form.prepReason === 'other' && <textarea rows={2} maxLength={300} value={form.prepReasonNote} onChange={event => setForm(current => ({ ...current, prepReasonNote: event.target.value }))} className="form-input mt-2 resize-none" placeholder={t('auth.reasonOtherPh')}/>}
    </div>
    <div><p className="mb-2 text-sm font-semibold">Platformadan eng ko‘p nima kerak?</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{GOALS.map(([id, label]) => <Chip key={id} selected={form.platformGoals.includes(id)} onClick={() => toggle('platformGoals', id)}>{label}</Chip>)}</div></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Maqsad daraja"><select value={form.targetGrade} onChange={event => setForm(current => ({ ...current, targetGrade: event.target.value }))} className="form-input"><optgroup label="Fanlar (Milliy sertifikat)">{SUBJECT_GRADES.map(grade => <option key={grade}>{grade}</option>)}</optgroup><optgroup label="Chet tili (CEFR)">{LANGUAGE_GRADES.map(grade => <option key={grade}>{grade}</option>)}</optgroup></select></Field>
      <Field label="Imtihon sanasi (ixtiyoriy)" hint="Bosh sahifada imtihongacha qolgan kunlar ko‘rinadi."><input type="date" value={form.examDate} onChange={event => setForm(current => ({ ...current, examDate: event.target.value }))} className="form-input"/></Field>
    </div>
    <button disabled={saving} className="btn-primary w-full justify-center disabled:opacity-60 sm:w-auto"><FiCheck/> {saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
  </form>
}

function PlanSection({ profile }) {
  return <section className="card-panel space-y-4 p-5 sm:p-6">
    <div><h2 className="text-lg font-bold">Obuna</h2><p className="text-sm text-slate-500">10 kun bepul sinov, keyin oylik obuna. Muddat tugasa ham progress, streak va xatolar daftari saqlanadi.</p></div>
    <AccessStatus access={getAccess(profile)}/>
    <PaymentHistory/>
    <Link to="/subscription" className="btn-primary w-full justify-center sm:w-auto"><FiCreditCard/> Tariflar va to‘lov</Link>
  </section>
}

function SecuritySection({ profile }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { changePassword, logout } = useUserStore()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [status, setStatus] = useState({ type: 'idle', text: '' })
  const [saving, setSaving] = useState(false)
  const submit = async event => {
    event.preventDefault()
    if (form.newPassword !== form.confirmPassword) return setStatus({ type: 'error', text: 'Yangi parollar mos kelmadi.' })
    setSaving(true)
    setStatus({ type: 'idle', text: '' })
    try {
      await changePassword(form)
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setStatus({ type: 'success', text: 'Parol o‘zgartirildi. Boshqa qurilmalardagi seanslar yakunlandi.' })
    } catch (error) {
      const messages = {
        invalid_current_password: 'Joriy parol noto‘g‘ri.',
        weak_password: 'Yangi parol kamida 12 belgidan iborat bo‘lishi kerak.',
        password_unchanged: 'Yangi parol joriy paroldan farq qilishi kerak.',
        password_not_set: 'Bu akkauntda parol o‘rnatilmagan — Google orqali kiring.',
        rate_limited: 'Urinishlar ko‘payib ketdi. Birozdan keyin qayta urinib ko‘ring.',
      }
      setStatus({ type: 'error', text: messages[error.message] || 'Parolni o‘zgartirib bo‘lmadi.' })
    } finally {
      setSaving(false)
    }
  }
  const signOut = async () => {
    try {
      await logout()
      useUserStore.persist.clearStorage()
      sessionStorage.clear()
      navigate('/login', { replace: true })
    } catch {
      toast.error(t('auth.errUnavailable'))
    }
  }
  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }))
  return <div className="space-y-4">
    {profile.authProvider === 'google'
      ? <section className="card-panel p-5 sm:p-6"><h2 className="text-lg font-bold">Parol</h2><p className="mt-1 text-sm text-slate-500">Siz Google orqali kirgansiz — parol Google akkauntingizda boshqariladi.</p></section>
      : <form onSubmit={submit} className="card-panel space-y-4 p-5 sm:p-6">
        <div><h2 className="text-lg font-bold">Parolni o‘zgartirish</h2><p className="text-sm text-slate-500">Yangi parol kamida 12 belgidan iborat bo‘lsin.</p></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Joriy parol"><input type="password" autoComplete="current-password" required maxLength={128} value={form.currentPassword} onChange={set('currentPassword')} className="form-input"/></Field>
          <Field label="Yangi parol"><input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.newPassword} onChange={set('newPassword')} className="form-input"/></Field>
          <Field label="Qayta kiriting"><input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.confirmPassword} onChange={set('confirmPassword')} className="form-input"/></Field>
        </div>
        {status.text && <p role="status" className={`text-sm ${status.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>{status.text}</p>}
        <button disabled={saving} className="btn-primary w-full justify-center disabled:opacity-60 sm:w-auto"><FiKey/> {saving ? 'Saqlanmoqda...' : 'Parolni yangilash'}</button>
      </form>}
    <section className="card-panel flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
      <div><h2 className="font-bold">Hisobdan chiqish</h2><p className="text-sm text-slate-500">Shu qurilmadagi seans yakunlanadi.</p></div>
      <button type="button" onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"><FiLogOut/> Chiqish</button>
    </section>
  </div>
}

function QuickLinks({ mistakeCount }) {
  const links = [
    ['/mistakes', FiAlertCircle, 'Xatolar daftari', `${mistakeCount} ta savol takrorlash uchun`, 'text-red-500 bg-red-50 dark:bg-red-500/10'],
    ['/subscription', FiCreditCard, 'Obuna va to‘lov', 'Tariflar, chek yuborish', 'text-blue-600 bg-blue-50 dark:bg-blue-500/10'],
    ['/feedback', FiSend, 'Adminga yozish', 'Taklif, savol yoki muammo', 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10'],
  ]
  return <section className="card-panel divide-y divide-slate-100 p-2 dark:divide-slate-800">
    {links.map(([to, Icon, title, hint, tone]) => <Link key={to} to={to} className="group flex items-center gap-4 rounded-xl p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon/></span>
      <span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="block text-sm text-slate-500">{hint}</span></span>
      <FiChevronRight className="shrink-0 text-slate-400 transition group-hover:translate-x-1"/>
    </Link>)}
  </section>
}
