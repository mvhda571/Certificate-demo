import { FiCheckCircle, FiMail } from 'react-icons/fi'

export function GoogleAccountCard({ profile }) {
  const connected = profile.authProvider === 'google'
  return <section className="card-panel flex items-center gap-4 p-4 sm:p-5">
    {profile.photoURL ? <img loading="lazy" src={profile.photoURL} alt={`${profile.displayName || profile.name} profili`} referrerPolicy="no-referrer" className="h-14 w-14 shrink-0 rounded-full object-cover shadow"/> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-lg font-black text-white">{(profile.name || 'U').slice(0, 2).toUpperCase()}</span>}
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="eyebrow text-blue-600">Akkaunt</p>
        <span className="pill inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><FiCheckCircle/> {connected ? 'Google orqali' : 'Email orqali'}</span>
      </div>
      <h2 className="mt-1 truncate font-bold">{profile.displayName || profile.name}</h2>
      <p className="mt-1 flex min-w-0 items-center gap-2 break-all text-sm text-slate-500"><FiMail className="shrink-0"/>{profile.email}</p>
    </div>
    <details className="shrink-0 text-right">
      <summary className="cursor-pointer text-xs font-semibold text-slate-500">ID</summary>
      <code className="mt-2 block max-w-48 break-all text-[10px] text-slate-400">{profile.userId}</code>
    </details>
  </section>
}
