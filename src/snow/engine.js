// Yangi yil qori: butun ekran ustida bitta canvas (qor zarralari) va kartalar tepasida to'planadigan qor qatlamlari.
// Qatlamlar alohida kichik canvas bo'lib, sahifa bilan birga skroll bo'ladi — shuning uchun kartadan orqada qolmaydi.
// Hech narsa sichqoncha/teginishni to'smaydi. Imtihon va oynalar (z >= 90) qordan yuqorida turadi, laboratoriyada to'xtaydi.

const BOXES = '.card-panel, .hero-panel, .snow-box, header, aside, nav'
const LAB = '.lab-root, .bl' // laboratoriyada qor yog'maydi, kartalardagi qor esa joyida turadi
const EXAM = '[role=timer]' // ochiq imtihon butun sahifani yopadi: qor to'liq to'xtaydi
const STEP = 4 // qor sirtidagi nuqtalar orasi, px
const TOP = 26 // qatlam canvasining karta chegarasidan yuqoridagi joyi
const MAX_CAPS = 16
const FILL_MS = 20000 // yangi kartada qor shuncha vaqtda to'planadi
const SINCE = 'snow-since'
// Sahifa almashsa ham qor joyida qoladi: har karta qatlami (to'plangani va tozalangan joylari) shu yerda eslab qolinadi.
const memory = new Map()
// Qor qachondan beri yog'ayotgani: birinchi marta ochilgan sahifada ham shunga yarasha qor bo'ladi.
function snowLevel() {
  try {
    let since = Number(sessionStorage.getItem(SINCE))
    if (!since) { since = Date.now(); sessionStorage.setItem(SINCE, since) }
    return Math.min(1, (Date.now() - since) / FILL_MS)
  } catch { return 0 }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (t) => t * t * (3 - 2 * t)
const rand = (a, b) => a + Math.random() * (b - a)

// Silliq bir o'lchamli shovqin: qor sirti va shamol tasodifiy, lekin tekis o'zgaradi.
function noise(x, seed) {
  const i = Math.floor(x)
  const f = smooth(x - i)
  const hash = (n) => { const s = Math.sin((n + seed) * 127.1) * 43758.5453; return s - Math.floor(s) }
  return hash(i) * (1 - f) + hash(i + 1) * f
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  return canvas
}

// Yumshoq parcha: uzoqdagi va fokusdan tashqaridagi qor.
function softSprite(dark, blur) {
  const canvas = makeCanvas(64, 64)
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 31)
  const rgb = dark ? '236,245,255' : '142,176,216'
  g.addColorStop(0, `rgba(${dark ? '255,255,255' : '176,203,234'},${blur ? 0.75 : 1})`)
  g.addColorStop(blur ? 0.3 : 0.55, `rgba(${rgb},${blur ? 0.45 : 0.9})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return canvas
}

// Olti qirrali kristall: har safar shoxlari boshqacha chiqadi.
function crystalSprite(dark) {
  const canvas = makeCanvas(96, 96)
  const ctx = canvas.getContext('2d')
  ctx.translate(48, 48)
  ctx.lineCap = 'round'
  ctx.strokeStyle = dark ? 'rgba(240,248,255,.95)' : 'rgba(112,154,204,.95)'
  ctx.shadowColor = dark ? 'rgba(180,215,255,.9)' : 'rgba(120,165,215,.45)'
  ctx.shadowBlur = 5
  const branches = Array.from({ length: 3 }, (_, i) => ({ at: 13 + i * 9 + rand(-2, 2), len: rand(7, 13) * (1 - i * 0.16) }))
  const plate = rand(5, 9)
  for (let arm = 0; arm < 6; arm += 1) {
    ctx.save()
    ctx.rotate((arm * Math.PI) / 3)
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -41); ctx.stroke()
    ctx.lineWidth = 2.2
    for (const { at, len } of branches) {
      ctx.beginPath()
      ctx.moveTo(-len * 0.72, -at - len * 0.62); ctx.lineTo(0, -at); ctx.lineTo(len * 0.72, -at - len * 0.62)
      ctx.stroke()
    }
    ctx.beginPath(); ctx.moveTo(0, -plate); ctx.lineTo(plate * 0.866, -plate / 2); ctx.stroke()
    ctx.restore()
  }
  return canvas
}

class Cap {
  constructor(el, fixed, key) {
    this.key = key
    this.saved = memory.get(key)
    this.level = snowLevel()
    this.el = el
    this.fixed = fixed
    this.seed = Math.random() * 1000
    this.canvas = document.createElement('canvas')
    this.canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;will-change:transform'
    this.width = 0
    this.dirty = true
    this.drawnAt = 0
  }

  resize(width, radius, dpr) {
    if (Math.abs(width - this.width) < 1 && radius === this.radius && dpr === this.dpr) return
    const old = this.h || this.saved?.h
    const oldKeep = this.keep || this.saved?.keep
    this.width = width
    this.radius = radius
    this.dpr = dpr
    const n = Math.ceil(width / STEP) + 1
    this.h = new Float32Array(n)
    this.limit = new Float32Array(n)
    this.keep = new Float32Array(n).fill(1) // 0 — o'quvchi tozalagan joy, u yerga qor qayta yig'ilmaydi
    this.base = new Float32Array(n)
    this.droop = new Float32Array(n)
    const peak = clamp(width / 42, 7, 14)
    for (let i = 0; i < n; i += 1) {
      const x = Math.min(i * STEP, width)
      const edge = Math.min(x, width - x)
      // Yumaloq burchak: qor egri chiziqqa yotadi, juda tik joyda turmaydi.
      this.base[i] = edge < radius ? radius - Math.sqrt(Math.max(0, radius ** 2 - (radius - edge) ** 2)) : 0
      const from = radius * 0.2
      const shoulder = Math.sqrt(smooth(clamp((edge - from) / (radius * 0.9 + 10), 0, 1)))
      this.limit[i] = peak * shoulder * (0.5 + 0.55 * noise(x / 74, this.seed) + 0.22 * noise(x / 19, this.seed + 7))
      this.droop[i] = 1 + 3.6 * noise(x / 23, this.seed + 31) * noise(x / 61, this.seed + 53)
      const at = old ? Math.min(old.length - 1, Math.round((i / n) * old.length)) : 0
      if (oldKeep) { this.keep[i] = oldKeep[at]; this.limit[i] *= this.keep[i] }
      this.h[i] = old ? Math.min(this.limit[i], old[at]) : this.limit[i] * this.level
    }
    this.canvas.width = Math.ceil(width * dpr)
    this.canvas.height = Math.ceil((TOP + radius + 10) * dpr)
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${TOP + radius + 10}px`
    this.dirty = true
  }

  surface(x) { const i = clamp(Math.round(x / STEP), 0, this.h.length - 1); return this.base[i] - this.h[i] }

  // x atrofiga bir hovuch qor qo'shadi (manfiy bo'lsa — olib tashlaydi).
  add(x, amount, spread) {
    const mid = x / STEP
    const r = spread / STEP
    for (let i = Math.max(0, Math.floor(mid - r * 2)); i <= Math.min(this.h.length - 1, mid + r * 2); i += 1) {
      const next = clamp(this.h[i] + amount * Math.exp(-(((i - mid) / r) ** 2)), 0, this.limit[i])
      if (Math.abs(next - this.h[i]) > 0.05) this.dirty = true
      this.h[i] = next
    }
  }

  // Barmoq tekkan joy butunlay tozalanadi va tozaligicha qoladi. Qor bo'lgan bo'lsa true.
  sweep(x, radius) {
    let touched = false
    for (let i = 0; i < this.h.length; i += 1) {
      const d = Math.abs(i * STEP - x)
      if (d > radius * 1.5) continue
      const left = smooth(clamp((d - radius) / (radius * 0.5), 0, 1))
      if (left >= this.keep[i]) continue
      this.limit[i] *= left / this.keep[i]
      this.keep[i] = left
      if (this.h[i] > this.limit[i]) { touched ||= this.h[i] > 1; this.h[i] = this.limit[i] }
      this.dirty = true
    }
    return touched
  }

  save() { if (this.h) memory.set(this.key, { h: this.h, keep: this.keep }) }

  grow(dt) {
    // To'lib bo'lgan qatlam qayta chizilmaydi: telefon shu yerda qotardi.
    if (this.full) return
    this.checkAt = (this.checkAt || 0) + dt
    if (this.checkAt > 1) {
      this.checkAt = 0
      let sum = 0, max = 0
      for (let i = 0; i < this.h.length; i += 1) { sum += this.h[i]; max += this.limit[i] }
      if (sum >= max * 0.9) { this.full = true; return }
    }
    const drops = this.width * dt * 0.05
    for (let n = Math.floor(drops) + (Math.random() < drops % 1 ? 1 : 0); n > 0; n -= 1) this.add(rand(0, this.width), rand(0.25, 0.8), rand(8, 26))
  }

  melt(dt) {
    let left = 0
    for (let i = 0; i < this.h.length; i += 1) { this.h[i] = Math.max(0, this.h[i] - dt * (5 + this.h[i] * 1.4)); left = Math.max(left, this.h[i]) }
    this.dirty = true
    return left
  }

  draw(dark) {
    const { canvas, dpr, h, base, droop } = this
    const ctx = canvas.getContext('2d')
    this.dirty = false
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, this.width, TOP + this.radius + 10)
    let from = 0
    let to = h.length - 1
    while (from < to && h[from] < 0.35) from += 1
    while (to > from && h[to] < 0.35) to -= 1
    if (to - from < 3) return
    const px = (i) => Math.min(i * STEP, this.width)
    const topY = (i) => TOP + base[i] - h[i]
    const lowY = (i) => TOP + base[i] + droop[i] * Math.min(1, h[i] / 5)
    const trace = (y, start, end, dir) => {
      for (let i = start; i !== end; i += dir) ctx.quadraticCurveTo(px(i), y(i), (px(i) + px(i + dir)) / 2, (y(i) + y(i + dir)) / 2)
    }
    ctx.beginPath()
    ctx.moveTo(px(from), lowY(from))
    trace(topY, from, to, 1)
    ctx.lineTo(px(to), lowY(to))
    trace(lowY, to, from, -1)
    ctx.closePath()
    const fill = ctx.createLinearGradient(0, TOP - 14, 0, TOP + 7)
    if (dark) { fill.addColorStop(0, '#ffffff'); fill.addColorStop(0.55, '#e3eefb'); fill.addColorStop(1, '#a5c0e0') }
    else { fill.addColorStop(0, '#ffffff'); fill.addColorStop(0.55, '#f1f7fe'); fill.addColorStop(1, '#c3d9f0') }
    ctx.save()
    ctx.shadowColor = dark ? 'rgba(0,0,0,.55)' : 'rgba(70,112,165,.42)'
    ctx.shadowBlur = 5 * dpr
    ctx.shadowOffsetY = 1.5 * dpr
    ctx.fillStyle = fill
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.clip()
    // Ichki soya va yaltiroq donachalar: tekis oq bo'yoq emas, donador qor ko'rinadi.
    for (let i = from; i < to; i += 1) {
      const s = noise(i * 5.3, this.seed + 91)
      if (s > 0.7) {
        ctx.fillStyle = dark ? 'rgba(120,155,200,.28)' : 'rgba(135,170,212,.3)'
        ctx.beginPath(); ctx.ellipse(px(i), topY(i) + h[i] * (0.2 + 0.75 * noise(i * 9.7, this.seed + 17)), 1 + s * 1.6, 0.8, 0, 0, 7); ctx.fill()
      } else if (s < 0.2) {
        ctx.fillStyle = '#fff'
        ctx.beginPath(); ctx.arc(px(i), topY(i) + h[i] * (0.3 + s * 2.4), 0.9, 0, 7); ctx.fill()
      }
    }
    ctx.restore()
    if (!dark) {
      ctx.beginPath(); ctx.moveTo(px(from), topY(from)); trace(topY, from, to, 1)
      ctx.strokeStyle = 'rgba(134,170,212,.6)'; ctx.lineWidth = 0.8; ctx.stroke()
    }
  }
}

