// Kirish animatsiyasi vaqtlari (ms). Server darhol javob bersa ham yig'indi 900 dan oshmaydi:
// nuqtalar 260 + ptichka 260 + doira 230 + ochilish 110 = 860; xatoda 260 + 400.
export const GATHER_MS = 260
export const CHECK_MS = 260
export const SHAKE_MS = 400
const COVER_MS = 230
const REVEAL_MS = 110
// Halqa o'lchami (px)
export const RING = 72

export const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })

/** Yashil doira (x, y) dan butun ekranga kengayadi, `open` keyingi sahifani uning ostida ochadi, keyin doira so'nadi. */
export async function greenReveal(x, y, open) {
  if (!Element.prototype.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return open()
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const disc = document.createElement('div')
  disc.setAttribute('aria-hidden', 'true')
  // Sahifa almashsa ham qoladi, shuning uchun React daraxtidan tashqarida.
  Object.assign(disc.style, { position: 'fixed', left: `${x - RING / 2}px`, top: `${y - RING / 2}px`, width: `${RING}px`, height: `${RING}px`, borderRadius: '50%', background: '#10b981', zIndex: 3000, pointerEvents: 'none' })
  document.body.append(disc)
  disc.animate([{ transform: 'scale(.9)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `scale(${(2 * far) / RING + 0.2})`, opacity: 1 }], { duration: COVER_MS, easing: 'ease-in', fill: 'forwards' })
  // `finished` emas, taymer: yashirin tabda animatsiya to'xtab qolsa ham o'quvchi ichkariga kiradi.
  await wait(COVER_MS)
  open()
  disc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: REVEAL_MS, fill: 'forwards' })
  setTimeout(() => disc.remove(), REVEAL_MS)
}
