import { BrandLogo } from './BrandLogo'

// Kirgan o'quvchiga sayt yuklanguncha ko'rinadi: avval dist/index.html ichida (scripts/prerender.mjs), keyin sessiya tekshirilayotganda (App.jsx).
// Matnsiz: HTML bitta, til esa har kimda har xil.
export function BootScreen() {
  return <div role="status" aria-label="Certificate Academy" className="grid min-h-screen place-items-center bg-[#F8FAFC] dark:bg-slate-950">
    <div className="grid justify-items-center gap-6">
      <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-3xl bg-slate-950 shadow-lg"><BrandLogo className="h-20 w-20"/></span>
      <span aria-hidden="true" className="h-7 w-7 animate-spin rounded-full border-[3px] border-emerald-500 border-t-transparent"/>
    </div>
  </div>
}
