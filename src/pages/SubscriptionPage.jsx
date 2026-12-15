import { useState } from 'react'
import { FiChevronDown, FiLock } from 'react-icons/fi'
import { SubscriptionPanel } from '../components/ProSubscriptionCard'

const FAQ = [
  ['Sinov tugaganda nima bo‘ladi?', 'Darslar, testlar va AI Tutor yopiladi, lekin profilingiz, XP, natijalar va xatolar daftari saqlanib qoladi. Obuna faollashgach hammasi davom etadi.'],
  ['Qanday to‘layman?', '“Obuna bo‘lish” tugmasini bosing, ko‘rsatilgan kartaga pul o‘tkazing va chek skrinshotini yuklang. Click va Payme orqali to‘lov keyinroq qo‘shiladi.'],
  ['Qancha vaqtda tasdiqlanadi?', 'Administrator chekni 24 soat ichida tekshiradi. Tasdiqlangach obuna avtomatik yoqiladi — sahifani yangilash kifoya.'],
  ['Muddatidan oldin uzaytirsam kunlar yo‘qoladimi?', 'Yo‘q. Yangi 30 kun joriy muddat tugaydigan kundan boshlab qo‘shiladi.'],
  ['PRO qachon chiqadi?', 'PRO tarifi (cheksiz AI Tutor, shaxsiy reja va boshqalar) tez orada qo‘shiladi. Standart obunachilarga birinchi bo‘lib xabar beramiz.'],
]

export function SubscriptionPage({ locked = false }) {
  const [openIndex, setOpenIndex] = useState(-1)
  return <div className="space-y-5">
    <section className="hero-panel">
      <p className="eyebrow">Obuna</p>
      <h1 className="page-title">{locked ? 'Bu bo‘lim obuna bilan ochiladi' : 'Tarif va obuna'}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
        {locked
          ? <span className="inline-flex items-start gap-2"><FiLock className="mt-1 shrink-0"/>Bepul sinov muddati tugagan. Oylik obunani faollashtiring — barcha darslar, testlar va AI Tutor yana ochiladi.</span>
          : 'Ro‘yxatdan o‘tgach 10 kun hammasi bepul. Keyin har kuni o‘qishni davom ettirish uchun oylik obuna kerak bo‘ladi.'}
      </p>
    </section>
    <SubscriptionPanel/>
    <section className="card-panel p-5 sm:p-6">
      <h2 className="font-bold">Ko‘p beriladigan savollar</h2>
      <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {FAQ.map(([question, answer], index) => <div key={question}>
          <button type="button" aria-expanded={openIndex === index} onClick={() => setOpenIndex(openIndex === index ? -1 : index)} className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-semibold">
            {question}<FiChevronDown className={`shrink-0 transition ${openIndex === index ? 'rotate-180' : ''}`}/>
          </button>
          {openIndex === index && <p className="pb-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{answer}</p>}
        </div>)}
      </div>
    </section>
  </div>
}
