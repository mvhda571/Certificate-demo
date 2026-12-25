// Kimyo laboratoriyasining 3D sahnasi (three.js). O'yin mantig'i (vazifalar, xatolar, saqlash) sahifada;
// bu yer faqat ko'rinish, barmoq bilan boshqarish va vaqt bo'yicha boradigan kimyo (engine.js) bilan shug'ullanadi.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { colorOf, flameTest, hazardOf, makeState, phOf, pour, react, sparkTest } from './engine.js'
import { Bubbles, Debris, Flame, foamMaterial, LabAudio, Pool, Puffs, shardGeometry, ThickFoam } from './fx.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
const PI = Math.PI
export const MAX_BOTTLES = 6
const BPOS = [V(-1.3, 0, 0.6), V(1.25, 0, 0.6), V(1.6, 0, -0.4), V(-1.15, 0, -0.45), V(2.05, 0, 0.45), V(-2.1, 0, 0.35)]
const BURNER_HOME = V(-1.9, 0, -0.85)
const LIFT = 0.66
const ROOM = 22

// Telefon va planshet: shisha arzonroq shader bilan chiziladi (lak qatlami yo'q, ikki tomon bitta o'tishda), aniqlik esa saqlanadi.
const PHONE = Boolean(globalThis.matchMedia?.('(pointer: coarse)').matches)
const MAX_RATIO = PHONE ? 1.5 : 2
const MIN_RATIO = 1.25 // bundan past aniqlikda yozuv va shishalar xira ko'rinadi
const lighten = (root) => root.traverse((o) => { for (const m of [o.material].flat()) if (m?.transparent && !m.forceSinglePass) { m.forceSinglePass = true; if (m.clearcoat) m.clearcoat = 0; m.needsUpdate = true } })
const GLASS = { color: 0xeef7ff, transparent: true, opacity: 0.15, roughness: 0.03, metalness: 0, envMapIntensity: 0.8, depthWrite: false }
// Telefonda oddiy material: lak qatlamisiz, faqat old tomoni (kadr vaqtining uchdan biri shishaga ketardi).
const glass = PHONE ? new THREE.MeshStandardMaterial({ ...GLASS, opacity: 0.2, envMapIntensity: 1.1 }) : new THREE.MeshPhysicalMaterial({ ...GLASS, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide })
const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...(o || {}) })
const liqM = (c, o) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.08, envMapIntensity: 0.55, depthWrite: false, side: THREE.DoubleSide })
// Tekis tub alohida nuqtalar bilan bo'linadi, aks holda yorug'lik tubida uchburchak dog'lar hosil qiladi.
const LG = (pts) => { const [a, b] = pts; const q = a[0] === 0 && b[0] > 0.1 && Math.abs(a[1] - b[1]) < 0.012 ? [a, [b[0] * 0.5, a[1]], [b[0] * 0.93, a[1] + (b[1] - a[1]) * 0.5], ...pts.slice(1)] : pts; return new THREE.LatheGeometry(q.map((p) => new THREE.Vector2(p[0], p[1])), 44) }
// Rangsiz eritma shaffof, rangli eritma quyuq ko'rinadi.
const bottleAlpha = (c) => { const x = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return 0.3 + 0.55 * Math.min(1, (Math.max(...x) - Math.min(...x)) / 90) }
const gl = (m, o) => { m.renderOrder = o; return m }
const hitM = new THREE.MeshBasicMaterial({ visible: false })
const arc = (r, y0) => { const p = []; for (let a = 0; a <= 8; a++) { const t = -PI / 2 + a / 8 * PI / 2; p.push([r * Math.cos(t), y0 + r + r * Math.sin(t)]) } return p }
const fr = (y) => (y < 0.12 ? 0.57 : y < 0.85 ? 0.57 - 0.38 * (y - 0.12) / 0.73 : 0.17)

// Kumush ko'zgu uchun matcap: yorug' va qorong'i yo'llar shishani haqiqiy ko'zgudek ko'rsatadi.
let mirrorTexture
function mirrorTex() {
  if (mirrorTexture) return mirrorTexture
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 256, 0)
  for (const [k, v] of [[0, '#3b434b'], [0.12, '#8d979f'], [0.22, '#f8fafb'], [0.32, '#ffffff'], [0.4, '#aab4bb'], [0.5, '#5d6870'], [0.62, '#98a3aa'], [0.74, '#e9eef1'], [0.82, '#c3ccd2'], [0.92, '#59636b'], [1, '#2c333a']]) g.addColorStop(k, v)
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); mirrorTexture = new THREE.CanvasTexture(c); mirrorTexture.colorSpace = THREE.SRGBColorSpace
  return mirrorTexture
}

let shadowTexture
function shadowTex() {
  if (shadowTexture) return shadowTexture
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(4,8,16,.62)'); g.addColorStop(1, 'rgba(4,8,16,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64)
  shadowTexture = new THREE.CanvasTexture(c)
  return shadowTexture
}
const shadow = (parent, x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(x, 0.003, z); parent.add(m); return m }

// inner/outer — idishning shu balandlikdagi ichki va tashqi radiusi: pufak, ko'pik va cho'kmalar shishadan chiqib ketmasligi uchun.
function vesselDef(type) {
  if (type === 'kolba') return { name: 'Kolba', base: 0, minL: 0.1, fullL: 1.02, maxL: 1.33, mouth: 1.38, label: 1.55, surfR: (L) => fr(L) * 0.9, inner: 0.5, ring: 1.9,
    at: (y) => (y < 0.1 ? 0.53 : fr(y) * (y > 0.85 ? 0.88 : 0.94)), out: (y) => (y > 1.36 ? 0.2 : fr(y) + 0.03),
    glass: [[0, 0], [0.55, 0], [0.6, 0.04], [0.6, 0.12], [0.2, 0.85], [0.16, 0.95], [0.16, 1.35], [0.2, 1.38]],
    prof: (L) => { const p = [[0, 0.02], [0.3, 0.02], [0.52, 0.021], [0.552, 0.04], [0.565, 0.1]]; if (L > 0.12) { if (L <= 0.85) p.push([fr(L) * 0.96, L]); else p.push([fr(0.85) * 0.96, 0.85], [0.15, L]) } return p } }
  if (type === 'probirka') { const r = 0.15 * 0.9; return { name: 'Probirka', base: 0.3, minL: 0.16, fullL: 1.08, maxL: 1.27, mouth: 1.3, label: 1.52, surfR: () => r * 0.95, inner: r * 0.8, ring: 0.9, tube: true,
    at: (y) => (y < r ? Math.sqrt(Math.max(0.0004, r * r - (r - y) ** 2)) : r) * 0.95, out: () => 0.165,
    glass: arc(0.15, 0).concat([[0.15, 1.3], [0.177, 1.32]]), prof: (L) => arc(r, 0.012).concat([[r, Math.max(L, r + 0.02)]]) } }
  if (type === 'kosacha') { const R = (y) => 0.2 + Math.min(1, Math.max(0, y) / 0.3) * 0.27; return { name: 'Chinni kosacha', base: 0, minL: 0.05, fullL: 0.27, maxL: 0.29, mouth: 0.31, label: 0.75, surfR: (L) => R(L) * 0.96, inner: 0.3, ring: 1.5, china: true,
    at: (y) => R(y) * 0.96, out: (y) => R(y) + 0.05,
    glass: [[0, 0], [0.22, 0], [0.24, 0.02], [0.51, 0.29], [0.53, 0.31], [0.5, 0.315], [0.47, 0.29], [0.2, 0.035], [0, 0.03]], prof: (L) => [[0, 0.035], [0.18, 0.035], [0.21, 0.05], [R(L), L]] } }
  return { name: 'Kimyoviy stakan', base: 0, minL: 0.06, fullL: 0.88, maxL: 0.94, mouth: 0.98, label: 1.12, surfR: () => 0.4, inner: 0.34, ring: 1.45,
    at: () => 0.405, out: () => 0.46,
    glass: [[0, 0], [0.42, 0], [0.44, 0.03], [0.44, 0.95], [0.47, 0.98]], prof: (L) => [[0, 0.02], [0.25, 0.02], [0.4, 0.021], [0.42, 0.05], [0.42, L * 0.5 + 0.03], [0.42, L]] }
}

// G'adir-budir ustun (shakardan ko'mir) va uyum (kul): balandligi keyin o'lcham bilan boshqariladi.
function roughColumn(cone) {
  const g = new THREE.CylinderGeometry(cone ? 0.16 : 0.94, 1, 1, 44, 26, false).translate(0, 0.5, 0); const p = g.attributes.position; const v = V(0, 0, 0)
  const f = (a, b, c) => Math.sin(a * 5.1 + b * 3.7) * Math.sin(b * 6.3 + c * 4.9) * Math.sin(c * 5.7 + a * 2.3)
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = Math.hypot(v.x, v.z); const n = 1 + f(v.x, v.y * 3, v.z) * (cone ? 0.1 : 0.07) + f(v.x * 2.7, v.y * 7, v.z * 2.7) * 0.03; const top = v.y > 0.985 ? (1 - d * d) * (cone ? 0.02 : 0.1) + f(v.x * 3, 1, v.z * 3) * 0.05 : 0; p.setXYZ(i, v.x * n, v.y + top, v.z * n) }
  g.computeVertexNormals(); return g
}

const FLAMES = { Na: '#ffb400', Li: '#ff1440', Sr: '#ff2a1a', Ba: '#9be04a', Cu: '#18e08a', Ca: '#ff6a2a', K: '#c08cff' }
const FLOW = { W: 1 }

