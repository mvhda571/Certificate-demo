import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { HiArrowLeft } from 'react-icons/hi'
import { mountBioLab } from '../biolab/BioLab'
import { LabQuota } from '../components/LabQuota'
import { ProOffer } from '../components/ProOffer'
import { useLabOpen } from '../hooks/useLabOpen'
import { fetchJson } from '../utils/fetchJson'
import { BIOLAB_PATH } from './BiologyLabListPage'
import '../biolab/biolab.css'

const newClientId = () => `bio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

// Har bir mavzu alohida ochiladi: manzil o'zgarsa 3D sahna ham qaytadan yaratiladi.
export function BiologyLabPage() {
  const { topicId } = useParams()
  return <BioLabView key={topicId} topicId={topicId} />
}

function BioLabView({ topicId }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const host = useRef(null)
  const { data, error: loadError } = useLabOpen('biolab', topicId)
  const close = useCallback(() => navigate(BIOLAB_PATH), [navigate])
  const [webgl] = useState(() => { try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } })
  const topic = data?.topic
  const nextId = data?.nextId

  useEffect(() => {
    if (!topic || !webgl || !host.current) return undefined
    const lab = mountBioLab(host.current, {
      topic,
      onBack: close,
      onNext: nextId ? () => navigate(`${BIOLAB_PATH}/${nextId}`) : null,
      // Server javoblar ro'yxatidan yulduz va XP'ni o'zi hisoblaydi.
      onFinish: ({ answers, durationSec }) => fetchJson('/api/biolab/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ clientId: newClientId(), topicId: topic.id, answers, durationSec }),
      }),
    })
    return () => lab.destroy()
  }, [topic, nextId, webgl, navigate, close])

  const back = <Link to={BIOLAB_PATH} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft /> {t('biolab.backToTopics')}</Link>
  if (loadError === 'lab_limit') return <>{back}<ProOffer reason="lab" onClose={close}/></>
  if (loadError === 'not_found') return <div className="space-y-5">{back}<p className="hero-panel text-sm text-slate-500">{t('biolab.notFound')}</p></div>
  if (loadError) return <div className="space-y-5">{back}<p className="hero-panel text-sm text-rose-600">{loadError === 'subscription_required' ? t('biolab.locked') : t('biolab.loadError')}</p></div>
  if (!topic) return <p className="text-sm font-bold text-slate-500">{t('biolab.loading')}</p>
  if (!webgl) return <div className="space-y-5">{back}<p className="hero-panel text-sm text-rose-600">{t('biolab.error3d')}</p></div>
  return <><LabQuota quota={data.quota} className="mb-3" /><div ref={host} /></>
}
