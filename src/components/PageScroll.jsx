import { useLayoutEffect, useRef } from 'react'

const STORE = 'ca:scroll'
const readPositions = () => { try { return new Map(JSON.parse(sessionStorage.getItem(STORE))) } catch { return new Map() } }
const positions = readPositions()
let booted = false

// Sahifa yangilansa yoki tashqi havolaga ketilsa, joyni brauzerning o'zi tiklaydi.
window.addEventListener('pagehide', () => {
  window.history.scrollRestoration = 'auto'
  try { sessionStorage.setItem(STORE, JSON.stringify([...positions].slice(-50))) } catch { /* xotira yopiq */ }
})

// Dars serverdan kelguncha sahifa qisqa bo'ladi: yetarli uzayguncha yoki o'quvchi o'zi aylantirguncha qayta urinadi.
function restore(top) {
  const until = performance.now() + 1500
  let frame = 0
  const stop = () => {
    cancelAnimationFrame(frame)
    for (const type of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(type, stop)
  }
  const step = () => {
    window.scrollTo({ top, behavior: 'instant' })
    if (Math.abs(window.scrollY - top) > 2 && performance.now() < until) frame = requestAnimationFrame(step)
    else stop()
  }
  for (const type of ['wheel', 'touchstart', 'keydown']) window.addEventListener(type, stop, { passive: true })
  step()
  return stop
}

// Yangi sahifa tepadan ochiladi, «orqaga» bosilganda eski joyi tiklanadi. Brauzerning o'zi buni eski sahifa hali
// so'nayotganda qilib qo'yardi, shuning uchun joy shu yerda eslab qolinadi. `location` — aynan shu sahifaniki.
export function PageScroll({ location, navigation }) {
  const { key } = location
  const opened = useRef(false)
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual'
    let stop
    if (navigation === 'POP') {
      if (booted && positions.has(key)) stop = restore(positions.get(key))
    } else if (!opened.current) window.scrollTo({ top: 0, behavior: 'instant' })
    opened.current = true
    booted = true
    return () => { stop?.(); positions.delete(key); positions.set(key, window.scrollY) }
  }, [key, navigation])
  return null
}
