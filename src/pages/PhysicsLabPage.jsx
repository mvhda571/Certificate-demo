import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { HiArrowLeft } from 'react-icons/hi'
import { mountFizLab } from '../fizlab/FizLab'
import { fetchJson } from '../utils/fetchJson'
import { FIZLAB_PATH } from './PhysicsLabListPage'
import '../biolab/biolab.css'
import '../fizlab/fizlab.css'

const newClientId = () => `fiz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

// Har bir mavzu alohida ochiladi: manzil o'zgarsa 3D sahna ham qaytadan yaratiladi.
export function PhysicsLabPage() {
  const { topicId } = useParams()
  return <FizLabView key={topicId} topicId={topicId} />
}

function FizLabView({ topicId }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const host = useRef(null)
  const [catalog, setCatalog] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [webgl] = useState(() => { try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } })
  const topics = catalog?.topics || []
  const index = topics.findIndex((topic) => topic.id === topicId)
  const topic = index >= 0 ? topics[index] : null
  const next = index >= 0 && index < topics.length - 1 ? topics[index + 1] : null

  useEffect(() => {
    let alive = true
    fetchJson('/api/fizlab/catalog', { headers: { Accept: 'application/json' } })
      .then((data) => { if (alive) setCatalog(data) })
      .catch((error) => { if (alive) setLoadError(error.message) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!topic || !webgl || !host.current) return undefined
    const lab = mountFizLab(host.current, {
      topic,
      onBack: () => navigate(FIZLAB_PATH),
      onNext: next ? () => navigate(`${FIZLAB_PATH}/${next.id}`) : null,
      // Server javoblar ro'yxatidan yulduz va XP'ni o'zi hisoblaydi.
      onFinish: ({ answers, durationSec }) => fetchJson('/api/fizlab/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ clientId: newClientId(), topicId: topic.id, answers, durationSec }),
      }),
    })
    return () => lab.destroy()
  }, [topic, next, webgl, navigate])

  const back = <Link to={FIZLAB_PATH} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><HiArrowLeft /> {t('fizlab.backToTopics')}</Link>
  if (loadError) return <div className="space-y-5">{back}<p className="hero-panel text-sm text-rose-600">{loadError === 'subscription_required' ? t('fizlab.locked') : t('fizlab.loadError')}</p></div>
  if (!catalog) return <p className="text-sm font-bold text-slate-500">{t('fizlab.loading')}</p>
  if (!topic) return <div className="space-y-5">{back}<p className="hero-panel text-sm text-slate-500">{t('fizlab.notFound')}</p></div>
  if (!webgl) return <div className="space-y-5">{back}<p className="hero-panel text-sm text-rose-600">{t('fizlab.error3d')}</p></div>
  return <div ref={host} />
}
