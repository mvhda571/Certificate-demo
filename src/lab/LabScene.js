// Kimyo laboratoriyasining 3D sahnasi (three.js). O'yin mantig'i (vazifalar, xatolar, saqlash) sahifada;
// bu yer faqat ko'rinish, barmoq bilan boshqarish va vaqt bo'yicha boradigan kimyo (engine.js) bilan shug'ullanadi.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { colorOf, makeState, phOf, pour, react } from './engine.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
const PI = Math.PI
const BPOS = [V(-1.3, 0, 0.6), V(1.25, 0, 0.6), V(1.6, 0, -0.4), V(-1.15, 0, -0.45)]
const BURNER_HOME = V(-1.9, 0, -0.85)
const LIFT = 0.66

const glass = new THREE.MeshPhysicalMaterial({ color: 0xeef7ff, transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false })
const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...(o || {}) })
const liqM = (c, o) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.25, depthWrite: false, side: THREE.DoubleSide })
const LG = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), 36)
const gl = (m, o) => { m.renderOrder = o; return m }
const hitM = new THREE.MeshBasicMaterial({ visible: false })
const arc = (r, y0) => { const p = []; for (let a = 0; a <= 8; a++) { const t = -PI / 2 + a / 8 * PI / 2; p.push([r * Math.cos(t), y0 + r + r * Math.sin(t)]) } return p }
const fr = (y) => (y < 0.12 ? 0.57 : y < 0.85 ? 0.57 - 0.38 * (y - 0.12) / 0.73 : 0.17)

let shadowTexture
function shadowTex() {
  if (shadowTexture) return shadowTexture
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(20,30,70,.42)'); g.addColorStop(1, 'rgba(20,30,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64)
  shadowTexture = new THREE.CanvasTexture(c)
  return shadowTexture
}
const shadow = (parent, x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(x, 0.003, z); parent.add(m); return m }

function vesselDef(type) {
  if (type === 'kolba') return { name: 'Kolba', base: 0, minL: 0.1, fullL: 1.02, maxL: 1.3, mouth: 1.38, label: 1.55, surfR: (L) => fr(L) * 0.9, inner: 0.5, ring: 1.9,
    glass: [[0, 0], [0.55, 0], [0.6, 0.04], [0.6, 0.12], [0.2, 0.85], [0.16, 0.95], [0.16, 1.35], [0.2, 1.38]],
    prof: (L) => { const p = [[0, 0.02], [0.55, 0.02], [0.57, 0.1]]; if (L > 0.12) { if (L <= 0.85) p.push([fr(L) * 0.96, L]); else p.push([fr(0.85) * 0.96, 0.85], [0.15, L]) } p.push([0, L]); return p } }
  if (type === 'probirka') { const r = 0.15 * 0.86; return { name: 'Probirka', base: 0.3, minL: 0.16, fullL: 1.15, maxL: 1.27, mouth: 1.3, label: 1.52, surfR: () => r * 0.95, inner: r * 0.8, ring: 0.9, tube: true,
    glass: arc(0.15, 0).concat([[0.15, 1.3], [0.177, 1.32]]), prof: (L) => arc(r, 0.012).concat([[r, Math.max(L, r + 0.02)], [0, Math.max(L, r + 0.02)]]) } }
  return { name: 'Kimyoviy stakan', base: 0, minL: 0.06, fullL: 0.88, maxL: 0.92, mouth: 0.98, label: 1.12, surfR: () => 0.39, inner: 0.34, ring: 1.45,
    glass: [[0, 0], [0.42, 0], [0.44, 0.03], [0.44, 0.95], [0.47, 0.98]], prof: (L) => [[0, 0.02], [0.41, 0.02], [0.42, 0.05], [0.42, L], [0, L]] }
}

