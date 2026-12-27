import { useEffect, useState } from 'react'
import { fetchJson } from '../utils/fetchJson'
import { useUserStore } from '../store/useUserStore'

// Darslar sahifalar orasida qayta yuklanmaydi; xato bo'lgan so'rov esa eslab qolinmaydi.
const cache = new Map()
// Akkaunt yoki obuna holati almashsa, oldingi huquq bilan olingan darslar ko'rsatilmaydi.
useUserStore.subscribe(({ profile }, { profile: previous }) => { if (profile.userId !== previous.userId || ['status', 'pro', 'legacy'].some(key => profile.access?.[key] !== previous.access?.[key])) cache.clear() })
const NOTHING = { data: [], error: null }
function load(url) {
  if (!cache.has(url)) cache.set(url, fetchJson(url).catch(error => { cache.delete(url); throw error }))
  return cache.get(url)
}

export const curriculumUrl = (subject, grade) => `/api/content/curriculum?subject=${subject}&grade=${grade}`
export const konspektUrl = (key, lang) => `/api/content/konspekt?key=${key}&lang=${lang}`

/** Obuna bilan himoyalangan darslarni yuklaydi: `data` — `urls` tartibidagi javoblar (yuklanguncha null). */
export function useContent(urls) {
  const key = urls.join(' ')
  const [state, setState] = useState({ key: '', data: [] })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!key) return undefined
    let alive = true
    Promise.all(key.split(' ').map(load)).then(
      data => { if (alive) setState({ key, data }) },
      error => { if (alive) setState({ key, data: null, error: error.message }) },
    )
    return () => { alive = false }
  }, [key, attempt])

  if (!key) return NOTHING
  const current = state.key === key ? state : { data: null }
  return { data: current.data, error: current.error || null, retry: () => { setState({ key: '', data: [] }); setAttempt(value => value + 1) } }
}