export function startSnow({ zIndex = 60 } = {}) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.dataset.snow = 'sky'
  canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${zIndex}`
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const layers = {}
  for (const kind of ['page', 'fixed']) {
    const layer = document.createElement('div')
    layer.setAttribute('aria-hidden', 'true')
    layer.className = 'no-print'
    // page: yopishib turadigan kartalar (z-20) va pastki menyu (z-30) ostida; fixed: yon menyu va pastki menyuning o'z qori.
    layer.style.cssText = `position:${kind === 'page' ? 'absolute' : 'fixed'};left:0;top:0;width:0;height:0;pointer-events:none;z-index:${kind === 'page' ? 15 : zIndex - 1}`
    layers[kind] = layer
  }
  document.body.appendChild(layers.fixed)

  let W = 0, H = 0, dpr = 1, dark = null, soft, bokeh, crystals = []
  const phone = window.matchMedia('(pointer: coarse)').matches
  let half = false, rescan = false, exam = false
  let root = null, raf = 0, settledAt = 0, last = performance.now(), time = 0, scanAt = 0, stopping = 0, paused = false, slow = 0, density = calm ? 0.35 : phone ? 0.7 : 1
  const flakes = []
  const puffs = []
  const caps = new Map()
  const pointer = { x: -999, y: -999, vx: 0 }

  const resize = () => {
    W = window.innerWidth
    H = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, phone || W < 700 ? 1.25 : 1.5)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
  }
  const paint = () => {
    const now = document.documentElement.classList.contains('dark')
    if (now === dark) return
    dark = now
    soft = softSprite(dark, false)
    bokeh = softSprite(dark, true)
    crystals = Array.from({ length: 5 }, () => crystalSprite(dark))
    for (const cap of caps.values()) cap.dirty = true
  }

  // Uch qatlam: uzoq (mayda, sekin), o'rta va yaqin (kristallar hamda fokusdan chiqqan yiriklari).
  const spawn = (flake, first) => {
    const kind = Math.random()
    flake.kind = kind < 0.56 ? 'far' : kind < 0.86 ? 'mid' : kind < 0.965 ? 'crystal' : 'bokeh'
    flake.size = { far: rand(2.2, 4), mid: rand(4.2, 7.5), crystal: rand(11, 21), bokeh: rand(13, 24) }[flake.kind]
    flake.fall = { far: rand(20, 34), mid: rand(38, 60), crystal: rand(34, 52), bokeh: rand(74, 105) }[flake.kind]
    flake.alpha = { far: rand(0.45, 0.8), mid: rand(0.7, 1), crystal: rand(0.75, 1), bokeh: rand(0.22, 0.38) }[flake.kind]
    flake.wind = { far: 0.45, mid: 0.8, crystal: 0.95, bokeh: 1.5 }[flake.kind]
    flake.x = rand(-80, W + 80)
    flake.y = first ? rand(-H, 0) : rand(-60, -12)
    flake.phase = rand(0, 7)
    flake.sway = rand(0.5, 1.3)
    flake.spin = rand(-0.9, 0.9)
    flake.angle = rand(0, 7)
    flake.sprite = Math.floor(rand(0, 5))
    return flake
  }

  const clipped = (el) => {
    for (let node = el.parentElement; node && node !== root; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.position === 'fixed' || style.overflowY !== 'visible') return true
    }
    return false
  }

  const drop = (el, cap) => { if (!stopping) cap.save(); cap.canvas.remove(); caps.delete(el) }
  // Karta sahifa manzili va sarlavhasi bilan taniladi; yon menyu, sarlavha va pastki menyu hamma sahifada bitta.
  const keyOf = (el, seen) => {
    const tag = el.tagName.toLowerCase()
    const shared = ['header', 'aside', 'nav'].includes(tag)
    const name = shared ? tag : `${location.pathname}|${(el.querySelector('h1,h2,h3,b')?.textContent || '').trim().slice(0, 40)}`
    const n = seen.get(name) || 0
    seen.set(name, n + 1)
    return `${name}|${n}`
  }
  // Sahifa almashganda yangi kartalar kutib o'tirmasdan, darhol qor bilan chiqadi.
  const observer = new MutationObserver(() => { rescan = true })
  observer.observe(document.getElementById('root') || document.body, { childList: true, subtree: true })

  const scan = () => {
    paint()
    exam = Boolean(document.querySelector(EXAM))
    paused = exam || Boolean(document.querySelector(LAB))
    const nextRoot = document.querySelector('[data-snow-root]')
    if (nextRoot !== root) {
      root = nextRoot
      for (const [el, cap] of caps) drop(el, cap)
      layers.page.remove()
      if (root) root.appendChild(layers.page)
    }
    if (!root || stopping || exam) return
    const seen = new Map()
    for (const el of root.querySelectorAll(BOXES)) {
      const key = keyOf(el, seen)
      if (caps.size >= MAX_CAPS) {
        // Ekrandan uzoqlashgan kartalar qatlamini bo'shatamiz.
        for (const [old, cap] of caps) if (cap.away) drop(old, cap)
        if (caps.size >= MAX_CAPS) break
      }
      if (caps.has(el) || el.closest(LAB)) continue
      const rect = el.getBoundingClientRect()
      if (rect.width < 130 || rect.height < 44 || rect.top < 3 || rect.top > H + 60) continue
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const style = getComputedStyle(el)
      if ((style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none') || clipped(el)) continue
      const cap = new Cap(el, style.position === 'fixed' || style.position === 'sticky', key)
      cap.radiusOf = Math.min(parseFloat(style.borderTopLeftRadius) || 0, 34)
      layers[cap.fixed ? 'fixed' : 'page'].appendChild(cap.canvas)
      caps.set(el, cap)
    }
  }

  const place = () => {
    const origin = root?.getBoundingClientRect()
    for (const [el, cap] of caps) {
      // Eski sahifaning qori havoda osilib qolmasin.
      if (!el.isConnected) { drop(el, cap); continue }
      const rect = el.getBoundingClientRect()
      cap.away = !rect.width || rect.bottom < -300 || rect.top > H + 300
      cap.left = rect.left
      cap.top = rect.top
      if (cap.away || !origin) continue
      cap.resize(rect.width, cap.radiusOf, dpr)
      const x = cap.fixed ? rect.left : rect.left - origin.left + root.scrollLeft
      const y = (cap.fixed ? rect.top : rect.top - origin.top + root.scrollTop) - TOP
      if (x !== cap.x || y !== cap.y) { cap.x = x; cap.y = y; cap.canvas.style.transform = `translate(${x}px,${y}px)` }
    }
  }

  const burst = (x, y, count) => {
    for (let i = 0; i < count && puffs.length < 140; i += 1) puffs.push({ x: x + rand(-26, 26), y: y + rand(-5, 3), vx: rand(-75, 75), vy: rand(-95, -10), size: rand(1.8, 5), life: rand(0.6, 1.3), age: 0 })
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    if (now - last < (half ? 30 : 12)) return // 90/120 Hz ekranda ortiqcha kadr chizilmaydi
    const raw = (now - last) / 1000
    last = now
    const dt = Math.min(raw, 0.05)
    time += dt
    // Qurilma ulgurmasa, qor siyraklashadi (qaytib ko'paymaydi).
    if (raw < 0.2) slow = slow * 0.96 + raw * 0.04
    if (!half && slow > 0.027) { if (density > 0.35) density -= 0.12; else half = true; slow = 0.016 }
    if (now - scanAt > (rescan ? 60 : 450)) { rescan = false; scanAt = now; scan() }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (paused && !stopping) {
      // Eski sahifaning qori osilib qolmasin; 3D sahna sekinlashmasligi uchun sekundiga 4 marta kifoya.
      if (now - settledAt > 250) {
        settledAt = now
        place()
        if (!exam) for (const cap of caps.values()) if (cap.h && cap.dirty && !cap.away) cap.draw(dark)
      }
      return
    }
    place()

    const goal = stopping ? 0 : Math.round(clamp((W * H) / 4300, 80, 300) * density)
    while (flakes.length < goal) flakes.push(spawn({}, true))
    const gust = calm ? 6 : 14 * Math.sin(time * 0.21) + 34 * (noise(time * 0.33, 3) - 0.45)
    pointer.vx *= 0.93
    const fade = stopping ? clamp(1 - (now - stopping) / 1500, 0, 1) : 1

    for (let i = flakes.length - 1; i >= 0; i -= 1) {
      const f = flakes[i]
      const previous = f.y
      const near = Math.max(0, 1 - Math.hypot(f.x - pointer.x, f.y - pointer.y) / 150)
      f.phase += dt * f.sway
      f.x += (gust * f.wind + Math.sin(f.phase * 1.7) * 13 * f.wind + pointer.vx * near) * dt
      f.y += f.fall * (1 + 0.16 * Math.sin(f.phase * 2.3)) * (stopping ? 1.7 : 1) * dt
      f.angle += f.spin * dt
      let done = f.y > H + 24
      if (!done && f.kind !== 'far' && f.kind !== 'bokeh') {
        for (const cap of caps.values()) {
          if (cap.away || !cap.h || f.x < cap.left + 6 || f.x > cap.left + cap.width - 6) continue
          const y = cap.top + cap.surface(f.x - cap.left)
          if (previous <= y && f.y >= y - 1) { cap.add(f.x - cap.left, f.kind === 'crystal' ? 1.5 : 0.9, 9); done = true; break }
        }
      }
      if (done) {
        if (stopping || flakes.length > goal) { flakes.splice(i, 1); continue }
        spawn(f, false)
      }
      if (f.x < -100) f.x = W + 90
      else if (f.x > W + 100) f.x = -90
      const alpha = f.alpha * fade
      if (f.kind === 'crystal') {
        // Havoda aylanayotgan yassi kristall: eni torayib-kengayadi va yorug'lik tushganda yaltiraydi.
        const turn = Math.cos(f.phase * 1.4)
        const cos = Math.cos(f.angle), sin = Math.sin(f.angle), k = (f.size / 96) * dpr
        const sx = k * (0.35 + 0.65 * Math.abs(turn))
        ctx.setTransform(cos * sx, sin * sx, -sin * k, cos * k, f.x * dpr, f.y * dpr)
        ctx.globalAlpha = alpha * (0.6 + 0.4 * Math.abs(turn))
        ctx.drawImage(crystals[f.sprite], -48, -48)
        ctx.setTransform(1, 0, 0, 1, 0, 0)
      } else {
        const s = f.size * dpr
        ctx.globalAlpha = alpha
        ctx.drawImage(f.kind === 'bokeh' ? bokeh : soft, f.x * dpr - s / 2, f.y * dpr - s / 2, s, s)
      }
    }

    for (let i = puffs.length - 1; i >= 0; i -= 1) {
      const p = puffs[i]
      p.age += dt
      if (p.age > p.life) { puffs.splice(i, 1); continue }
      p.vx *= 0.97
      p.vy += 210 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.globalAlpha = (1 - p.age / p.life) * 0.95
      const s = p.size * dpr
      ctx.drawImage(soft, p.x * dpr - s / 2, p.y * dpr - s / 2, s, s)
    }
    ctx.globalAlpha = 1

    let thickest = 0
    for (const cap of caps.values()) {
      if (!cap.h) continue
      if (stopping) thickest = Math.max(thickest, cap.melt(dt))
      else if (!cap.away) cap.grow(dt)
      if (cap.dirty && !cap.away && now - cap.drawnAt > (stopping ? 30 : 110)) { cap.drawnAt = now; cap.draw(dark) }
    }
    if (stopping && now - stopping > 1500 && thickest <= 0) destroy()
  }

  const onMove = (event) => {
    if (event.pointerType === 'mouse') pointer.vx = clamp(pointer.vx + (event.clientX - pointer.x) * 2.2, -260, 260)
    pointer.x = event.clientX
    pointer.y = event.clientY
  }
  // Faqat qorning o'ziga tegilsa (bosib yoki surib) tozalanadi; kartaning boshqa joyini bosish qorga ta'sir qilmaydi.
  const wipe = (event) => {
    if (stopping || exam) return
    for (const cap of caps.values()) {
      if (cap.away || !cap.h) continue
      const x = event.clientX - cap.left
      if (x < -10 || x > cap.width + 10 || event.clientY < cap.top - TOP || event.clientY > cap.top + 12) continue
      if (cap.sweep(x, phone ? 30 : 24) && !paused) burst(event.clientX, cap.top + cap.surface(x), 14)
      cap.save()
      return
    }
  }
  const onDown = (event) => { onMove(event); wipe(event) }
  const onDrag = (event) => { onMove(event); if (event.buttons) wipe(event) }
  function destroy() {
    cancelAnimationFrame(raf)
    observer.disconnect()
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', onDrag)
    window.removeEventListener('pointerdown', onDown)
    canvas.remove()
    layers.page.remove()
    layers.fixed.remove()
    caps.clear()
  }

  resize()
  paint()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onDrag, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  raf = requestAnimationFrame(frame)
  return {
    // Birdan yo'qolmaydi: havodagi qor tushib bo'ladi, kartalardagisi eriydi.
    stop: () => {
      if (stopping) return
      stopping = performance.now()
      // O'zi o'chirsa hammasi eriydi, keyingi safar qor yangidan yig'iladi.
      memory.clear()
      try { sessionStorage.removeItem(SINCE) } catch { /* xotira yopiq */ }
    },
    destroy,
  }
}