export class LabScene {
  constructor({ canvas, stage, labels, catalog, onAction, onFired, onTick, onHint }) {
    Object.assign(this, { canvas, stage, labelsEl: labels, catalog, onAction, onFired, onTick, onHint })
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.scene = new THREE.Scene()
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 60)
    this.ctl = new OrbitControls(this.cam, canvas)
    Object.assign(this.ctl, { enableDamping: true, enablePan: false, minDistance: 2, maxDistance: 9, maxPolarAngle: 1.38, minPolarAngle: 0.3 })
    this.parts = []; this.labelList = []; this.bottles = []
    this.stirE = 0; this.stirHold = false; this.pourHold = false; this.heating = false
    this.sel = null; this.drag = null; this.stirD = null; this.hint = null; this.t = 0
    this.buildRoom()
    this.bindPointer()
    this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(stage); this.resize()
    const [p, t] = this.viewOf(); this.cam.position.copy(p); this.ctl.target.copy(t)
    this.last = performance.now()
    this.frame = this.frame.bind(this)
    this.raf = requestAnimationFrame(this.frame)
  }

  buildRoom() {
    const s = this.scene
    s.add(new THREE.HemisphereLight(0xffffff, 0x9aa8c8, 0.85 * PI))
    const sun = new THREE.DirectionalLight(0xffffff, 0.7 * PI); sun.position.set(3, 6, 4); s.add(sun)
    const fill = new THREE.DirectionalLight(0xc8d8ff, 0.35 * PI); fill.position.set(-4, 3, -2); s.add(fill)
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.12, 2.6), std(0xf2f4f9, { roughness: 0.4 })); top.position.set(0, -0.06, 0); s.add(top)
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
    const flame = new THREE.Group(); flame.position.y = 0.6; lamp.add(flame); this.flame = flame
    const fo = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); fo.position.y = 0.15; fo.renderOrder = 5; flame.add(fo)
    const fi = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x3f7dff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); fi.position.y = 0.07; fi.renderOrder = 6; flame.add(fi)
    const lampHit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10), hitM); lampHit.position.y = 0.45; lampHit.userData.burner = 1; lamp.add(lampHit); this.lampHit = lampHit
    this.lampShadow = shadow(s, BURNER_HOME.x, BURNER_HOME.z, 1.1, 1.1)
    this.glow = new THREE.PointLight(0xffa040, 1.6, 2.2, 1); s.add(this.glow)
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
    this.bubG = new THREE.SphereGeometry(1, 10, 8); this.bubM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 0.1, depthWrite: false })
    this.flkG = new THREE.IcosahedronGeometry(0.02, 0); this.pieceG = new THREE.DodecahedronGeometry(0.045, 0)
    this.dropG = new THREE.SphereGeometry(0.028, 12, 10); this.ringG = new THREE.RingGeometry(0.02, 0.034, 24)
    this.mats = new Map()
  }

  mat(color, metal) {
    const key = color + (metal ? 'm' : '')
    if (!this.mats.has(key)) this.mats.set(key, std(color, metal ? { metalness: 0.85, roughness: 0.35 } : { roughness: 0.75 }))
    return this.mats.get(key)
  }

  // Yangi tajriba: idish turi va stoldagi reaktivlar.
  load({ vessel, reagents }) {
    if (this.set) this.scene.remove(this.set)
    for (const p of this.parts) this.scene.remove(p.m)
    this.parts = []; this.bottles = []; this.labelsEl.innerHTML = ''; this.labelList = []
    this.sel = null; this.drag = null; this.stirD = null; this.stirE = 0; this.heating = false; this.pourHold = false
    this.set = new THREE.Group(); this.scene.add(this.set)
    this.st = makeState(this.catalog, vessel); this.pending = {}; this.rate = 0; this.foamH = 0; this.foamWarned = false
    this.pieces = {}; this.flakes = {}; this.vis = 0
    this.buildVessel(vessel)
    this.setReagents(reagents)
    this.label('Spirtovka', () => this.lamp.position.clone().add(V(0, 1.02, 0)), null, () => this.hint === 'heat')
    this.label('H₂ ↑', () => V(0.36, this.vs.g.position.y + this.vs.label + 0.12, 0), () => (this.gasRates?.H2 || 0) > 0.03)
    this.label('CO₂ ↑', () => V(0.36, this.vs.g.position.y + this.vs.label + 0.12, 0), () => (this.gasRates?.CO2 || 0) > 0.03)
    this.label('O₂ ↑', () => V(0.36, this.vs.g.position.y + this.vs.label + 0.12, 0), () => (this.gasRates?.O2 || 0) > 0.03)
    this.fly()
  }

  setReagents(ids) {
    for (const b of this.bottles) { this.set.remove(b.g); this.set.remove(b.sh); b.lb.el.remove(); this.labelList = this.labelList.filter((l) => l !== b.lb) }
    this.bottles = ids.slice(0, BPOS.length).map((id, k) => this.makeBottle(id, BPOS[k]))
    if (this.sel && !this.bottles.includes(this.sel)) this.sel = null
  }

  buildVessel(type) {
    const d = vesselDef(type); const g = new THREE.Group(); this.set.add(g)
    g.position.y = d.base
    g.add(gl(new THREE.Mesh(LG(d.glass), glass), 3))
    if (type === 'stakan') for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(k % 2 ? 0.08 : 0.15, 0.014, 0.01), std(0x5b6b8f)); m.position.set(-0.12, 0.2 + k * 0.18, 0.446); g.add(m) }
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
    d.disc = gl(new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })), 2); d.disc.rotation.x = -PI / 2; g.add(d.disc)
    d.foam = gl(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 0.9, depthWrite: false })), 2); d.foam.visible = false; g.add(d.foam)
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, d.mouth + 0.1, 12), hitM); hit.position.y = (d.mouth + 0.1) / 2; hit.userData.vessel = 1; g.add(hit); d.hit = hit
    d.pud = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: 0xd6eaff, transparent: true, opacity: 0.6, roughness: 0.15, depthWrite: false }))
    d.pud.rotation.x = -PI / 2; d.pud.position.set(0.55, 0.004, 0.45); d.pud.visible = false; this.set.add(d.pud)
    d.sh = shadow(this.set, 0, 0, d.tube ? 0.9 : 1.6, d.tube ? 0.9 : 1.6)
    this.vs = d
    this.label(d.name, () => V(0, this.vs.g.position.y + d.label, 0), null, () => this.hint === 'stir')
  }

  makeBottle(id, pos) {
    const R = this.catalog.reagents[id]; const g = new THREE.Group(); g.position.copy(pos); this.set.add(g); let my
    if (R.kind === 'solid') {
      my = 0.4
      g.add(gl(new THREE.Mesh(LG([[0, 0], [0.2, 0], [0.21, 0.02], [0.21, 0.3], [0.17, 0.34], [0.17, 0.4]]), glass), 3))
      const sp = this.catalog.species[Object.keys(R.adds)[0]]
      for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(this.pieceG, this.mat(sp.piece, sp.metal)); m.position.set(Math.cos(k * 2.1) * 0.09, 0.05 + (k % 3) * 0.05, Math.sin(k * 2.1) * 0.09); g.add(m) }
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.213, 0.213, 0.08, 28, 1, true), std(R.band)); band.position.y = 0.18; g.add(band)
    } else {
      my = 0.6
      g.add(gl(new THREE.Mesh(LG([[0, 0], [0.15, 0], [0.16, 0.02], [0.16, 0.36], [0.1, 0.44], [0.06, 0.48], [0.06, 0.58], [0.075, 0.6]]), glass), 3))
      g.add(gl(new THREE.Mesh(LG([[0, 0.02], [0.145, 0.02], [0.15, 0.04], [0.15, 0.3], [0, 0.3]]), liqM(R.col, 0.7)), 1))
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.1, 28, 1, true), std(R.band)); band.position.y = 0.2; g.add(band)
    }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 10), hitM); hit.position.y = 0.4; g.add(hit)
    const b = { id, R, g, my, home: pos.clone(), sh: shadow(this.set, pos.x, pos.z, 0.7, 0.7), hit, tick: 0.15, tapT: 0, tapN: 0 }
    hit.userData.bottle = b
    b.lb = this.label(R.f, () => b.g.localToWorld(V(0, b.my + 0.22, 0)), null, () => this.sel === b || this.hint === id)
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
    if (on) this.onAction?.({ type: 'heat' })
  }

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
    b.g.updateMatrixWorld()
    const from = b.g.localToWorld(V(0, b.my, 0))
    if (b.R.kind === 'solid') {
      const speciesId = Object.keys(b.R.adds)[0]; const sp = this.catalog.species[speciesId]
      const m = new THREE.Mesh(this.pieceG, this.mat(sp.piece, sp.metal))
      const list = (this.pieces[speciesId] ||= { meshes: [], made: 0 })
      const k = Object.values(this.pieces).reduce((a, p) => a + p.meshes.length, 0); const a = k * 2.3; const rr = Math.min(this.vs.inner * 0.6, k < 3 ? 0.05 : 0.08)
      const local = V(Math.cos(a) * rr, 0.05 + Math.floor(k / 4) * 0.055, Math.sin(a) * rr)
      list.made += 1
      this.fall(m, from, V(local.x, this.vs.g.position.y + local.y, local.z), 0.45, () => {
        const pm = new THREE.Mesh(this.pieceG, this.mat(sp.piece, sp.metal)); pm.position.copy(local); pm.rotation.set(a, a * 2, 0); this.vs.g.add(pm); list.meshes.push(pm)
        if (this.st.vol > 0.02) this.ripple(0, this.surfaceY(), 0)
      })
    } else {
      for (let k = 0; k < 4; k++) setTimeout(() => {
        if (!this.vs) return
        const d = gl(new THREE.Mesh(this.dropG, liqM(b.R.col, 0.9)), 2)
        this.fall(d, b.g.localToWorld(V(0, b.my, 0)), V((Math.random() - 0.5) * 0.06, this.surfaceY(), (Math.random() - 0.5) * 0.06), 0.3, () => this.ripple(0, this.surfaceY(), 0))
      }, k * 70)
    }
    pour(this.catalog, this.st, b.id, this.pending)
    this.lastPoured = b.id
    this.onAction?.({ type: 'pour', r: b.id })
  }

  bindPointer() {
    const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const plane = new THREE.Plane(V(0, 1, 0), -0.9); const hp = V(0, 0, 0)
    const setRay = (e) => { const r = this.canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, this.cam) }
    this.onDown = (e) => {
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

  viewOf() { const tt = V(0, 0.75, 0); const pp = V(0.15, 2.4, 4.4); const a = this.cam.aspect; const f = a < 1.35 ? Math.min(2, 1.35 / a) : 1; return [pp.sub(tt).multiplyScalar(f).add(tt), tt] }
  fly() { const [p1, t1] = this.viewOf(); if (this.reducedMotion) { this.cam.position.copy(p1); this.ctl.target.copy(t1); return } this.flyT = { p0: this.cam.position.clone(), t0: this.ctl.target.clone(), p1, t1, k: 0 } }
  resize() { this.W = this.stage.clientWidth; this.H = this.stage.clientHeight; this.renderer.setSize(this.W, this.H, false); this.cam.aspect = this.W / Math.max(1, this.H); this.cam.updateProjectionMatrix() }

  // Bir kadr: kimyo, ko'rinish va yorliqlar.
  frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now; this.t += dt; this.dt = dt
    if (this.flyT) { const f = this.flyT; f.k = Math.min(1, f.k + dt / 0.9); const k = f.k < 0.5 ? 2 * f.k ** 2 : 1 - ((2 - 2 * f.k) ** 2) / 2; this.cam.position.lerpVectors(f.p0, f.p1, k); this.ctl.target.lerpVectors(f.t0, f.t1, k); if (f.k >= 1) this.flyT = null }
    if (!this.reducedMotion) { const f = 1 + 0.12 * Math.sin(this.t * 13) + 0.06 * Math.sin(this.t * 31.7); const s = 1 / Math.sqrt(f); this.flame.scale.set(s, f, s) }
    if (this.vs) this.update(dt)
    for (let i = this.parts.length - 1; i >= 0; i--) if (!this.parts[i].up(dt)) { this.scene.remove(this.parts[i].m); this.parts.splice(i, 1) }
    this.ctl.update(); this.renderer.render(this.scene, this.cam)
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
    this.raf = requestAnimationFrame(this.frame)
  }

  update(dt) {
    const { vs, st, catalog } = this
    if (this.stirHold) this.stirE = Math.max(this.stirE, 2)
    this.stirE *= Math.exp(-2.2 * dt)
    // Aralashmagan qism asta (aralashtirsa tez) eritmaga o'tadi.
    const f = Math.min(1, (0.12 + this.stirE * 1.6) * dt)
    for (const id of Object.keys(this.pending)) { const m = this.pending[id] * f; st.sp[id] = (st.sp[id] || 0) + m; this.pending[id] -= m; if (this.pending[id] < 1e-4) { st.sp[id] = (st.sp[id] || 0) + this.pending[id]; delete this.pending[id] } }
    const res = react(catalog, st, { dt, heat: this.heating, stir: this.stirE })
    if (res.fired.length) this.onFired?.(res.fired)
    this.gasRates = Object.fromEntries(Object.entries(res.gas).map(([k, v]) => [k, v / Math.max(dt, 1e-3)]))
    this.rate += (sum(this.gasRates) - this.rate) * Math.min(1, dt * 4)
    // Isitish: idish uchoyoqqa ko'tariladi, spirtovka ostiga suriladi.
    const lift = this.heating ? Math.max(0, LIFT - vs.base) : 0
    vs.g.position.y += (vs.base + lift - vs.g.position.y) * Math.min(1, dt * 6)
    if (this.clamp) this.clamp.position.y = vs.g.position.y + 0.8
    this.tripod.visible = this.heating && !vs.tube
    const lampTarget = this.heating ? V(0, 0, 0) : BURNER_HOME
    this.lamp.position.lerp(lampTarget, Math.min(1, dt * 5)); this.lampShadow.position.set(this.lamp.position.x, 0.003, this.lamp.position.z)
    this.glow.position.set(this.lamp.position.x, 0.85, this.lamp.position.z); this.glow.intensity = 1.4 + (this.reducedMotion ? 0 : 0.3 * Math.sin(this.t * 17))
    vs.g.rotation.z = this.reducedMotion ? 0 : Math.sin(this.t * 16) * Math.min(0.09, this.stirE * 0.035)
    this.updateBottles(dt)
    // Suyuqlik sathi va rangi.
    const pendingTotal = sum(this.pending)
    this.vis += (st.vol - this.vis) * Math.min(1, dt * 6)
    vs.liq.visible = this.vis > 0.02
    const L = vs.minL + clamp(this.vis / st.cap, 0, 1) * (vs.fullL - vs.minL)
    if (Math.abs(L - vs.L) > 0.004) { vs.L = L; vs.liq.geometry.dispose(); vs.liq.geometry = LG(vs.prof(L)) }
    const ph = phOf(st); const col = colorOf(catalog, st, ph)
    if (col) { vs.liq.material.color.set(col.c); vs.liq.material.opacity = col.o }
    vs.disc.visible = vs.liq.visible && pendingTotal > 0.05
    if (vs.disc.visible) { const lc = colorOf(catalog, { vol: Math.max(1, pendingTotal), sp: this.pending }, ph); if (lc) vs.disc.material.color.set(lc.c); vs.disc.material.opacity = clamp(pendingTotal * 0.5, 0, 0.75); vs.disc.position.y = vs.L + 0.006; vs.disc.scale.setScalar(vs.surfR(vs.L)); vs.disc.rotation.z += dt * (0.5 + this.stirE * 4) }
    this.rod.visible = vs.liq.visible && this.stirE > 0.3
    if (this.rod.visible) { const a = this.t * 6; const r = vs.inner * 0.5; this.rod.position.set(Math.cos(a) * r, vs.g.position.y + 0.65, Math.sin(a) * r); this.rod.rotation.set(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12) }
    this.updateSolids(dt)
    // Gaz: pufakchalar va ko'pik.
    this.spawnBubbles(dt)
    const ft = clamp((this.rate - 0.25) * 1.1, 0, 0.8); this.foamH += (ft - this.foamH) * Math.min(1, dt * 2)
    vs.foam.visible = this.foamH > 0.01 && vs.liq.visible
    if (vs.foam.visible) { const r = vs.surfR(vs.L) * 0.98; vs.foam.scale.set(r, Math.max(0.001, this.foamH), r); vs.foam.position.y = vs.L + this.foamH / 2 }
    if (vs.L + this.foamH > vs.maxL) { st.spilled += dt * 0.4; if (!this.foamWarned) { this.foamWarned = true; this.onFired?.(['@foam']) } }
    if (st.spilled > 0) { vs.pud.visible = true; vs.pud.scale.setScalar(0.15 + Math.sqrt(st.spilled) * 0.28); if (col) vs.pud.material.color.set(col.c) }
    vs.sh.position.y = 0.003
    // Ishora halqasi.
    this.updateHint()
    this.tickT = (this.tickT || 0) + dt
    if (this.tickT > 0.15) {
      this.tickT = 0
      this.onTick?.({ st: { added: { ...st.added }, sp: { ...st.sp }, gas: { ...st.gas }, vol: st.vol, cap: st.cap, heated: st.heated, spilled: st.spilled }, ph, mixed: pendingTotal < 0.15, calm: this.rate < 0.02 && pendingTotal < 0.15, heating: this.heating })
    }
  }

  updateBottles(dt) {
    const { vs } = this
    for (const b of this.bottles) {
      let tp = b.home; let tr = 0; const dragging = this.drag?.b === b; b.tapT = Math.max(0, b.tapT - dt)
      if (dragging) { const pt = this.drag.pt; tp = pt ? V(clamp(pt.x, -2.6, 2.6), 0.5, clamp(pt.z, -1.1, 1.2)) : b.g.position; this.drag.over = Boolean(pt) && Math.hypot(pt.x, pt.z) < 0.7 }
      else if (this.sel === b) tp = V(b.home.x, 0.3, b.home.z)
      const pouring = dragging ? this.drag.over : this.sel === b && (this.pourHold || b.tapT > 0)
      if (pouring) { tr = -1.9; tp = V(-0.02 - 0.946 * b.my, vs.g.position.y + vs.mouth + 0.14 + 0.323 * b.my, 0) }
      b.g.position.lerp(tp, 1 - Math.exp(-dt * 14)); b.g.rotation.z += (tr - b.g.rotation.z) * (1 - Math.exp(-dt * 10))
      b.sh.position.set(b.g.position.x, 0.003, b.g.position.z); b.sh.material.opacity = clamp(1 - b.g.position.y * 1.2, 0, 1)
      if (pouring && Math.abs(b.g.rotation.z - tr) < 0.25) {
        const once = !dragging && !this.pourHold
        if (!once || b.tapN > 0) { b.tick -= dt; if (b.tick <= 0) { this.pourFrom(b); b.tick = 0.7; if (dragging) this.drag.poured = 1; if (once) { b.tapN = 0; b.tapT = Math.min(b.tapT, 0.35) } } }
      } else b.tick = 0.15
    }
  }

  // Qattiq bo'laklar eriydi (kichrayadi), cho'kmalar paydo bo'ladi yoki kislotada yo'qoladi.
  updateSolids(dt) {
    const { vs, st, catalog } = this
    for (const [id, p] of Object.entries(this.pieces)) {
      const frac = p.made ? Math.cbrt(clamp((st.sp[id] || 0) / p.made, 0, 1)) : 1
      for (const m of p.meshes) { m.scale.setScalar(Math.max(0.001, frac)); m.visible = frac > 0.05 }
    }
    let total = 0
    for (const [id, s] of Object.entries(catalog.species)) {
      if (!s.flake) continue
      const list = (this.flakes[id] ||= [])
      const want = Math.min(120 - total, Math.round((st.sp[id] || 0) * 16))
      total += Math.max(0, want)
      let n = 0
      while (list.length < want && n < 3) {
        n++
        const m = gl(new THREE.Mesh(this.flkG, this.mat(s.flake)), 2)
        const a = Math.random() * 6.28; const r = Math.sqrt(Math.random()) * vs.inner * 0.9
        m.position.set(Math.cos(a) * r, vs.L - 0.03, Math.sin(a) * r); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); m.scale.set(1, 0.45 + Math.random() * 0.4, 1)
        vs.g.add(m)
        const fl = (vs.tube ? 0.05 : 0.035) + Math.random() * 0.03 + list.length / 120 * 0.07
        list.push({ m, v: 0.06 + Math.random() * 0.08, fl })
      }
      while (list.length > Math.max(0, want)) { const f = list.pop(); vs.g.remove(f.m) }
      for (const f of list) {
        const o = f.m.position
        if (o.y > f.fl) { o.y = Math.max(f.fl, o.y - f.v * dt); f.m.rotation.x += dt }
        if (this.stirE > 0.2) { const sw = this.stirE * dt * 0.6; const x = o.x; const z = o.z; o.x = x * Math.cos(sw) - z * Math.sin(sw); o.z = x * Math.sin(sw) + z * Math.cos(sw); o.y = Math.min(vs.L - 0.03, o.y + this.stirE * dt * 0.05) }
      }
    }
  }

  spawnBubbles(dt) {
    const { vs } = this
    this.bacc = (this.bacc || 0) + Math.min(45, this.rate * 60) * dt
    const sources = Object.values(this.pieces).flatMap((p) => p.meshes.filter((m) => m.visible))
    while (this.bacc >= 1) {
      this.bacc -= 1
      const src = sources.length ? sources[Math.random() * sources.length | 0].position : V((Math.random() - 0.5) * vs.inner, 0.08, (Math.random() - 0.5) * vs.inner)
      const m = gl(new THREE.Mesh(this.bubG, this.bubM), 2); m.scale.setScalar(0.01 + Math.random() * 0.015)
      const x0 = src.x + (Math.random() - 0.5) * 0.04; const z0 = src.z + (Math.random() - 0.5) * 0.04; const ph = Math.random() * 6; const v = 0.25 + Math.random() * 0.3
      m.position.set(x0, vs.g.position.y + src.y, z0); this.scene.add(m)
      this.parts.push({ m, up: (d) => { m.position.y += v * d; m.position.x = x0 + Math.sin(this.t * 9 + ph) * 0.01; return m.position.y < this.surfaceY() - 0.01 } })
    }
  }

  updateHint() {
    const h = this.hint; const ring = this.hintRing
    ring.visible = Boolean(h)
    if (!h) return
    const b = this.bottles.find((x) => x.id === h)
    let p = V(0, 0, 0); let s = this.vs.ring
    if (h === 'heat') { p = this.heating ? V(0, 0, 0) : this.lamp.position; s = 1.2 }
    else if (b && this.drag?.b !== b && !(this.sel === b && this.pourHold)) { p = b.g.position; s = 1 }
    else if (!b && h !== 'stir') { ring.visible = false; return }
    ring.position.set(p.x, 0.02, p.z); ring.scale.setScalar(s * (1 + (this.reducedMotion ? 0 : 0.08 * Math.sin(this.t * 5))))
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.resizeObserver.disconnect()
    this.stage.removeEventListener('pointerdown', this.onDown, true)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    this.canvas.removeEventListener('touchstart', this.blockTouch)
    this.canvas.removeEventListener('touchmove', this.blockTouch)
    this.ctl.dispose()
    this.renderer.dispose()
    this.labelsEl.innerHTML = ''
  }
}
