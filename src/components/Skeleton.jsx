import { useTranslation } from 'react-i18next'

// Yuklanish paytida bo'lajak mazmun shaklidagi kulrang bloklar (`.skeleton`, index.css). Matn faqat ekran o'quvchi dasturga.
const Bar = ({ className }) => <span className={`skeleton block rounded-lg ${className}`}/>
const Wrap = ({ className = '', children }) => {
  const { t } = useTranslation()
  return <div role="status" className={`skeleton-wait ${className}`}><span className="sr-only">{t('ui.loading')}</span>{children}</div>
}

export function SkeletonLines({ className = '', rows = 4 }) {
  return <Wrap className={`space-y-3 ${className}`}>{Array.from({ length: rows }, (_, index) => <Bar key={index} className={`h-4 ${['w-2/5', 'w-full', 'w-11/12', 'w-3/4'][index % 4]}`}/>)}</Wrap>
}

export function SkeletonCards({ count = 6, className = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' }) {
  return <Wrap className={className}>{Array.from({ length: count }, (_, index) => <div key={index} className="card-panel flex items-center gap-4 p-4"><Bar className="h-16 w-16 shrink-0 rounded-xl"/><div className="flex-1 space-y-2.5"><Bar className="h-4 w-1/2"/><Bar className="h-3 w-5/6"/><Bar className="h-3 w-1/3"/></div></div>)}</Wrap>
}

export function PageSkeleton() {
  return <div className="space-y-6"><Wrap className="hero-panel space-y-3"><Bar className="h-3 w-28"/><Bar className="h-8 w-3/5"/><Bar className="h-4 w-4/5"/></Wrap><SkeletonCards/></div>
}
