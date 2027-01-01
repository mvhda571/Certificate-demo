import { Languages } from './AppIcons'
import { setLanguage as loadLanguage } from '../i18n'
import { GlideGroup } from './GlideGroup'
import { useThemeStore } from '../store/themeStore'

export function LanguageSwitcher() {
  const { language, setLanguage } = useThemeStore()
  const change = (lng) => { setLanguage(lng); loadLanguage(lng) }
  return <GlideGroup active={language} pill="rounded-lg bg-white shadow-sm dark:bg-slate-700" className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"><Languages className="mx-1 hidden h-4 w-4 text-slate-400 sm:block"/>{['uz','ru','en'].map(lng => <button key={lng} type="button" aria-pressed={language === lng} data-on={language === lng ? '' : undefined} onClick={() => change(lng)} className={`relative rounded-lg px-1.5 py-1 transition-colors text-[11px] font-bold uppercase sm:px-2 ${language === lng ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>{lng}</button>)}</GlideGroup>
}
