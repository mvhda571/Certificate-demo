import { useEffect, useState } from 'react'
import { fetchJson } from '../utils/fetchJson'

/** Laboratoriyani ochadi: urinishni server sanaydi (30 daqiqa ichida qayta kirish sanalmaydi). `api` — 'lab' | 'biolab' | 'fizlab'. */
export function useLabOpen(api, id) {
  const [state, setState] = useState({ data: null, error: '' })
  useEffect(() => {
    let alive = true
    fetchJson(`/api/${api}/open`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ id }) }).then(
      data => { if (alive) setState({ data, error: '' }) },
      error => { if (alive) setState({ data: null, error: error.message }) },
    )
    return () => { alive = false }
  }, [api, id])
  return state
}