export class LabScene {
  constructor({ canvas, stage, labels, catalog, onAction, onFired, onTick, onHint, onEvent }) {
    Object.assign(this, { canvas, stage, labelsEl: labels, catalog, onAction, onFired, onTick, onHint, onEvent })
    this.timeScale = 1; this.shake = 0; this.audio = new LabAudio()
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_RATIO))
    this.scene = new THREE.Scene()
    const pm = new THREE.PMREMGenerator(this.renderer); this.env = pm.fromScene(new RoomEnvironment(), 0.03).texture; this.scene.environment = this.env; this.scene.environmentIntensity = 0.55; pm.dispose()
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 60)
    this.ctl = new OrbitControls(this.cam, canvas)
    Object.assign(this.ctl, { enableDamping: true, enablePan: false, minDistance: 2, maxDistance: 9, maxPolarAngle: 1.38, minPolarAngle: 0.3 })
    this.parts = []; this.labelList = []; this.bottles = []
    this.stirE = 0; this.stirHold = false; this.pourHold = false; this.heating = false
    this.sel = null; this.drag = null; this.stirD = null; this.hint = null; this.t = 0
    this.buildRoom()
    this.bindPointer()
    this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(stage); this.resize()
    // Laboratoriya ekrandan chiqib ketsa chizilmaydi: telefon qizimaydi.
    this.onScreen = true; this.viewObserver = globalThis.IntersectionObserver ? new IntersectionObserver(([e]) => { this.onScreen = e.isIntersecting }) : null; this.viewObserver?.observe(stage)
    const [p, t] = this.viewOf(); this.cam.position.copy(p); this.ctl.target.copy(t)
    // Shader'lar oldindan tayyorlanadi: birinchi portlash yoki ko'pik paytida ekran qotib qolmasin.
    if (PHONE) { this.thick.lite = true; lighten(this.scene) }
    this.thick.prepare(); try { this.renderer.compileAsync(this.scene, this.cam).catch(() => {}) } catch { /* eski brauzer: birinchi kadrda tayyorlanadi */ }
    this.onLost = (e) => { e.preventDefault(); this.lost = true }; this.onRestored = () => { this.lost = false }
    canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onRestored)
    this.last = performance.now()
    this.frame = this.frame.bind(this)
    this.raf = requestAnimationFrame(this.frame)
  }

  buildRoom() {
    const s = this.scene
    s.add(new THREE.HemisphereLight(0xffffff, 0x55606f, 0.42 * PI))
    const sun = new THREE.DirectionalLight(0xfff6ea, 0.62 * PI); sun.position.set(3, 6, 4); s.add(sun)
    const fill = new THREE.DirectionalLight(0xc8d8ff, 0.3 * PI); fill.position.set(-4, 3, -2); s.add(fill)
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.12, 2.6), std(0x2f3a45, { roughness: 0.38, envMapIntensity: 0.7 })); top.position.set(0, -0.06, 0); s.add(top)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.3, 2.4), std(0x047857)); cab.position.set(0, -0.77, 0); s.add(cab)
    for (const x of [-2.1, -0.7, 0.7, 2.1]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.04), std(0x059669)); d.position.set(x, -0.8, 1.21); s.add(d)
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), std(0xdfe5f2, { metalness: 0.6, roughness: 0.3 })); h.position.set(x, -0.4, 1.25); s.add(h)
    }
    // Spirtovka: qizdirganda idish ostiga suriladi.
    const lamp = new THREE.Group(); lamp.position.copy(BURNER_HOME); s.add(lamp); this.lamp = lamp
    lamp.add(gl(new THREE.Mesh(LG([[0, 0], [0.34, 0], [0.38, 0.1], [0.36, 0.26], [0.18, 0.4], [0.1, 0.44]]), glass), 3))
    lamp.add(gl(new THREE.Mesh(LG([[0, 0.02], [0.33, 0.02], [0.36, 0.1], [0.355, 0.2], [0, 0.2]]), liqM('#cfe6ff', 0.5)), 1))
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 20), std(0xb8bfca, { metalness: 0.8, roughness: 0.3 })); collar.position.y = 0.47; lamp.add(collar)
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), std(0xf5efe2)); wick.position.y = 0.55; lamp.add(wick)
    this.flame = new Flame(lamp, 0.3, 0.52); this.flame.m.position.y = 0.58
    const lampHit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10), hitM); lampHit.position.y = 0.45; lampHit.userData.burner = 1; lamp.add(lampHit); this.lampHit = lampHit
    this.lampShadow = shadow(s, BURNER_HOME.x, BURNER_HOME.z, 1.1, 1.1)
    this.glow = new THREE.PointLight(0xffa040, 1.6, 2.2, 1); s.add(this.glow)
    this.flash = new THREE.PointLight(0xffd9a0, 0, 9, 1.2); this.flash.position.set(0, 1.1, 0.3); s.add(this.flash)
    // Qizdirish uchun uchoyoq (shtativ halqasi).
    const tri = new THREE.Group(); const metal = std(0x9aa3b5, { metalness: 0.7, roughness: 0.35 })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 8, 40), metal); ring.rotation.x = PI / 2; ring.position.y = LIFT - 0.01; tri.add(ring)
    for (let k = 0; k < 3; k++) { const a = k * 2.094; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, LIFT, 8), metal); leg.position.set(Math.cos(a) * 0.46, LIFT / 2, Math.sin(a) * 0.46); tri.add(leg) }
    tri.visible = false; s.add(tri); this.tripod = tri
    // Shisha tayoqcha (aralashtirganda ko'rinadi).
    this.rod = gl(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.05, depthWrite: false })), 4)
    this.rod.visible = false; s.add(this.rod)
    this.hintRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.9 }))
    this.hintRing.rotation.x = -PI / 2; this.hintRing.position.y = 0.02; this.hintRing.visible = false; s.add(this.hintRing)
    this.pieceG = new THREE.DodecahedronGeometry(0.045, 0); this.grainG = new THREE.IcosahedronGeometry(0.014, 0)
    this.dropG = new THREE.SphereGeometry(0.028, 12, 10); this.ringG = new THREE.RingGeometry(0.02, 0.034, 24)
    this.flk = new Pool(s, new THREE.IcosahedronGeometry(1, 0), std(0xffffff, { roughness: 0.85 }), 700, 2)
    this.crys = new Pool(s, new THREE.CylinderGeometry(1, 1, 0.12, 6), std(0xffffff, { metalness: 0.75, roughness: 0.25, envMapIntensity: 1.1 }), 420, 2)
    this.bubbles = new Bubbles(s); this.thick = new ThickFoam(s)
    this.ink = new Puffs(s, 130, { order: 1.5 }); this.smoke = new Puffs(s, 320, { order: 6 }); this.fire = new Puffs(s, 300, { add: true, order: 7 })
    this.shards = new Debris(s, shardGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xe6f3fb, transparent: true, opacity: 0.55, roughness: 0.04, envMapIntensity: 2, clearcoat: 1, side: THREE.DoubleSide }), 110, 4)
    this.drops = new Debris(s, new THREE.SphereGeometry(1, 10, 8), std(0xffffff, { transparent: true, opacity: 0.85, roughness: 0.08 }), 150, 3)
    this.ash = new Debris(s, new THREE.TetrahedronGeometry(0.018, 0), std(0xffffff, { roughness: 0.95 }), 260, 3)
    this.scorch = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2), new THREE.MeshBasicMaterial({ map: shadowTex(), color: 0x000000, transparent: true, opacity: 0, depthWrite: false })); this.scorch.rotation.x = -PI / 2; this.scorch.position.y = 0.006; s.add(this.scorch)
    // Yonayotgan cho'p (gaz sinovi) va nixrom sim (alanga sinovi).
    this.splint = new THREE.Group(); const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 8).translate(0, 0.4, 0), std(0xd9b482)); const char = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.07, 8).translate(0, 0.035, 0), std(0x201812)); wood.rotation.z = char.rotation.z = -0.95; this.splint.add(wood, char); this.splint.visible = false; s.add(this.splint)
    this.splintF = new Flame(this.splint, 0.16, 0.27)
    this.wire = new THREE.Group(); const wm = std(0xb8bcc4, { metalness: 0.9, roughness: 0.3 }); const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 18), wm); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6).translate(0, 0.28, 0), wm); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10).translate(0, 0.72, 0), std(0x1f2937)); st.rotation.z = hd.rotation.z = -0.75; this.wire.add(loop, st, hd); this.wire.visible = false; s.add(this.wire)
    this.stream = gl(new THREE.Mesh(new THREE.BufferGeometry(), liqM('#ffffff', 0.75)), 2); this.stream.visible = false; s.add(this.stream)
    this.blaze = new Flame(s, 0.8, 0.95); this.blaze.m.visible = false; this.blazeK = 0
    // × belgisi: loyqalanish vaqtini o'lchash uchun idish ostida turadi.
    const mc = document.createElement('canvas'); mc.width = mc.height = 128; const mx = mc.getContext('2d'); mx.fillStyle = '#f8fafc'; mx.fillRect(0, 0, 128, 128); mx.strokeStyle = '#0f172a'; mx.lineWidth = 15; mx.lineCap = 'round'; mx.beginPath(); mx.moveTo(34, 34); mx.lineTo(94, 94); mx.moveTo(94, 34); mx.lineTo(34, 94); mx.stroke()
    this.markM = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(mc) })); this.markM.rotation.x = -PI / 2; this.markM.position.y = 0.005; this.markM.visible = false; s.add(this.markM)
    for (const m of [glass, this.crys.mesh.material, this.shards.pool.mesh.material]) m.envMap = this.env
    this.mats = new Map()
  }

  mat(color, metal) {
    const key = color + (metal ? 'm' : '')
    if (!this.mats.has(key)) this.mats.set(key, std(color, metal ? { metalness: 0.85, roughness: 0.35 } : { roughness: 0.75 }))
    return this.mats.get(key)
  }

  // Yangi tajriba: idish turi va stoldagi reaktivlar.
  load({ vessel, reagents, mark }) {
    if (this.set) this.scene.remove(this.set)
    for (const p of this.parts) this.scene.remove(p.m)
    this.parts = []; this.bottles = []; this.labelsEl.innerHTML = ''; this.labelList = []
    this.sel = null; this.drag = null; this.stirD = null; this.stirE = 0; this.heating = false; this.pourHold = false
    this.set = new THREE.Group(); this.scene.add(this.set)
    this.st = makeState(this.catalog, vessel); this.pending = {}; this.rate = 0; this.foamH = 0; this.foamWarned = false
    this.pieces = {}; this.flakes = {}; this.floats = []; this.heaps = {}; this.vis = 0; this.fuse = null; this.tool = null; this.shake = 0; this.blazeT = 0
    this.splint.visible = this.wire.visible = this.stream.visible = false; this.flame.color(null); this.scorch.material.opacity = 0; this.markM.visible = Boolean(mark)
    for (const x of [this.bubbles, this.thick, this.ink, this.smoke, this.fire, this.shards, this.drops, this.ash]) x.clear()
    this.buildVessel(vessel)
    this.setReagents(reagents)
    this.label('Spirtovka', () => this.lamp.position.clone().add(V(0, 1.02, 0)), () => !this.heating, () => this.hint === 'heat')
    let slot = 0
    for (const [id, g] of Object.entries(this.catalog.gases)) { const k = slot++ % 3; this.label(`${g.f} ↑`, () => V(0.42, this.vs.g.position.y + this.vs.label + 0.1 + k * 0.14, 0), () => (this.gasRates?.[id] || 0) > 0.03 && !this.st.broken) }
    this.fly()
    if (this.thick.lite) lighten(this.scene) // yangi idish va shishalar ham
  }

  setReagents(ids) {
    for (const b of this.bottles) { this.set.remove(b.g); this.set.remove(b.sh); b.lb.el.remove(); this.labelList = this.labelList.filter((l) => l !== b.lb) }
    this.bottles = ids.slice(0, BPOS.length).map((id, k) => this.makeBottle(id, BPOS[k]))
    if (this.sel && !this.bottles.includes(this.sel)) this.sel = null
  }

  buildVessel(type) {
    const d = vesselDef(type); const g = new THREE.Group(); this.set.add(g)
    g.position.y = d.base
    d.shell = gl(new THREE.Mesh(LG(d.glass), d.china ? std(0xf7f7f4, { roughness: 0.22, envMapIntensity: 1.2, side: THREE.DoubleSide }) : glass), d.china ? 0 : 3); g.add(d.shell)
    if (type === 'stakan') for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(k % 2 ? 0.08 : 0.15, 0.014, 0.01), std(0x5b6b8f)); m.position.set(-0.12, 0.2 + k * 0.18, 0.446); m.material.color.set(0xe8eef5); g.add(m) }
    if (d.tube) {
      const metal = std(0x9aa3b5, { metalness: 0.7, roughness: 0.35 })
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.6), std(0x3a4256)); base.position.set(0, 0.025, -0.55); this.set.add(base)
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 12), metal); rod.position.set(0, 1.0, -0.6); this.set.add(rod)
      this.clamp = new THREE.Group(); this.set.add(this.clamp)
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.45), metal); arm.position.set(0, 0, -0.38); this.clamp.add(arm)
      const ri = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.02, 8, 30), metal); ri.rotation.x = PI / 2; this.clamp.add(ri)
    } else this.clamp = null
    d.g = g; d.L = d.minL; d.type = type
    d.liq = gl(new THREE.Mesh(LG(d.prof(d.minL)), liqM('#d6eaff', 0.36)), 1); d.liq.visible = false; g.add(d.liq)
    // Suyuqlik sirti alohida: tekis va yaltiroq, chetida ingichka meniskus.
    d.top = gl(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), liqM('#d6eaff', 0.36)), 2); d.men = gl(new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 6, 48).rotateX(PI / 2), liqM('#d6eaff', 0.5)), 2); d.top.visible = d.men.visible = false; g.add(d.top, d.men)
    d.disc = gl(new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })), 2); d.disc.rotation.x = -PI / 2; g.add(d.disc)
    // Ko'pik tanasi idish devoriga moslab quriladi (updateFoam), ustida mayda pufakchalar turadi.
    d.foam = gl(new THREE.Mesh(new THREE.BufferGeometry(), foamMaterial({ transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide })), 2); d.foam.visible = false; g.add(d.foam); d.foamKey = ''
    d.haze = gl(new THREE.Mesh(LG(Array.from({ length: 12 }, (_, k) => [d.at(0.03 + (d.mouth - 0.05) * k / 11) * 0.99, 0.03 + (d.mouth - 0.05) * k / 11])), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })), 2); g.add(d.haze)
    d.mirror = gl(new THREE.Mesh(LG(d.tube ? arc(0.146, 0.004).concat([[0.146, 0.95]]) : Array.from({ length: 12 }, (_, k) => [d.at(0.03 + k * 0.05), 0.03 + k * 0.05])), new THREE.MeshMatcapMaterial({ matcap: mirrorTex(), transparent: true, opacity: 0 })), 3); d.mirror.visible = false; g.add(d.mirror)
    d.sed = gl(new THREE.Mesh(new THREE.BufferGeometry(), std(0xffffff, { roughness: 0.9 })), 0); d.sed.visible = false; g.add(d.sed); d.sedH = 0
    d.shape = { L: d.minL, maxL: d.maxL, mouth: d.mouth, inner: d.at, outer: d.out }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, Math.max(0.6, d.mouth + 0.1), 12), hitM); hit.position.y = (d.mouth + 0.1) / 2; hit.userData.vessel = 1; g.add(hit); d.hit = hit
    d.pud = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: 0xd6eaff, transparent: true, opacity: 0.6, roughness: 0.15, depthWrite: false }))
    { const q = d.pud.geometry.attributes.position; for (let i = 1; i < q.count; i++) { const w = Math.atan2(q.getY(i), q.getX(i)); const k = 1 + Math.sin(w * 3 + 1) * 0.1 + Math.sin(w * 5) * 0.06 + Math.sin(w * 2 + 2) * 0.08; q.setXY(i, q.getX(i) * k, q.getY(i) * k) } }
    d.pud.rotation.x = -PI / 2; d.pud.position.set(0.55, 0.004, 0.45); d.pud.visible = false; this.set.add(d.pud)
    d.sh = shadow(this.set, 0, 0, d.tube ? 0.9 : 1.6, d.tube ? 0.9 : 1.6)
    this.vs = d
    this.label(d.name, () => V(0, this.vs.g.position.y + d.label, 0), () => !this.st.broken && !this.thick.out.length, () => this.hint === 'stir')
  }

  makeBottle(id, pos) {
    const R = this.catalog.reagents[id]; const g = new THREE.Group(); g.position.copy(pos); this.set.add(g); let my; let b0 = null
    if (R.kind === 'powder') {
      my = 0.4
      g.add(gl(new THREE.Mesh(LG([[0, 0], [0.2, 0], [0.21, 0.02], [0.21, 0.3], [0.17, 0.34], [0.17, 0.4]]), glass), 3))
      g.add(new THREE.Mesh(LG([[0, 0.015], [0.19, 0.015], [0.2, 0.05], [0.198, 0.19], [0.1, 0.235], [0, 0.245]]), std(R.col, { roughness: 0.95 })))
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.213, 0.213, 0.08, 28, 1, true), std(R.band)); band.position.y = 0.12; g.add(band)
    } else if (R.kind === 'solid') {
      my = 0.4
      g.add(gl(new THREE.Mesh(LG([[0, 0], [0.2, 0], [0.21, 0.02], [0.21, 0.3], [0.17, 0.34], [0.17, 0.4]]), glass), 3))
      const sp = this.catalog.species[Object.keys(R.adds)[0]]
      for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(this.pieceG, this.mat(sp.piece, sp.metal)); m.position.set(Math.cos(k * 2.1) * 0.09, 0.05 + (k % 3) * 0.05, Math.sin(k * 2.1) * 0.09); m.scale.setScalar(sp.float ? 0.85 : 1); g.add(m) }
      if (sp.float) g.add(gl(new THREE.Mesh(LG([[0, 0.02], [0.19, 0.02], [0.2, 0.05], [0.2, 0.25], [0, 0.25]]), liqM('#e9d9a0', 0.45)), 1)) // moy ostida saqlanadi
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.213, 0.213, 0.08, 28, 1, true), std(R.band)); band.position.y = 0.18; g.add(band)
    } else {
      my = 0.6
      g.add(gl(new THREE.Mesh(LG([[0, 0], [0.15, 0], [0.16, 0.02], [0.16, 0.36], [0.1, 0.44], [0.06, 0.48], [0.06, 0.58], [0.075, 0.6]]), glass), 3))
      g.add(gl(new THREE.Mesh(LG([[0, 0.02], [0.145, 0.02], [0.15, 0.04], [0.15, 0.3], [0, 0.3]]), liqM(R.col, bottleAlpha(R.col))), 1)); b0 = g.children.at(-1)
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.1, 28, 1, true), std(R.band)); band.position.y = 0.2; g.add(band)
    }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 10), hitM); hit.position.y = 0.4; g.add(hit)
    const b = { id, R, g, my, liq: b0, home: pos.clone(), sh: shadow(this.set, pos.x, pos.z, 0.7, 0.7), hit, tick: 0.15, tapT: 0, tapN: 0 }
    hit.userData.bottle = b
    b.lb = this.label(R.f, () => b.g.localToWorld(V(0, b.my + 0.22, 0)), null, () => this.sel === b || this.hint === id || this.hint === `flame:${id}`)
    return b
  }

  label(text, at, show, hot) {
    const el = document.createElement('div'); el.className = 'lab-label'; el.textContent = text; this.labelsEl.appendChild(el)
    const l = { el, at, show, hot }; this.labelList.push(l); return l
  }

  setHint(h) { this.hint = h }
  setStir(on) { this.stirHold = on }
  setPour(on) { this.pourHold = on && Boolean(this.sel); return Boolean(this.sel) }
  pourOnce() { if (this.sel) { this.sel.tapT = 1.4; this.sel.tapN = 1 } return Boolean(this.sel) }
  stirOnce() { this.stirE = Math.max(this.stirE, 2.5) }
  toggleHeat() { this.setHeat(!this.heating); return this.heating }
  setHeat(on) {
    if (on === this.heating) return
    this.heating = on
    if (on) { this.st.heated = true; this.onAction?.({ type: 'heat' }) }
  }

  // Yonayotgan cho'p bilan gaz sinovi.
  spark() {
    if (this.tool || !this.vs || this.st.broken) return false
    this.tool = { kind: 'spark', t: 0 }; this.splint.visible = true; this.splintF.size(1); this.splintF.m.visible = true; this.splintF.color(null)
    return true
  }

  // Alanga sinovi: sim tanlangan shishaga (yoki idishga) botiriladi, keyin spirtovka alangasiga tutiladi.
  flameWire() {
    if (this.tool || !this.vs || this.st.broken || this.heating) return false
    const b = this.sel?.R.kind === 'liquid' ? this.sel : null
    if (!b && this.st.vol < 0.3) return false
    this.tool = { kind: 'flame', t: 0, b }; this.wire.visible = true
    return true
  }

  updateTool(dt) {
    const T = this.tool; if (!T) return
    T.t += dt; const { vs } = this; const ease = (k) => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x) }
    const my = vs.g.position.y + vs.mouth
    if (T.kind === 'spark') {
      const from = V(1.5, my + 0.9, 0.8); const to = V(0.03, my + (vs.china ? 0 : 0.05), 0.02)
      this.splint.position.lerpVectors(from, to, T.t < 2.4 ? ease(T.t / 0.9) : 1 - ease((T.t - 2.4) / 0.8))
      if (T.t > 1 && !T.done) {
        T.done = true; const res = sparkTest(this.catalog, this.st); const p = this.splint.position
        if (res.kind === 'pop') { this.popFx(p, 0.35 + res.power * 0.65) }
        else if (res.kind === 'relight') { this.splintF.size(1.9); this.flash.intensity = 3; this.audio.burst(900, 0.7, 0.18, 'bandpass', 500) }
        else if (res.kind === 'out') { this.splintF.m.visible = false; for (let i = 0; i < 9; i++) this.smoke.add({ x: p.x, y: p.y + i * 0.015, z: p.z, vy: 0.22 + Math.random() * 0.12, s0: 0.03, s1: 0.2, a: 0.5, life: 1.6 + Math.random(), c0: '#cfd5da', curl: 0.25, drag: 0.4 }) }
        else if (res.kind === 'ignite') { this.flash.intensity = 2.5; this.audio.burst(700, 0.5, 0.3, 'bandpass', 200) }
        this.onAction?.({ type: 'spark' }); this.onEvent?.({ type: 'spark', kind: res.kind })
      }
      if (T.t > 3.2) { this.splint.visible = false; this.tool = null }
      return
    }
    const src = T.b ? T.b.g.localToWorld(V(0, T.b.my + 0.02, 0)) : V(0, my, 0); const dip = src.clone(); dip.y = T.b ? src.y - 0.28 : vs.g.position.y + vs.L - 0.04
    const fl = this.lamp.position.clone().add(V(0.02, 0.83, 0.02)); const hi = (v) => v.clone().setY(1.75); const k = T.t; const w = this.wire.position
    if (k < 0.6) w.lerpVectors(hi(src), src, ease(k / 0.6)); else if (k < 1) w.lerpVectors(src, dip, ease((k - 0.6) / 0.4)); else if (k < 1.4) w.lerpVectors(dip, src, ease((k - 1) / 0.4))
    else if (k < 2.4) { const e = ease(k - 1.4); w.lerpVectors(src, fl, e); w.y += Math.sin(e * PI) * 0.55 } else if (k < 5.4) w.copy(fl); else w.lerpVectors(fl, hi(fl), ease((k - 5.4) / 0.5))
    if (k > 2.4 && !T.done) {
      T.done = true; const ion = flameTest(this.st, T.b ? T.b.R.adds : this.st.sp)
      if (ion) { this.flame.color(FLAMES[ion]); this.glowC = FLAMES[ion]; this.flame.size(1.35) }
      this.audio.burst(1200, 0.4, 0.12, 'bandpass', 500)
      this.onAction?.(T.b ? { type: 'flame', r: T.b.id } : { type: 'flame' }); this.onEvent?.({ type: 'flame', ion })
    }
    if (k > 5.4) { this.flame.color(null); this.glowC = null; this.flame.size(1) }
    if (k > 5.9) { this.wire.visible = false; this.tool = null }
  }

  // Kichik "pop": havorang chaqnash.
  popFx(p, k) {
    this.flash.intensity = 5 * k; this.audio.pop(k); if (!this.reducedMotion) this.shake = Math.max(this.shake, 0.025 * k)
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28; this.fire.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 0.9 * k * Math.random(), vz: Math.sin(a) * 0.9 * k * Math.random(), vy: 0.4 + Math.random() * 1.6 * k, s0: 0.12 * k + 0.05, s1: 0.5 * k, a: 0.7, life: 0.16 + Math.random() * 0.22, c0: i % 3 ? '#8fb4ff' : '#ffd9a0', c1: '#ff7a2a', drag: 4 }) }
  }

  // Portlash: chaqnash, olov shari, uchqun, tutun, siniqlar, sachragan eritma, stoldagi kuyik va kamera silkinishi.
  boom(power, shatter, tint = '#ffb347') {
    const { vs } = this; const R = Math.random; const y = vs.g.position.y + Math.min(vs.L + 0.15, vs.mouth); const col = new THREE.Color(colorOf(this.catalog, this.st)?.c || '#dcefff')
    this.audio.boom(power); if (shatter) this.audio.glass()
    this.flash.color.set(tint).lerp(new THREE.Color('#ffffff'), 0.4); this.flash.intensity = 26 * power
    if (!this.reducedMotion) this.shake = 0.13 * power
    this.fire.add({ x: 0, y, z: 0, s0: 0.6, s1: 3.4 * power, a: 1, life: 0.16, c0: '#ffffff', c1: tint, fin: 0.02, drag: 1 })
    for (let i = 0; i < 46 * power; i++) { const a = R() * 6.28; const u = R(); const v = (1.2 + R() * 3.6) * power; this.fire.add({ x: Math.cos(a) * 0.08, y: y + R() * 0.1, z: Math.sin(a) * 0.08, vx: Math.cos(a) * v * (1 - u * 0.6), vz: Math.sin(a) * v * (1 - u * 0.6), vy: v * (0.25 + u * 0.9), s0: 0.18, s1: 0.55 + R() * 0.55 * power, a: 0.75, life: 0.28 + R() * 0.5, c0: i % 4 ? '#ffe1a0' : tint, c1: '#c2300a', drag: 3.6, g: -0.6, fin: 0.03 }) }
    for (let i = 0; i < 95 * power; i++) { const a = R() * 6.28; const v = 1.5 + R() * 5 * power; this.fire.add({ x: 0, y, z: 0, vx: Math.cos(a) * v * R(), vz: Math.sin(a) * v * R(), vy: 1 + R() * 4 * power, s0: 0.05, s1: 0.012, a: 1, life: 0.5 + R() * 1.1, c0: '#fff3c4', c1: '#ff5a14', g: 6, drag: 0.7, fin: 0.01, floor: 0.01 }) }
    for (let i = 0; i < 62 * power; i++) { const a = R() * 6.28; const v = 0.3 + R() * 1.7 * power; this.smoke.add({ x: Math.cos(a) * 0.12, y: y + R() * 0.15, z: Math.sin(a) * 0.12, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.4 + R() * 1.7 * power, s0: 0.2, s1: 0.9 + R() * 0.9, a: 0.5, life: 2 + R() * 3.4, c0: i % 3 ? '#c9cdd0' : '#6d6a68', c1: '#dfe3e6', drag: 1.9, curl: 0.5, g: -0.1, fin: 0.07 }) }
    const n = shatter ? 78 : 26
    for (let i = 0; i < n; i++) { const a = R() * 6.28; const v = (1 + R() * 3.4) * power; const sz = 0.012 + R() * 0.03; this.drops.add({ x: Math.cos(a) * 0.1, y, z: Math.sin(a) * 0.1, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + R() * 3.4 * power, sx: sz, sy: sz, sz, col, bounce: 0, wx: 0, wy: 0 }) }
    if (!shatter) return
    for (let i = 0; i < 92; i++) { const a = R() * 6.28; const h = R() * vs.mouth; const rr = vs.out(h); const v = (0.7 + R() * 2.9) * power; const sz = 0.02 + R() ** 2 * 0.1; this.shards.add({ x: Math.cos(a) * rr, y: vs.g.position.y + h + 0.02, z: Math.sin(a) * rr, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.6 + R() * 3.2 * power, sx: sz, sy: sz * (0.5 + R() * 0.8), sz: sz * 0.5 }) }
    this.st.broken = true; vs.g.visible = false; if (this.clamp) this.clamp.visible = true
    this.floats.forEach((f) => { this.scene.remove(f.g) }); this.floats = []; this.thick.clear(); this.pending = {}; this.rate = 0; this.gasRates = {}; this.markM.visible = false
    vs.pud.visible = this.st.vol > 0.2; vs.pud.position.set(0, 0.008, 0); vs.pud.scale.setScalar(0.45 + this.st.vol * 0.045); vs.pud.material.color.copy(col); vs.sh.visible = false
    this.scorch.material.opacity = 0.85; this.setHeat(false)
  }

  // Suv kislotaga tushganda: bir zumda qaynab sachrash.
  splash(k) {
    const { vs } = this; const R = Math.random; const y = vs.g.position.y + vs.L; const col = new THREE.Color('#e9e6d2'); this.audio.hiss(k); this.audio.burst(500, 0.5, 0.5, 'lowpass', 120); if (!this.reducedMotion) this.shake = 0.03
    for (let i = 0; i < 70 * k; i++) { const a = R() * 6.28; const v = 0.3 + R() * 1.5; const sz = 0.01 + R() * 0.022; this.drops.add({ x: Math.cos(a) * 0.1, y: y + 0.03, z: Math.sin(a) * 0.1, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.6 + R() * 2.7 * k, sx: sz, sy: sz * 1.3, sz, col, bounce: 0, wx: 0, wy: 0, delay: R() }) }
    for (let i = 0; i < 26; i++) this.steam(0, y, 0.5)
    this.st.T = Math.min(100, this.st.T + 55); this.boilT = 2.2
  }

  steam(r, y, a = 0.3) { const q = Math.random() * 6.28; const d = Math.random() * r; this.smoke.add({ x: Math.cos(q) * d, y, z: Math.sin(q) * d, vx: (Math.random() - 0.5) * 0.12, vz: (Math.random() - 0.5) * 0.12, vy: 0.35 + Math.random() * 0.4, s0: 0.08 + r * 0.3, s1: 0.55, a, life: 1.4 + Math.random() * 1.3, c0: '#f4f7f9', curl: 0.35, drag: 0.5 }) }

  // Shishani tanlash yoki tanlovni bekor qilish (teginish rejimi).
  select(b) { this.sel = this.sel === b ? null : b; this.onHint?.({ selected: this.sel?.id || null }) }
  // Javondan tanlangan shisha: almashtirmaydi, faqat tanlaydi.
  selectId(id) { this.sel = this.bottles.find((b) => b.id === id) || null; this.onHint?.({ selected: this.sel?.id || null }); return Boolean(this.sel) }

  ripple(x, y, z) {
    const r = gl(new THREE.Mesh(this.ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })), 4)
    r.rotation.x = -PI / 2; r.position.set(x, y + 0.004, z); this.scene.add(r); let tt = 0
    this.parts.push({ m: r, up: (dt) => { tt += dt; const k = tt / 0.5; r.scale.setScalar(1 + k * 3.5); r.material.opacity = 0.85 * (1 - k); return k < 1 } })
  }

  fall(m, from, to, dur, land) {
    m.position.copy(from); this.scene.add(m); let tt = 0
    this.parts.push({ m, up: () => { tt += this.dt; const k = Math.min(1, tt / dur); m.position.set(from.x + (to.x - from.x) * k, from.y - (from.y - to.y) * k * k, from.z + (to.z - from.z) * k); if (k >= 1) { land?.(); return false } return true } })
  }

  surfaceY() { return this.vs.g.position.y + this.vs.L }

  pourFrom(b) {
    if (this.st.broken || this.fuse) return
    b.g.updateMatrixWorld()
    const from = b.g.localToWorld(V(0, b.my, 0)); const { catalog, st, vs } = this
    st.heating = this.heating
    const hazard = hazardOf(catalog, st, { type: 'pour', r: b.id }, this.pending)
    const speciesId = Object.keys(b.R.adds)[0]; const sp = catalog.species[speciesId]
    if (b.R.kind === 'solid') {
      const m = new THREE.Mesh(this.pieceG, this.mat(sp.piece, sp.metal))
      if (sp.float) {
        const at = V((Math.random() - 0.5) * 0.2, st.vol > 0.3 ? this.surfaceY() : vs.g.position.y + 0.05, (Math.random() - 0.5) * 0.2).multiply(V(vs.tube ? 0.2 : 1, 1, vs.tube ? 0.2 : 1))
        this.fall(m, from, at, 0.45, () => { if (!st.broken && this.st === st) this.addFloat(speciesId, sp, at) })
      } else {
        const list = (this.pieces[speciesId] ||= { meshes: [], made: 0 })
        const k = Object.values(this.pieces).reduce((a, p) => a + p.meshes.length, 0); const a = k * 2.3; const rr = Math.min(vs.inner * 0.6, k < 3 ? 0.05 : 0.08)
        const local = V(Math.cos(a) * rr, 0.05 + Math.floor(k / 4) * 0.055, Math.sin(a) * rr)
        list.made += 1
        this.fall(m, from, V(local.x, vs.g.position.y + local.y, local.z), 0.45, () => {
          const pm = new THREE.Mesh(this.pieceG, this.mat(sp.piece, sp.metal)); pm.position.copy(local); pm.rotation.set(a, a * 2, 0); this.vs.g.add(pm); list.meshes.push(pm); this.audio.clink()
          if (this.st.vol > 0.02) this.ripple(0, this.surfaceY(), 0)
        })
      }
    } else if (b.R.kind === 'powder') {
      for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(this.grainG, this.mat(b.R.col)); const q = Math.random() * 6.28; const d = Math.random() * vs.inner * 0.5; this.fall(m, from.clone().add(V(Math.random() * 0.06, k * 0.035, Math.random() * 0.06)), V(Math.cos(q) * d, vs.g.position.y + 0.05, Math.sin(q) * d), 0.35 + k * 0.022) }
    } else {
      const drop = (b.R.vol ?? 1) < 0.6
      if (drop) this.fall(gl(new THREE.Mesh(this.dropG, liqM(b.R.col, 0.95)), 2), from, V(0, this.surfaceY(), 0), 0.32, () => this.ripple(0, this.surfaceY(), 0))
      else { b.flow = 0.62; b.used = Math.min(0.8, (b.used || 0) + 0.06); b.liq.scale.y = 1 - b.used }
      this.plume(b, drop ? 5 : 12)
    }
    if (hazard) {
      if (hazard.shatter) this.fuse = { h: hazard, t: b.R.kind === 'solid' ? 0.95 : 0.5 }
      else if (hazard.fx === 'splash') this.splash(hazard.power)
      else if (hazard.fx === 'fire') this.blazeT = 3.5
    }
    pour(catalog, st, b.id, b.R.kind === 'powder' && st.vol < 0.05 ? st.sp : this.pending)
    this.lastPoured = b.id
    this.onAction?.({ type: 'pour', r: b.id })
    if (hazard) this.onEvent?.({ type: 'hazard', id: hazard.id })
  }

  // Quyilgan modda eritma ichida "siyoh" kabi tarqaladi; rangi — shu yerda darhol hosil bo'ladigan aralashma rangi.
  plume(b, n) {
    const { catalog, st, vs } = this; if (this.vis < 0.4 || vs.china) return
    const mix = { ...makeState(catalog, st.vessel), vol: 1.2, sp: { ...b.R.adds } }; for (const [k, v] of Object.entries(st.sp)) if (!catalog.species[k]?.piece && !catalog.species[k]?.float) mix.sp[k] = (mix.sp[k] || 0) + v / Math.max(1, st.vol)
    react(catalog, mix); const c = colorOf(catalog, mix)?.c || b.R.col
    for (let i = 0; i < n; i++) this.ink.add({ x: (Math.random() - 0.5) * 0.06, y: vs.L - 0.02, z: (Math.random() - 0.5) * 0.06, vx: (Math.random() - 0.5) * 0.22, vz: (Math.random() - 0.5) * 0.22, vy: -0.25 - Math.random() * 0.75, s0: 0.05, s1: vs.tube ? 0.15 : 0.34, a: 0.5, life: 1.3 + Math.random() * 1.6, c0: c, drag: 1.9, curl: 0.7, keep: this.keepIn ||= (p) => {
      const v = this.vs; p.y = clamp(p.y, 0.06, Math.max(0.07, v.L - 0.03)); const R = Math.max(0.01, v.at(p.y) - (p.s0 + (p.s1 - p.s0) * Math.sqrt(p.t / p.life)) * 0.42); const d = Math.hypot(p.x, p.z); if (d > R) { p.x *= R / d; p.z *= R / d }
      if (this.stirE > 0.2) { const w = this.stirE * 0.03; const x = p.x; p.x = x * Math.cos(w) - p.z * Math.sin(w); p.z = x * Math.sin(w) + p.z * Math.cos(w) }
    } })
  }

  addFloat(id, sp, at) {
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 14), std(sp.piece, { metalness: 0.95, roughness: 0.12, envMapIntensity: 1.6, envMap: this.env })); g.add(m); g.position.copy(at); this.scene.add(g)
    const F = sp.float; const f = { id, F, g, m, vx: 0, vz: 0, t: 0, left: 1, burn: F.flame && (F.chance >= 1 || Math.random() < F.chance) }
    if (F.flame) { f.flame = new Flame(g, 0.24, 0.42); f.flame.color(F.flame); f.flame.u.mixT.value = 1; f.flame.m.visible = false }
    this.floats.push(f); if (this.st.vol > 0.3) { this.ripple(at.x, this.surfaceY(), at.z); this.audio.hiss(0.5) }
  }

  // Ishqoriy metall suv ustida yuguradi, tutaydi, kaliy (ba'zan natriy) yonadi va oxirida "paq" etadi.
  updateFloats(dt) {
    const { vs, st } = this
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; const same = this.floats.filter((x) => x.id === f.id).length; const left = clamp((st.sp[f.id] || 0) / same, 0, 1); f.left = Math.min(f.left, left); f.t += dt
      const r = 0.052 * Math.cbrt(f.left); f.m.scale.setScalar(Math.max(0.01, r / 0.052))
      if (st.vol < 0.3) continue
      const sp = f.id === 'Li_s' ? 0.45 : f.id === 'Na_s' ? 1.5 : 2.3; f.vx += (Math.random() - 0.5) * sp * dt * 26; f.vz += (Math.random() - 0.5) * sp * dt * 26; const d = Math.exp(-dt * 2.6); f.vx *= d; f.vz *= d
      const o = f.g.position; o.x += f.vx * dt; o.z += f.vz * dt; const R = Math.max(0.01, vs.at(vs.L) - 0.07); const q = Math.hypot(o.x, o.z); if (q > R) { const nx = o.x / q; const nz = o.z / q; o.x = nx * R; o.z = nz * R; const dot = f.vx * nx + f.vz * nz; f.vx -= 1.8 * dot * nx; f.vz -= 1.8 * dot * nz }
      o.y = this.surfaceY() + r * 0.55
      if (f.flame) { f.flame.m.visible = f.burn && f.t > 0.15; f.flame.size(0.35 + 0.8 * Math.cbrt(f.left)); f.flame.update(dt, this.cam); if (f.flame.m.visible) this.flash.intensity = Math.max(this.flash.intensity, 1.4) }
      if (Math.random() < dt * 26) this.smoke.add({ x: o.x, y: o.y + 0.04, z: o.z, vy: 0.3 + Math.random() * 0.3, s0: 0.05, s1: 0.34, a: 0.34, life: 1.4 + Math.random(), c0: '#eef1f4', curl: 0.3, drag: 0.5 })
      if (Math.random() < dt * 40) this.bubbles.emit({ x: o.x + (Math.random() - 0.5) * 0.07, y: vs.L - 0.03, z: o.z + (Math.random() - 0.5) * 0.07 }, 0.008)
      if (this.t - (f.rip || 0) > 0.16) { f.rip = this.t; this.ripple(o.x, this.surfaceY(), o.z) }
      if (f.left < 0.12) {
        if (f.F.pop) { this.popFx(o, 0.4); for (let k = 0; k < 22; k++) { const a = Math.random() * 6.28; const v = 0.6 + Math.random() * 1.6; this.fire.add({ x: o.x, y: o.y, z: o.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.8 + Math.random() * 2, s0: 0.05, s1: 0.012, a: 1, life: 0.4 + Math.random() * 0.4, c0: '#f1ddff', c1: '#ff8a3a', g: 5, fin: 0.01 }) } }
        this.scene.remove(f.g); this.floats.splice(i, 1)
      }
    }
  }

  bindPointer() {
    const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const plane = new THREE.Plane(V(0, 1, 0), -0.9); const hp = V(0, 0, 0)
    const setRay = (e) => { const r = this.canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, this.cam) }
    this.onDown = (e) => {
      this.audio.wake()
      if (e.target !== this.canvas || !this.vs) return
      setRay(e)
      const hits = ray.intersectObjects([this.vs.hit, this.lampHit, ...this.bottles.map((b) => b.hit)], false)
      if (!hits.length) return
      const u = hits[0].object.userData; this.ctl.enabled = false
      if (u.bottle) this.drag = { b: u.bottle, pt: null, over: false, moved: 0, x: e.clientX, y: e.clientY, poured: 0 }
      else if (u.burner) this.burnerTap = { x: e.clientX, y: e.clientY }
      else this.stirD = { x: e.clientX, y: e.clientY, moved: 0 }
    }
    this.onMove = (e) => {
      if (this.drag) { setRay(e); if (ray.ray.intersectPlane(plane, hp)) this.drag.pt = hp.clone(); this.drag.moved += Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y); this.drag.x = e.clientX; this.drag.y = e.clientY }
      else if (this.stirD) { const d = Math.hypot(e.clientX - this.stirD.x, e.clientY - this.stirD.y); this.stirD.moved += d; this.stirE = Math.min(3, this.stirE + d * 0.012); this.stirD.x = e.clientX; this.stirD.y = e.clientY }
    }
    this.onUp = () => {
      if (this.drag) { if (this.drag.moved < 12 && !this.drag.poured) this.select(this.drag.b); else if (this.drag.poured && this.sel === this.drag.b) this.select(this.drag.b) }
      if (this.stirD && this.stirD.moved < 12 && this.sel) this.pourOnce()
      if (this.burnerTap) this.toggleHeat()
      this.drag = null; this.stirD = null; this.burnerTap = null; this.ctl.enabled = true
      this.onHint?.({ heating: this.heating, selected: this.sel?.id || null })
    }
    this.blockTouch = (e) => e.preventDefault()
    this.stage.addEventListener('pointerdown', this.onDown, true)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    this.canvas.addEventListener('touchstart', this.blockTouch, { passive: false })
    this.canvas.addEventListener('touchmove', this.blockTouch, { passive: false })
  }

  viewOf() { const tt = V(0, 0.75, 0); const pp = V(0.15, 2.4, 4.4); const a = this.cam.aspect; const need = this.bottles.length > 4 ? 1.75 : 1.35; const f = a < need ? Math.min(2.2, need / a) : 1; return [pp.sub(tt).multiplyScalar(f).add(tt), tt] }
  fly() { const [p1, t1] = this.viewOf(); if (this.reducedMotion) { this.cam.position.copy(p1); this.ctl.target.copy(t1); return } this.flyT = { p0: this.cam.position.clone(), t0: this.ctl.target.clone(), p1, t1, k: 0 } }
  resize() { this.W = this.stage.clientWidth; this.H = this.stage.clientHeight; this.renderer.setSize(this.W, this.H, false); this.cam.aspect = this.W / Math.max(1, this.H); this.cam.updateProjectionMatrix() }

  // Bir kadr: kimyo, ko'rinish va yorliqlar.
  frame(now) {
    // 90/120 Hz ekranda ham 60 kadrdan oshmaydi; sekin qurilmada (half) bir tekis 30 kadr. Vaqt hisobi o'zgarmaydi.
    if (now - this.last < (this.half ? 30 : 12)) { this.raf = requestAnimationFrame(this.frame); return }
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now
    // Bitta kadrdagi xato butun laboratoriyani to'xtatib qo'ymasin: keyingi kadr har doim rejalashtiriladi.
    this.raf = requestAnimationFrame(this.frame)
    try { this.step(dt) } catch (error) { this.stream.visible = false; if (!this.failed) { this.failed = true; console.error('[lab] kadr xatosi:', error) } }
    if (!this.lost && this.onScreen) this.draw()
    this.adapt(dt)
  }

  // Sekin qurilmada avval shisha yengillashadi, keyin aniqlik MIN_RATIO gacha tushadi, oxirida 30 kadrga o'tiladi.
  // Dastlabki 2 soniya (shader tayyorlanishi) hisobga olinmaydi, aks holda tez telefon ham xira bo'lib qolardi.
  adapt(dt) {
    if (this.t < 2 || document.hidden || !this.onScreen || this.half) return
    this.slowF = (this.slowF || 0) * 0.95 + dt * 0.05; this.adaptT = (this.adaptT || 0) + 1
    if (this.adaptT < 70 || this.slowF < 0.034) return
    this.adaptT = 0; this.slowF = 0
    if (!this.thick.lite) { this.thick.lite = true; lighten(this.scene); return }
    const now = this.renderer.getPixelRatio()
    if (now > MIN_RATIO) { this.renderer.setPixelRatio(Math.max(MIN_RATIO, now * 0.75)); this.resize() } else this.half = true
  }

  step(real) {
    const dt = real * this.timeScale; this.t += dt; this.dt = dt
    if (this.flyT) { const f = this.flyT; f.k = Math.min(1, f.k + dt / 0.9); const k = f.k < 0.5 ? 2 * f.k ** 2 : 1 - ((2 - 2 * f.k) ** 2) / 2; this.cam.position.lerpVectors(f.p0, f.p1, k); this.ctl.target.lerpVectors(f.t0, f.t1, k); if (f.k >= 1) this.flyT = null }
    this.flame.update(this.reducedMotion ? 0 : dt, this.cam); if (this.splint.visible) this.splintF.update(dt, this.cam)
    if (this.vs) this.update(dt)
    for (let i = this.parts.length - 1; i >= 0; i--) if (!this.parts[i].up(dt)) { this.scene.remove(this.parts[i].m); this.parts.splice(i, 1) }
    this.flash.intensity *= Math.exp(-dt * 9); this.shake *= Math.exp(-dt * 4.2)
    this.ink.update(dt, this.cam, this.t); this.smoke.update(dt, this.cam, this.t); this.fire.update(dt, this.cam, this.t)
    this.shards.update(dt); this.ash.update(dt); this.drops.update(dt, (p) => { if (!p.flat) { p.flat = true; p.sx *= 2; p.sz *= 2; p.sy *= 0.18 } return false })
  }

  draw() {
    this.ctl.update()
    const sh = this.shake > 0.001 ? V((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, 0) : null
    if (sh) this.cam.position.add(sh)
    this.renderer.render(this.scene, this.cam)
    if (sh) this.cam.position.sub(sh)
    const tmp = V(0, 0, 0)
    for (const l of this.labelList) {
      let vis = !l.show || l.show()
      if (vis) { tmp.copy(l.at()).project(this.cam); vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 }
      l.el.style.display = vis ? 'block' : 'none'
      if (vis) {
        // Tor ekranda yozuv chetdan kesilmasin: markazini yarim kengligi + 4px ichkarida ushlaymiz.
        l.half ||= l.el.offsetWidth / 2
        const x = Math.max(l.half + 4, Math.min(this.W - l.half - 4, (tmp.x * 0.5 + 0.5) * this.W))
        l.el.classList.toggle('is-hot', Boolean(l.hot?.())); l.el.style.transform = `translate(${x}px,${(-tmp.y * 0.5 + 0.5) * this.H}px) translate(-50%,-100%)`
      }
    }
  }

  update(dt) {
    const { vs, st, catalog } = this
    if (this.fuse) { this.fuse.t -= dt; if (this.fuse.t <= 0) { const { h } = this.fuse; this.fuse = null; this.boom(h.power, true, st.added.k ? '#c79bff' : '#ffb347') } }
    this.updateTool(dt)
    if (st.broken) { this.afterBreak(dt); return }
    st.heating = this.heating
    if (this.stirHold) this.stirE = Math.max(this.stirE, 2)
    this.stirE *= Math.exp(-2.2 * dt)
    // Aralashmagan qism asta (aralashtirsa tez) eritmaga o'tadi.
    // Gaz chiqayotgan bo'lsa pufakchalar o'zi aralashtiradi.
    const f = Math.min(1, (0.14 + Math.min(1.6, this.rate * 1.8) + this.stirE * 1.6) * dt)
    for (const id of Object.keys(this.pending)) { const m = this.pending[id] * f; st.sp[id] = (st.sp[id] || 0) + m; this.pending[id] -= m; if (this.pending[id] < 1e-4) { st.sp[id] = (st.sp[id] || 0) + this.pending[id]; delete this.pending[id] } }
    const res = react(catalog, st, { dt, heat: this.heating, stir: this.stirE })
    if (res.fired.length) this.onFired?.(res.fired)
    this.gasRates = Object.fromEntries(Object.entries(res.gas).map(([k, v]) => [k, v / Math.max(dt, 1e-3)]))
    this.rate += (sum(this.gasRates) - (this.gasRates.steam || 0) - this.rate) * Math.min(1, dt * 4)
    for (const id of Object.keys(st.head)) st.head[id] *= Math.exp(-dt * (id === 'H2' ? 0.05 : 0.025))
    // Isitish: idish uchoyoqqa ko'tariladi, spirtovka ostiga suriladi.
    const lift = this.heating ? Math.max(0, LIFT - vs.base) : 0
    vs.g.position.y += (vs.base + lift - vs.g.position.y) * Math.min(1, dt * 6)
    if (this.clamp) this.clamp.position.y = vs.g.position.y + 0.8
    this.tripod.visible = this.heating && !vs.tube
    const lampTarget = this.heating ? V(0, 0, 0) : BURNER_HOME
    this.lamp.position.lerp(lampTarget, Math.min(1, dt * 5)); this.lampShadow.position.set(this.lamp.position.x, 0.003, this.lamp.position.z)
    this.glow.color.set(this.glowC || '#ffa040'); this.glow.position.set(this.lamp.position.x, 0.85, this.lamp.position.z); this.glow.intensity = 1.4 + (this.reducedMotion ? 0 : 0.3 * Math.sin(this.t * 17))
    vs.g.rotation.z = this.reducedMotion ? 0 : Math.sin(this.t * 16) * Math.min(0.09, this.stirE * 0.035)
    this.updateBottles(dt)
    // Suyuqlik sathi va rangi.
    const pendingTotal = Object.entries(this.pending).reduce((a, [k, v]) => a + (FLOW[k] ? 0 : v), 0)
    this.vis += (st.vol - this.vis) * Math.min(1, dt * 6)
    vs.liq.visible = this.vis > 0.02
    const L = vs.minL + clamp(this.vis / st.cap, 0, 1) * (vs.fullL - vs.minL)
    if (Math.abs(L - vs.L) > 0.004) { vs.L = L; vs.liq.geometry.dispose(); vs.liq.geometry = LG(vs.prof(L)); vs.shape.L = L }
    const ph = phOf(st); const col = colorOf(catalog, st, ph)
    if (col) for (const [m, k] of [[vs.liq, 1], [vs.top, 0.9], [vs.men, 1.15]]) { m.material.color.set(col.c); m.material.opacity = Math.min(0.98, col.o * k) }
    vs.top.visible = vs.men.visible = vs.liq.visible; if (vs.top.visible) { const q = vs.at(vs.L) * (vs.china ? 1 : 1.03); vs.top.position.y = vs.L - 0.002; vs.men.position.y = vs.L; vs.top.scale.set(q, 1, q); vs.men.scale.set(q, q, q) }
    vs.disc.visible = vs.liq.visible && pendingTotal > 0.05
    if (vs.disc.visible) { vs.disc.visible = this.vis > 0.05; const lc = colorOf(catalog, { vol: Math.max(1, pendingTotal), sp: this.pending }, ph); if (lc) vs.disc.material.color.set(lc.c); vs.disc.material.opacity = clamp(pendingTotal * 0.5, 0, 0.75); vs.disc.position.y = vs.L + 0.006; vs.disc.scale.setScalar(vs.surfR(vs.L)); vs.disc.rotation.z += dt * (0.5 + this.stirE * 4) }
    this.rod.visible = vs.liq.visible && this.stirE > 0.3
    if (this.rod.visible) { const a = this.t * 6; const r = vs.inner * 0.5; this.rod.position.set(Math.cos(a) * r, vs.g.position.y + 0.65, Math.sin(a) * r); this.rod.rotation.set(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12) }
    this.updateSolids(dt)
    this.updateGas(dt, col)
    this.updateFloats(dt)
    if (st.spilled > 0) { vs.pud.visible = true; vs.pud.scale.setScalar(0.15 + Math.sqrt(st.spilled) * 0.28); if (col) vs.pud.material.color.set(col.c) }
    vs.sh.position.y = 0.003
    // Ishora halqasi.
    this.updateHint()
    this.tickT = (this.tickT || 0) + dt
    if (this.tickT > 0.15) {
      this.tickT = 0
      this.onTick?.({ st: { added: { ...st.added }, sp: { ...st.sp }, gas: { ...st.gas }, vol: st.vol, cap: st.cap, heated: st.heated, heating: this.heating, spilled: st.spilled, tests: { ...st.tests }, flames: { ...st.flames }, T: st.T, vessel: st.vessel, broken: st.broken }, T: st.T, boiling: st.T > 97 && st.vol > 0.2, ph, mixed: pendingTotal < (this.lastPoured && catalog.reagents[this.lastPoured].vol < 0.6 ? 0.03 : 0.15), calm: this.rate < 0.02 && pendingTotal < 0.15, heating: this.heating })
    }
  }

  updateBottles(dt) {
    const { vs } = this
    for (const b of this.bottles) {
      let tp = b.home; let tr = 0; const dragging = this.drag?.b === b; b.tapT = Math.max(0, b.tapT - dt)
      if (dragging) { const pt = this.drag.pt; tp = pt ? V(clamp(pt.x, -2.6, 2.6), 0.5, clamp(pt.z, -1.1, 1.2)) : b.g.position; this.drag.over = Boolean(pt) && Math.hypot(pt.x, pt.z) < 0.7 }
      else if (this.sel === b) tp = V(b.home.x, 0.3, b.home.z)
      const pouring = !this.st.broken && !this.tool && (dragging ? this.drag.over : this.sel === b && (this.pourHold || b.tapT > 0)); b.flow = Math.max(0, (b.flow || 0) - dt)
      if (pouring) { tr = -1.9; tp = V(-0.02 - 0.946 * b.my, vs.g.position.y + vs.mouth + 0.14 + 0.323 * b.my, 0) }
      b.g.position.lerp(tp, 1 - Math.exp(-dt * 14)); b.g.rotation.z += (tr - b.g.rotation.z) * (1 - Math.exp(-dt * 10))
      b.sh.position.set(b.g.position.x, 0.003, b.g.position.z); b.sh.material.opacity = clamp(1 - b.g.position.y * 1.2, 0, 1)
      if (pouring && Math.abs(b.g.rotation.z - tr) < 0.25) {
        const once = !dragging && !this.pourHold
        if (!once || b.tapN > 0) { b.tick -= dt; if (b.tick <= 0) { this.pourFrom(b); b.tick = 0.7; if (dragging) this.drag.poured = 1; if (once) { b.tapN = 0; b.tapT = Math.min(b.tapT, 0.35) } } }
      } else b.tick = 0.15
    }
    // Oqim: shisha og'zidan sirtgacha egri suyuqlik ustuni.
    const f = this.bottles.find((b) => b.flow > 0 && b.g.rotation.z < -1.35 && b.g.localToWorld(V(0, b.my, 0)).y > (this.vis > 0.05 ? this.surfaceY() : vs.g.position.y + 0.04) + 0.03); this.stream.visible = Boolean(f); this.pouring = f ? 1 : 0
    if (f) {
      const a = f.g.localToWorld(V(0, f.my, 0)); const y = this.vis > 0.05 ? this.surfaceY() : vs.g.position.y + 0.04; const top = f.flow < 0.18 ? a.y - (a.y - y) * (1 - f.flow / 0.18) : a.y
      const pts = []; for (let k = 0; k <= 7; k++) { const u = k / 7; const yy = top + (y - top) * u; const w = clamp((a.y - yy) / Math.max(0.01, a.y - y), 0, 1); pts.push(V(a.x + (0.01 - a.x) * Math.sqrt(w), yy, a.z * (1 - w) + Math.sin(this.t * 30 + k) * 0.003)) }
      this.stream.geometry.dispose(); this.stream.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.017, 8); this.stream.material.color.set(f.R.col)
      if (Math.random() < dt * 12) this.ripple(0.01, y, 0); if (this.vis > 0.3 && Math.random() < dt * 30) this.bubbles.emit({ x: (Math.random() - 0.5) * 0.08, y: Math.max(0.05, vs.L - Math.random() * 0.2), z: (Math.random() - 0.5) * 0.08 }, 0.006 + Math.random() * 0.006)
    }
  }

  // Qattiq bo'laklar eriydi (kichrayadi), cho'kmalar paydo bo'ladi yoki kislotada yo'qoladi.
  updateSolids(dt) {
    const { vs, st, catalog } = this
    for (const [id, p] of Object.entries(this.pieces)) {
      const frac = p.made ? Math.cbrt(clamp((st.sp[id] || 0) / p.made, 0, 1)) : 1
      for (const m of p.meshes) { m.scale.setScalar(Math.max(0.001, frac)); m.visible = frac > 0.05 }
    }
    this.updateHeaps(dt)
    vs.mirror.visible = (st.sp.AgM || 0) > 0.02; if (vs.mirror.visible) vs.mirror.material.opacity = clamp(st.sp.AgM / 1.6, 0, 0.97)
    // Cho'kma: zarralar butun hajmda paydo bo'ladi, sekin cho'kadi, aralashtirsa ko'tariladi; cho'kkani tubida qatlam bo'ladi.
    const { flk, crys } = this; flk.begin(); crys.begin(); let total = 0; let settled = 0; const mix = this.sedC ||= new THREE.Color(); let mw = 0; const y0 = vs.g.position.y
    for (const [id, s] of Object.entries(catalog.species)) {
      if (!s.flake) continue
      const list = (this.flakes[id] ||= []); const amount = st.sp[id] || 0
      const want = Math.max(0, Math.min((s.sparkle ? 400 : 640) - total, Math.round(amount * (s.sparkle ? 170 : 130)))); total += want
      let n = 0; const cap = Math.ceil(dt * 420)
      const seeds = s.grow ? Object.values(this.pieces).flatMap((p) => p.meshes) : []
      while (list.length < want && n < cap) { n++; if (seeds.length) { list.push(this.dendrite(seeds, list.length)); continue } const y = 0.05 + Math.random() * Math.max(0.03, vs.L - 0.1); const a = Math.random() * 6.28; const r = Math.sqrt(Math.random()) * vs.at(y) * 0.94; const z = s.sparkle ? 0.012 + Math.random() * 0.016 : (s.gel ? 0.006 : s.fine ? 0.005 : 0.008) + Math.random() * (s.gel ? 0.012 : 0.007); list.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, s: z, a: Math.random() * 6, b: Math.random() * 6, v: (s.gel ? 0.025 : s.fine ? 0.018 : 0.05) + Math.random() * 0.04, k: Math.random(), age: 0 }) }
      if (list.length > want) list.length = want
      if (!list.length) continue
      const c = (this.flkC ||= {})[id] ||= new THREE.Color(s.flake); const pool = s.sparkle ? crys : flk
      for (const f of list) {
        f.age += dt; if (f.fix) { const q = f.s * Math.min(1, f.age * 1.5); pool.put(f.x, y0 + f.y, f.z, q, q * 1.2, q * f.l, f.a, f.b, 0, c); continue }
        const floor = 0.028 + vs.sedH * f.k
        if (this.stirE > 0.2) { const w = this.stirE * dt * 1.3; const x = f.x; f.x = x * Math.cos(w) - f.z * Math.sin(w); f.z = x * Math.sin(w) + f.z * Math.cos(w); f.y += (0.05 + f.k * (vs.L - 0.1) - f.y) * Math.min(1, this.stirE * dt * 0.7); f.a += dt * 3 }
        else if (f.y > floor) { f.y = Math.max(floor, f.y - f.v * dt); f.x += Math.sin(this.t * 1.3 + f.k * 50) * 0.012 * dt; f.a += dt * (s.sparkle ? 2.2 : 0.7); f.b += dt * (s.sparkle ? 1.6 : 0.3) } else settled++
        if (this.rate > 0.2 && f.y < vs.L - 0.05) f.y += (Math.random() - 0.4) * this.rate * dt * 0.25
        f.y = Math.min(f.y, vs.L - 0.012); const R = vs.at(f.y) * 0.95; const d = Math.hypot(f.x, f.z); if (d > R) { f.x *= R / d; f.z *= R / d }
        const q = f.s * Math.min(1, f.age * 2.5); pool.put(f.x, y0 + f.y, f.z, q, q * (s.sparkle ? 1 : 0.6), q, f.a, f.b, 0, c)
      }
      mix.lerp(c, list.length / (mw += list.length))
    }
    flk.end(); crys.end()
    const bottom = vs.at(0.06); const h = clamp(settled / 640 * 0.05 / (bottom * bottom), 0, vs.tube ? 0.3 : 0.12); vs.sedH += (h - vs.sedH) * Math.min(1, dt * 1.5)
    vs.sed.visible = vs.sedH > 0.006
    if (vs.sed.visible) { vs.sed.material.color.copy(mix); if (Math.abs(vs.sedH - (vs.sedG || 0)) > 0.003) { vs.sedG = vs.sedH; vs.sed.geometry.dispose(); const p = [[0, 0.022]]; for (let k = 0; k <= 6; k++) { const y = 0.022 + vs.sedH * k / 6; p.push([vs.at(y) * 0.985, y]) } p.push([0, 0.026 + vs.sedH]); vs.sed.geometry = LG(p) } }
  }

  // Siqib chiqarilgan metall boshqa metall bo'lakchasi ustida shoxlanib o'sadi ("kumush daraxt").
  dendrite(seeds, i) {
    const p = seeds[i % seeds.length].position; const b = (i * 7) % 17; const az = b * 2.399; const el = 0.15 + (b % 5) * 0.28; const t = Math.sqrt(i / 400) * (0.35 + Math.random() * 0.75); const side = (Math.random() - 0.5) * 0.07 * t; const d = 0.04 + t * (this.vs.tube ? 0.12 : 0.3)
    const x = p.x + Math.cos(az) * Math.cos(el) * d - Math.sin(az) * side; const z = p.z + Math.sin(az) * Math.cos(el) * d + Math.cos(az) * side; const y = clamp(p.y + Math.sin(el) * d + side * 0.4, 0.03, Math.max(0.04, this.vs.L - 0.02))
    const R = this.vs.at(y) * 0.95; const q = Math.hypot(x, z); const k = q > R ? R / q : 1
    return { fix: true, x: x * k, y, z: z * k, s: (this.vs.tube ? 0.007 : 0.011) + Math.random() * 0.011, l: 1 + Math.random() * 1.6, a: Math.random() * 6, b: Math.random() * 6, v: 0, k: 1, age: 0 }
  }

  // Kukun uyumlari, shakardan o'sadigan ko'mir ustuni va "vulqon" kuli.
  updateHeaps(dt) {
    const { vs, st, catalog } = this; const R = Math.random
    for (const [id, s] of Object.entries(catalog.species)) {
      if (!s.powder && !s.column) continue
      const n = st.sp[id] || 0; let h = this.heaps[id]
      if (!h) { if (n < 0.02) continue; const m = new THREE.Mesh(roughColumn(s.column !== 'carbon'), s.column === 'carbon' ? foamMaterial({ color: 0x1b1815, roughness: 0.5, bumpScale: 5, envMapIntensity: 0.9 }) : std(s.powder || s.color, { roughness: 0.95 })); vs.g.add(m); h = this.heaps[id] = { m, k: 0 } }
      const wet = s.powder && s.sol && st.vol > 0.4 && !(st.sp.SA > 0); h.k += ((wet ? 0 : n) - h.k) * Math.min(1, dt * (wet ? 1.6 : 4)); h.m.visible = h.k > 0.03
      const base = vs.at(0.05) * 0.97
      if (s.column === 'carbon') {
        const H = 0.04 + h.k * 0.38; h.m.scale.set(vs.at(0.3) * 0.96, H, vs.at(0.3) * 0.96); h.m.position.y = 0.03; h.m.rotation.z = Math.sin(h.k * 1.7) * 0.03
        if ((this.gasRates?.steam || 0) > 0.05) { if (R() < dt * 34) this.steam(0.28, vs.g.position.y + H + 0.02, 0.42); if (R() < dt * 5) this.audio.burst(900, 0.12, 0.06, 'bandpass', 300) }
      } else if (s.column === 'ash') { const q = Math.cbrt(h.k / 3); const w = vs.at(0.25) * (0.5 + 0.38 * Math.min(1, q)); h.m.scale.set(w, 0.05 + q * 0.42, w); h.m.position.y = 0.1 }
      else { const q = Math.cbrt(h.k / 4); h.m.scale.set(base * Math.min(1, 0.45 + q * 0.55), 0.03 + h.k * (vs.tube ? 0.09 : 0.035), base * Math.min(1, 0.45 + q * 0.55)); h.m.position.y = 0.03 }
      if (id === 'sugar' && st.sp.SA > 0.1) h.m.material.color.set('#fbfbf8').lerp(new THREE.Color('#5a3208'), clamp(1 - n / Math.max(1, st.added.sugar || 1), 0, 1))
    }
    const volc = catalog.rules.find((r) => r.sparks); const rate = volc && st.lit && st.sp.ADC > 0.01 ? clamp(st.sp.ADC * 0.9, 0.25, 1.4) : 0; this.volcano = rate
    if (rate) {
      const y = vs.g.position.y + 0.06 + 0.38 * Math.cbrt((st.sp.Cr2O3 || 0) / 3); this.flash.color.set('#ff8a2a'); this.flash.intensity = Math.max(this.flash.intensity, 1.6 + R())
      for (let i = 0; i < rate * dt * 110; i++) { const a = R() * 6.28; const v = 0.2 + R() * 0.9; this.fire.add({ x: Math.cos(a) * 0.05, y, z: Math.sin(a) * 0.05, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + R() * 2.2, s0: 0.05, s1: 0.012, a: 1, life: 0.35 + R() * 0.7, c0: '#ffe9a8', c1: '#ff3c0a', g: 4.6, fin: 0.01, floor: 0.01 }) }
      if (R() < dt * 30) this.fire.add({ x: (R() - 0.5) * 0.1, y, z: (R() - 0.5) * 0.1, vy: 0.3, s0: 0.3, s1: 0.16, a: 0.75, life: 0.3, c0: '#ff9a3a', c1: '#ff2a00' })
      for (let i = 0; i < rate * dt * 60; i++) if (R() < 0.8) { const a = R() * 6.28; const v = 0.15 + R() * 0.75; this.ash.add({ x: 0, y, z: 0, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + R() * 1.4, g: 3.2, drag: 0.8, bounce: 0, sx: 0.6 + R(), sy: 0.6 + R(), sz: 0.6 + R(), col: this.ashC ||= new THREE.Color('#47763d') }) }
      if (R() < dt * 9) this.steam(0.05, y + 0.1, 0.25)
    }
  }

  // Gazlar: pufakchalar, ko'pik, bug', rangli gaz, qaynash va yonish.
  updateGas(dt, col) {
    const { vs, st, catalog } = this; const R = Math.random; const oy = vs.g.position.y; const wet = vs.liq.visible && this.vis > 0.15
    this.boilT = Math.max(0, (this.boilT || 0) - dt); const boil = wet && (this.boilT > 0 || (st.T > 96 && this.heating)) ? 1 : 0
    const soapy = (st.sp.soap || 0) + (this.pending.soap || 0) > 0.15
    this.bacc = Math.min(30, (this.bacc || 0) + (wet ? Math.min(170, this.rate * 95) : 0) * dt)
    const src = Object.values(this.pieces).flatMap((p) => p.meshes.filter((m) => m.visible))
    while (this.bacc >= 1) { this.bacc -= 1; const p = src.length ? src[R() * src.length | 0].position : null; const a = R() * 6.28; const y = p ? p.y : 0.04 + R() * R() * Math.max(0.02, vs.L - 0.1); const d = Math.sqrt(R()) * vs.at(y) * 0.9; this.bubbles.emit(p ? { x: p.x + Math.cos(a) * 0.04, y: p.y + (R() - 0.3) * 0.05, z: p.z + Math.sin(a) * 0.04 } : { x: Math.cos(a) * d, y, z: Math.sin(a) * d }) }
    if (boil) for (let i = 0; i < dt * 38; i++) { const a = R() * 6.28; const d = Math.sqrt(R()) * vs.at(0.05) * 0.8; if (R() < 0.8) this.bubbles.emit({ x: Math.cos(a) * d, y: 0.04, z: Math.sin(a) * d }, (vs.tube ? 0.012 : 0.02) + R() * 0.018) }
    // Ko'pik qatlami: gaz tez chiqsa ko'tariladi, sekinlashsa so'nadi. Idish devoriga moslashadi, tashqariga chiqmaydi.
    const ft = soapy ? 0 : clamp((this.rate - 0.1) * 0.75, 0, 0.9) * Math.min(1, this.vis / 1.5) / (vs.type === 'kolba' ? 1 : 0.8); this.foamH += (ft - this.foamH) * Math.min(1, dt * (ft > this.foamH ? 3.2 : 1.1))
    const thick = soapy && this.thick.in.length > 2 && this.thick.fill > vs.L + 0.02; const top = thick ? Math.min(vs.mouth + 0.02, this.thick.fill) : Math.min(vs.maxL + 0.015, vs.L + this.foamH); vs.foam.visible = thick || (wet && this.foamH > 0.015)
    if (vs.foam.visible) {
      const key = `${vs.L.toFixed(2)}:${top.toFixed(2)}`; vs.foam.material.opacity = thick ? 0.97 : clamp(this.foamH * 4, 0, 0.66)
      if (key !== vs.foamKey) { vs.foamKey = key; vs.foam.geometry.dispose(); const p = []; for (let k = 0; k <= 8; k++) { const y = vs.L + (top - vs.L) * k / 8; p.push([vs.at(y) * 0.985, y]) } p.push([vs.at(top) * 0.6, top + 0.012], [0, top + 0.016]); vs.foam.geometry = LG(p); const uv = vs.foam.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (vs.tube ? 2 : 5), uv.getY(k) * Math.max(0.3, (top - vs.L) * 2.2)) }
      if (col) vs.foam.material.color.set('#ffffff').lerp(this.tmpC ||= new THREE.Color(), 0); if (col) { this.tmpC.set(col.c); vs.foam.material.color.lerp(this.tmpC, 0.16) }
    }
    vs.shape.L = vs.L; this.bubbles.update(dt, vs.shape, oy, vs.foam.visible && !thick ? top - vs.L : 0, this.t, wet)
    if (!soapy && vs.L + this.foamH > vs.maxL + 0.02) {
      st.spilled += dt * 0.4; if (!this.foamWarned) { this.foamWarned = true; this.onFired?.(['@foam']) }
      if (R() < dt * 34 && this.thick.out.length < 200) { const a = R() * 6.28; const r = vs.out(vs.mouth); this.thick.out.push({ x: Math.cos(a) * r, y: oy + vs.mouth, z: Math.sin(a) * r, vx: Math.cos(a) * 0.3, vy: 0.1, vz: Math.sin(a) * 0.3, r: 0.02, R: 0.035 + R() * 0.03, rot: R() * 6, col: new THREE.Color('#ffffff'), age: 11 }) }
    }
    if (soapy || this.thick.total) { if (!this.foamTint) this.foamTint = new THREE.Color(); this.foamTint.set(col?.c || '#ffffff').lerp(new THREE.Color(st.sp.I > 0.1 ? '#e8c98a' : '#dff0fa'), 0.6); this.thick.update(dt, vs.shape, oy, soapy ? sum(this.gasRates) : 0, this.foamTint, this.t); if (this.thick.out.length > 4 && st.T > 50 && R() < dt * 9) { const b = this.thick.out[R() * this.thick.out.length | 0]; this.smoke.add({ x: b.x, y: b.y + 0.08, z: b.z, vy: 0.28, s0: 0.08, s1: 0.45, a: 0.2, life: 1.8, c0: '#f4f7f9', curl: 0.3, drag: 0.4 }) } }
    // Bug' va rangli gazlar.
    const hot = wet ? clamp((st.T - 58) / 40, 0, 1) : 0; if (R() < dt * (hot * 11 + boil * 12)) this.steam(vs.at(vs.mouth) * 0.6, oy + vs.mouth, 0.16 + hot * 0.18)
    let hz = 0
    for (const [id, g] of Object.entries(catalog.gases)) {
      const rate = this.gasRates[id] || 0; if (!g.color) continue
      const head = st.head[id] || 0; if (head > hz) { hz = head; vs.haze.material.color.set(g.color) }
      if (rate > 0.02 || head > 0.3) for (let i = 0; i < dt * Math.min(46, 6 + rate * 70); i++) {
        if (R() > 0.75) continue
        const a = R() * 6.28; const inside = R() < 0.45 && !vs.china; const y = inside ? vs.L + R() * Math.max(0.02, vs.mouth - vs.L) : vs.mouth; const d = R() * vs.at(y) * 0.6
        this.smoke.add(inside ? { x: Math.cos(a) * d, y: oy + y, z: Math.sin(a) * d, vy: 0.12, s0: 0.08, s1: vs.at(y) * 1.5, a: 0.4, life: 1.2, c0: g.color, drag: 1, keep: (p) => { if (p.y > oy + vs.mouth) p.y = oy + vs.mouth } }
          : { x: Math.cos(a) * d, y: oy + y, z: Math.sin(a) * d, vx: Math.cos(a) * 0.2, vz: Math.sin(a) * 0.2, vy: 0.3 + Math.min(0.5, rate * 0.4), s0: 0.12, s1: 0.75, a: 0.42, life: 2.6 + R() * 2, c0: g.color, g: 0.42, drag: 0.9, curl: 0.25, floor: 0.12, keep: (p) => { const q = Math.hypot(p.x, p.z); const o = vs.out(clamp(p.y - oy, 0, vs.mouth)) + 0.05; if (p.y < oy + vs.mouth && q < o) { p.x *= o / Math.max(q, 0.01); p.z *= o / Math.max(q, 0.01) } } })
      }
    }
    vs.haze.visible = hz > 0.03; vs.haze.material.opacity = clamp(hz * 0.32, 0, 0.5)
    // Yonayotgan suyuqlik.
    this.blazeT = Math.max(0, this.blazeT - dt); const burning = st.lit && catalog.rules.find((r) => r.fire && Object.keys(r.in).every((k) => (st.sp[k] || 0) + (this.pending[k] || 0) > 0.05))
    this.blazeK += ((burning || this.blazeT > 0 ? 1 : 0) - this.blazeK) * Math.min(1, dt * 4); const B = this.blaze; B.m.visible = this.blazeK > 0.03
    if (B.m.visible) { const r = vs.at(vs.L) * 2.5; B.w = r; B.h = Math.max(0.5, r * 1.15); B.m.position.set(0, oy + vs.L - 0.02, 0); B.size(this.blazeK); const na = st.sp.Na > 0.1; B.color(na ? FLAMES.Na : burning?.fire || null); B.update(dt, this.cam); this.flash.color.set(na ? FLAMES.Na : burning?.fire || '#ffb060'); this.flash.intensity = Math.max(this.flash.intensity, 1.8 + R() * 0.5); if (burning?.smoky && R() < dt * 26) this.smoke.add({ x: 0, y: oy + vs.L + B.h * 0.7, z: 0, vy: 0.7, s0: 0.14, s1: 0.8, a: 0.55, life: 2.2, c0: '#2b2826', c1: '#6b6764', curl: 0.5, drag: 0.4 }) }
    this.audio.levels({ fizz: Math.min(1, this.rate * 0.9) + (this.floats.length && st.vol > 0.3 ? 0.5 : 0), boil: boil * 0.8, fire: this.blazeK + (this.volcano ? 0.8 : 0) + (this.heating ? 0.15 : 0), pour: this.pouring })
  }

  // Idish yorilgandan keyin: faqat tutun, siniqlar va shishalar harakatda.
  afterBreak(dt) {
    this.audio.levels({}); this.foamH = 0; this.lamp.position.lerp(BURNER_HOME, Math.min(1, dt * 5)); this.lampShadow.position.set(this.lamp.position.x, 0.003, this.lamp.position.z); this.glow.position.set(this.lamp.position.x, 0.85, this.lamp.position.z); this.tripod.visible = false; this.rod.visible = false; this.stream.visible = false; this.blaze.m.visible = false; this.hintRing.visible = false
    this.bubbles.clear(); this.bubbles.pool.begin(); this.bubbles.pool.end(); this.flk.begin(); this.flk.end(); this.crys.begin(); this.crys.end(); this.scorch.material.opacity = 0.85
    if (Math.random() < dt * 5) this.smoke.add({ x: (Math.random() - 0.5) * 0.4, y: 0.05, z: (Math.random() - 0.5) * 0.4, vy: 0.3, s0: 0.1, s1: 0.6, a: 0.16, life: 2.5, c0: '#cfd4d8', curl: 0.3, drag: 0.4 })
    this.updateBottles(dt)
    this.tickT = (this.tickT || 0) + dt
    if (this.tickT > 0.15) { this.tickT = 0; const { st } = this; this.onTick?.({ st: { ...st, added: { ...st.added }, sp: { ...st.sp }, gas: { ...st.gas }, tests: { ...st.tests }, flames: { ...st.flames } }, T: ROOM, ph: null, mixed: false, calm: false, heating: false }) }
  }

  updateHint() {
    const h = this.hint; const ring = this.hintRing
    ring.visible = Boolean(h)
    if (!h) return
    const b = this.bottles.find((x) => x.id === (h.startsWith('flame:') ? h.slice(6) : h))
    let p = V(0, 0, 0); let s = this.vs.ring
    if (h === 'heat') { p = this.heating ? V(0, 0, 0) : this.lamp.position; s = 1.2 }
    else if (b && this.drag?.b !== b && !(this.sel === b && this.pourHold)) { p = b.g.position; s = 1 }
    else if (!b && h !== 'stir') { ring.visible = false; return }
    ring.position.set(p.x, 0.02, p.z); ring.scale.setScalar(s * (1 + (this.reducedMotion ? 0 : 0.08 * Math.sin(this.t * 5))))
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.resizeObserver.disconnect(); this.viewObserver?.disconnect()
    this.stage.removeEventListener('pointerdown', this.onDown, true)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    this.canvas.removeEventListener('touchstart', this.blockTouch)
    this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    this.canvas.removeEventListener('touchmove', this.blockTouch)
    this.ctl.dispose(); this.audio.close(); this.env.dispose()
    this.renderer.dispose()
    this.labelsEl.innerHTML = ''
  }
}
