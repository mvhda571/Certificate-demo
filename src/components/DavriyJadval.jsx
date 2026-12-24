import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import data from './elements.json'
import ruNames from './elements.ru.json'

// Davriy jadval: elementni bosganda ma'lumot va eslab qolish jumlasi chiqadi. Tailwind kerak.
// el: z raqam, s belgi, n nom, m massa, g guruh (1–18, f-blokda null), p davr, c toifa, e elektron formula, en elektromanfiylik
// mn: t qator nomi, s belgilar, w so'zlar, d jumla
const COLORS = {
  ishqoriy: '#f6b8a8', yer: '#f8d49a', otish: '#f3e79b', metall: '#c5dcea', yarim: '#b9e0cf',
  metallmas: '#bfe59a', galogen: '#9fe0df', inert: '#d3c3f2', lantan: '#f3c4dc', aktin: '#e3c0c0',
}
const place = ({ z, g, p }) => ({ gridRow: g ? p : p + 3, gridColumn: g || z - (p === 6 ? 54 : 86) })

export function DavriyJadval() {
  const { t, i18n } = useTranslation()
  const isRu = i18n.language === 'ru'
  const nameOf = (element) => (isRu ? ruNames[element.z - 1] : element.n)
  const [selected, setSelected] = useState(data.el[25])
  // Eslab qolish jumlalari o'zbekcha so'z o'yini, tarjima qilib bo'lmaydi.
  const hints = isRu ? [] : data.mn.filter((item) => item.s.includes(selected.s))
  return <div className="space-y-4">
    <div className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800" aria-live="polite">
      <p className="text-2xl font-black">{selected.s} — {nameOf(selected)}</p>
      <p>{t('pro.element', selected)}</p>
      <p>{selected.e}</p>
      {hints.map((item) => <p key={item.t}><b>{item.t}:</b> {item.d}</p>)}
    </div>
    <div className="overflow-x-auto">
      <div className="grid gap-1 p-1" style={{ gridTemplateColumns: 'repeat(18, minmax(44px, 1fr))', gridTemplateRows: 'repeat(7, 46px) 12px repeat(2, 46px)', minWidth: 860 }}>
        {data.el.map((element) => <button key={element.z} type="button" aria-label={nameOf(element)} onClick={() => setSelected(element)}
          className={`rounded p-1 text-left leading-none text-slate-900 ${selected.z === element.z ? 'ring-2 ring-orange-500' : ''}`}
          style={{ ...place(element), background: COLORS[element.c] }}>
          <span className="block text-xs">{element.z}</span><b className="text-lg">{element.s}</b>
        </button>)}
      </div>
    </div>
  </div>
}
