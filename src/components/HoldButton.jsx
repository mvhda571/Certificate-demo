import { useRef, useState } from 'react'

const HOLD_MS = 900

// Qaytarib bo'lmaydigan amal: bosib turilsa to'ladi va bajariladi, erta qo'yilsa bo'shab, hech narsa bo'lmaydi.
// Klaviatura va ekran o'quvchida (click, detail 0) oddiy tugma: bu tugma doim tasdiq oynasining ichida turadi.
export function HoldButton({ onConfirm, hint, className = '', children, ...props }) {
  const timer = useRef(null)
  const [holding, setHolding] = useState(false)
  const [missed, setMissed] = useState(false)
  const start = event => {
    if (event.button) return
    setHolding(true); setMissed(false)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { timer.current = null; setHolding(false); onConfirm() }, HOLD_MS)
  }
  const stop = () => {
    if (!timer.current) return
    clearTimeout(timer.current); timer.current = null
    setHolding(false); setMissed(true)
  }
  return <button type="button" {...props} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={event => event.preventDefault()} onClick={event => { if (event.detail === 0) onConfirm() }} className={`hold ${holding ? 'is-holding' : ''} ${className}`}>
    <span aria-hidden="true" className="hold-fill" style={{ transitionDuration: `${holding ? HOLD_MS : 200}ms` }}/><span className="relative" aria-live="polite">{holding || missed ? hint : children}</span>
  </button>
}
