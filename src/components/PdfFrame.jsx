import { useTranslation } from 'react-i18next'
import { FiDownload, FiExternalLink, FiFileText } from 'react-icons/fi'

// Telefon brauzerlari iframe ichidagi PDF'ni ko'rsatmaydi (Android — bo'sh oyna, iPhone — faqat 1-sahifa),
// shuning uchun telefonda PDF tizimning o'z ko'rsatkichida ochiladi.
const inlinePdf = typeof navigator !== 'undefined'
  && navigator.pdfViewerEnabled !== false
  && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export default function PdfFrame({ title, src }) {
  const { t } = useTranslation()
  if (inlinePdf) return <iframe title={title} src={src} className="mx-auto h-full w-full max-w-6xl rounded-b-2xl bg-white"/>
  return (
    <div className="mx-auto grid h-full w-full max-w-6xl place-items-center rounded-b-2xl bg-white p-6 text-center dark:bg-slate-900">
      <div className="max-w-sm">
        <FiFileText className="mx-auto mb-3 text-5xl text-blue-500"/>
        <p className="mb-5 font-bold">{title}</p>
        <a href={src} target="_blank" rel="noreferrer" className="btn-primary mb-3 w-full justify-center"><FiExternalLink/> {t('ui.openPdf')}</a>
        <a href={src} download className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 font-bold dark:border-slate-700"><FiDownload/> {t('ui.download')}</a>
      </div>
    </div>
  )
}
