import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiChevronDown, FiLock } from 'react-icons/fi'
import { SubscriptionPanel } from '../components/ProSubscriptionCard'

export function SubscriptionPage({ locked = false }) {
  const { t } = useTranslation()
  const [openIndex, setOpenIndex] = useState(-1)
  return <div className="space-y-5">
    <section className="hero-panel">
      <p className="eyebrow">{t('sub.eyebrow')}</p>
      <h1 className="page-title">{locked ? t('sub.lockedTitle') : t('sub.title')}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
        {locked
          ? <span className="inline-flex items-start gap-2"><FiLock className="mt-1 shrink-0"/>{t('sub.lockedText')}</span>
          : t('sub.text')}
      </p>
    </section>
    <SubscriptionPanel/>
    <section className="card-panel p-5 sm:p-6">
      <h2 className="font-bold">{t('sub.faqTitle')}</h2>
      <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {t('sub.faq', { returnObjects: true }).map(({ q: question, a: answer }, index) => <div key={question}>
          <button type="button" aria-expanded={openIndex === index} onClick={() => setOpenIndex(openIndex === index ? -1 : index)} className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-semibold">
            {question}<FiChevronDown className={`shrink-0 transition ${openIndex === index ? 'rotate-180' : ''}`}/>
          </button>
          {openIndex === index && <p className="pb-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{answer}</p>}
        </div>)}
      </div>
    </section>
  </div>
}
