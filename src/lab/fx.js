// Laboratoriyaning ko'rinish effektlari: tutun/bug'/olov zarralari, pufakchalar, quyuq ko'pik, siniqlar, alanga va tovushlar.
// Kimyoga aloqasi yo'q: LabScene reaksiya natijasiga qarab shu yerdagi funksiyalarni chaqiradi.
import * as THREE from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'

const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a))
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const M4 = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const P = new THREE.Vector3(); const S = new THREE.Vector3(); const E = new THREE.Euler(); const COL = new THREE.Color()
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0)

// ——— Bulutsimon zarralar (tutun, bug', gaz, siyoh, uchqun): bitta chaqiriqda chiziladi, har biri kameraga qaraydi.
const PUFF_V = `attribute vec3 aPos; attribute vec4 aCol; attribute vec3 aSR; varying vec4 vC; varying vec2 vU; varying float vS;
void main(){ vC=aCol; vU=uv; vS=aSR.z; float c=cos(aSR.y), s=sin(aSR.y); vec2 q=(uv-.5)*aSR.x; q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);
vec4 m=viewMatrix*vec4(aPos,1.); m.xy+=q; gl_Position=projectionMatrix*m; }`
const PUFF_F = `varying vec4 vC; varying vec2 vU; varying float vS; uniform float hard;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vU-.5; float r=length(p)*2.; float a;
 if(hard>.5){ a=smoothstep(1.,.0,r); a*=a; }
 else { float f=n(vU*4.+vS*17.)*.6+n(vU*9.+vS*31.)*.4; a=smoothstep(1.,.15,r+(f-.5)*.9); a*=.55+.6*f; vec3 L=vC.rgb*(.72+.5*smoothstep(-.4,.5,p.y+(f-.5)*.5)); gl_FragColor=vec4(L,a*vC.a); 
 #include <colorspace_fragment>
 return; }
 gl_FragColor=vec4(vC.rgb,a*vC.a);
 #include <colorspace_fragment>
}`
export class Puffs {
  constructor(scene, max, { add = false, order = 6 } = {}) {
    this.max = max; this.list = []; this.scene = scene; this.sort = !add
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1)
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv)
    this.a = { aPos: new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), aCol: new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), aSR: new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3) }
    for (const [k, v] of Object.entries(this.a)) { v.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, v) }
    g.instanceCount = 0
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: PUFF_V, fragmentShader: PUFF_F, uniforms: { hard: { value: add ? 1 : 0 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; scene.add(this.mesh)
  }
  // o: x y z, vx vy vz, s0→s1 o'lcham, a shaffoflik, life, c0→c1 rang, g og'irlik, drag, curl burilish, keep(p) chegaralovchi funksiya
  add(o) {
    if (this.list.length >= this.max) this.list.shift()
    this.list.push({ vx: 0, vy: 0, vz: 0, s0: 0.1, s1: 0.3, a: 0.5, life: 2, g: 0, drag: 1, curl: 0, fin: 0.12, c1: o.c0, t: 0, rot: rnd(6.28), vr: rnd(-0.6, 0.6), seed: Math.random(), ...o, c0: new THREE.Color(o.c0), ...(o.c1 ? { c1: new THREE.Color(o.c1) } : { c1: new THREE.Color(o.c0) }) })
  }
  update(dt, cam, time) {
    const L = this.list
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.t += dt
      if (p.t >= p.life) { L.splice(i, 1); continue }
      const d = Math.exp(-p.drag * dt)
      p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt
      if (p.curl) { p.vx += Math.sin(time * 2.1 + p.seed * 40 + p.y * 3) * p.curl * dt; p.vz += Math.cos(time * 1.7 + p.seed * 60 + p.y * 3.4) * p.curl * dt }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt
      if (p.floor != null && p.y < p.floor) { p.y = p.floor; p.vy = 0; p.vx *= 1.01; p.vz *= 1.01 }
      p.keep?.(p)
    }
    if (this.sort && L.length > 1) { const c = cam.position; for (const p of L) p.d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; L.sort((a, b) => b.d - a.d) }
    const { aPos, aCol, aSR } = this.a
    L.forEach((p, i) => {
      const k = p.t / p.life; const fade = Math.min(1, k / p.fin) * (k > 0.35 ? 1 - ((k - 0.35) / 0.65) ** 1.5 : 1)
      aPos.setXYZ(i, p.x, p.y, p.z); COL.copy(p.c0).lerp(p.c1, k); aCol.setXYZW(i, COL.r, COL.g, COL.b, p.a * fade)
      aSR.setXYZ(i, p.s0 + (p.s1 - p.s0) * Math.sqrt(k), p.rot, p.seed)
    })
    aPos.needsUpdate = aCol.needsUpdate = aSR.needsUpdate = true
    this.mesh.geometry.instanceCount = L.length
  }
  clear() { this.list.length = 0 }
}

// ——— Shaffof pufakcha: chekkasi ko'rinadi, o'rtasi deyarli yo'q (haqiqiy pufakdagidek).
const bubbleMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.); vV=normalize(-m.xyz); vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ vec3 n=normalize(vN); float f=pow(1.-abs(dot(n,vV)),1.6); float s=pow(max(dot(n,normalize(vec3(-.45,.75,.5))),0.),38.); float b=pow(max(dot(n,normalize(vec3(.4,-.7,.3))),0.),12.)*.35;
  vec3 c=mix(vec3(.86,.93,.98),vec3(1.),s+b); c=mix(c,vec3(.42,.52,.6),smoothstep(.55,1.,f)*.55); gl_FragColor=vec4(c,clamp(.1+f*.75+s+b,0.,1.));
  #include <colorspace_fragment>
  }`,
})
export class Pool {
  constructor(scene, geometry, material, max, order) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.max = max; this.n = 0; scene.add(this.mesh)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }
  begin() { this.n = 0 }
  put(x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, color) {
    if (this.n >= this.max) return
    M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); this.mesh.setMatrixAt(this.n, M4)
    if (color) this.mesh.setColorAt(this.n, color)
    this.n += 1
  }
  end() {
    this.mesh.count = Math.max(1, this.n); if (!this.n) this.mesh.setMatrixAt(0, HIDE)
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

// Eritma ichidagi pufakchalar va sirtdagi ko'pik qatlami. `v` — idish: inner(y), L, maxL, bir xil mahalliy koordinatada.
export class Bubbles {
  constructor(scene) { this.pool = new Pool(scene, new THREE.SphereGeometry(1, 14, 10), bubbleMat(), 900, 2); this.rise = []; this.head = [] }
  emit(src, r0) { if (this.rise.length < 380) this.rise.push({ x: src.x, y: src.y, z: src.z, r: r0 || rnd(0.005, 0.011), hold: r0 ? 0 : rnd(0.05, 0.35), v: 0, ph: rnd(6.28), out: rnd(-1, 1) }) }
  update(dt, v, oy, foamH, time, active) {
    const { pool } = this; pool.begin()
    for (let i = this.rise.length - 1; i >= 0; i--) {
      const b = this.rise[i]
      if (b.hold > 0) { b.hold -= dt; b.r += dt * 0.018 } // sirtda kattalashib, keyin uziladi
      else {
        b.v = Math.min(0.32 + b.r * 14, b.v + dt * 1.9); b.y += b.v * dt; b.r += dt * 0.004 // yuqorilagan sari kattalashadi va tezlashadi
        b.x += Math.sin(time * 14 + b.ph) * 0.05 * dt + b.x * 0.12 * dt; b.z += Math.cos(time * 12 + b.ph) * 0.05 * dt + b.z * 0.12 * dt
      }
      const R = Math.max(0.01, v.inner(b.y) - b.r); const d = Math.hypot(b.x, b.z); if (d > R) { b.x *= R / d; b.z *= R / d }
      if (b.y > v.L - b.r || !active) { this.rise.splice(i, 1); if (active && this.head.length < 420) this.addHead(b.x, b.z, b.r * rnd(1, 1.7), v); continue }
      pool.put(b.x, oy + b.y, b.z, b.r, b.r * 0.9, b.r)
    }
    // Sirtdagi qatlam: pufaklar bir-birining ustiga taxlanadi, kattalashadi va yoriladi.
    const want = active ? Math.min(430, foamH * 900) : 0
    if (this.head.length < want) for (let k = 0; k < Math.min(14, want - this.head.length); k++) { const a = rnd(6.28); const q = Math.sqrt(rnd()) * v.inner(v.L); this.addHead(Math.cos(a) * q, Math.sin(a) * q, rnd(0.012, 0.03), v) }
    for (let i = this.head.length - 1; i >= 0; i--) {
      const h = this.head[i]; h.t += dt * (this.head.length > want + 20 ? 1.6 : 1)
      if (h.t > h.life || !active) { this.head.splice(i, 1); continue }
      const y = v.L + h.lv * foamH + h.r * 0.25; const R = Math.max(0.01, v.inner(Math.min(y, v.maxL)) - h.r * 0.7)
      const r = h.r * (0.6 + 0.4 * Math.min(1, h.t * 4)) * (h.t > h.life - 0.06 ? 1.25 : 1)
      pool.put(h.x * R, oy + Math.min(y, v.maxL + 0.02), h.z * R, r)
    }
    pool.end()
  }
  addHead(x, z, r, v) { const R = Math.max(0.02, v.inner(v.L)); this.head.push({ x: clamp(x / R, -1, 1), z: clamp(z / R, -1, 1), r: Math.min(r, R * 0.5), lv: Math.sqrt(Math.random()), t: 0, life: rnd(0.5, 2.4) }) }
  clear() { this.rise.length = 0; this.head.length = 0 }
}

// Ko'pik teksturasi: mayda pufakchalar to'ri (Voronoy) — quyuq ko'pik yaqindan shunday ko'rinadi.
let foamTex
function foamTexture() {
  if (foamTex) return foamTex
  const n = 128; const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); const im = x.createImageData(n, n)
  const pts = Array.from({ length: 116 }, () => [rnd(n), rnd(n), rnd(0.7, 1.5)])
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let a = 1e9; let b = 1e9
    for (const [px, py, w] of pts) { let dx = Math.abs(i - px); let dy = Math.abs(j - py); if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy; const d = Math.sqrt(dx * dx + dy * dy) * w; if (d < a) { b = a; a = d } else if (d < b) b = d }
    const e = clamp((b - a) / 5, 0, 1); const v = 150 + 105 * (e * (1 - clamp(a / 13, 0, 1) * 0.55)); const k = (j * n + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255
  }
  x.putImageData(im, 0, 0); foamTex = new THREE.CanvasTexture(c); foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping
  return foamTex
}
export const foamMaterial = (o) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, bumpMap: foamTexture(), bumpScale: 0.9, map: foamTexture(), envMapIntensity: 0.45, ...o })

// Yaxlit ko'pik materiali: UV yo'q, shuning uchun mayda pufak naqshi uch tomondan (triplanar) tushiriladi va yuzani g'adir qiladi.
function creamMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, envMapIntensity: 0.4 })
  m.onBeforeCompile = (sh) => {
    sh.uniforms.fT = { value: foamTexture() }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFP; varying vec3 vFN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFP=(modelMatrix*vec4(position,1.)).xyz; vFN=normalize(mat3(modelMatrix)*normal);')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fT; varying vec3 vFP; varying vec3 vFN;\nfloat fh(){ vec3 w=pow(abs(normalize(vFN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 q=vFP*1.9; return texture2D(fT,q.yz).r*w.x+texture2D(fT,q.xz).r*w.y+texture2D(fT,q.xy).r*w.z; }')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fH=fh(); diffuseColor.rgb*=.74*(.62+.42*fH)*mix(.62,1.,smoothstep(-.75,.5,normalize(vFN).y))*mix(.8,1.,smoothstep(0.,.22,vFP.y));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition); vec3 r1=cross(b,normal), r2=cross(normal,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(fH)*r1+dFdy(fH)*r2); normal=normalize(abs(d)*normal-g*.011); }')
  }
  return m
}
const BOX = 1.45 // ko'pik hisoblanadigan kub yarim tomoni (sahna birligida)

// ——— Quyuq (sovunli) ko'pik: idish ichida ustun bo'lib ko'tariladi, og'izdan chiqib o'z og'irligi bilan stolga yoyiladi.
export class ThickFoam {
  constructor(scene) { this.scene = scene; this.fill = 0; this.in = []; this.out = []; this.acc = 0; this.c = new THREE.Color('#ffffff'); this.res = (navigator.hardwareConcurrency || 4) > 4 ? 54 : 46 }
  // Bo'laklar yaxlit yuzaga birlashtiriladi (marching cubes): "to'p-to'p" emas, tish pastasidek uzluksiz ustun chiqadi.
  prepare() {
    if (!this.mc) { this.mc = new MarchingCubes(this.res, creamMaterial(), false, false, 60000); this.mc.isolation = 30; this.mc.scale.setScalar(BOX); this.mc.position.set(0, BOX - 0.09, 0); this.mc.frustumCulled = false; this.mc.renderOrder = 3; this.mc.visible = false; this.scene.add(this.mc) }
  }
  build() {
    this.prepare()
    const { mc } = this; mc.visible = this.out.length > 0; if (!mc.visible) return
    mc.reset(); const k = 1 / (2 * BOX)
    for (const b of this.out) { const d = b.r * 1.12 * k; mc.addBall(b.x * k + 0.5, (b.y - mc.position.y) * k + 0.5, b.z * k + 0.5, d * d * 42, 12) }
    mc.update(); if (this.out[0]) mc.material.color.copy(this.out[this.out.length - 1].col)
  }
  get total() { return this.in.length + this.out.length }
  update(dt, v, oy, gasRate, tint, time) {
    // Gaz ko'p bo'lsa ham og'izdan bir tekis chiqadi: ortig'i navbatda turadi, ustun uzilib qolmaydi.
    this.acc = Math.min(420, this.acc + gasRate * 100 * dt); this.quota = Math.min(6, (this.quota || 0) + 82 * dt)
    while (this.acc >= 1 && this.quota >= 1) {
      this.acc -= 1; this.quota -= 1; const a = rnd(6.28); const q = Math.sqrt(rnd())
      const color = this.c.clone().lerp(tint, rnd(0.02, 0.3))
      this.in.push({ nx: Math.cos(a) * q, nz: Math.sin(a) * q, y: v.L, r: rnd(0.05, 0.085), rot: rnd(6), col: color, age: 0 })
    }
    // Ichkarida: yangi ko'pik pastdan itaradi. Har bo'lakning balandligi ostidagi hajmdan chiqadi, tor bo'yinda tezlashadi.
    let y = v.L + 0.02
    for (let i = this.in.length - 1; i >= 0; i--) {
      const b = this.in[i]; b.age += dt
      const R = Math.max(0.05, v.inner(Math.min(y, v.mouth))); const r = Math.min(b.r, R * 0.75); y += 2.6 * r ** 3 * 1.35 / (R * R); const y0 = b.y
      b.y += (y - b.y) * Math.min(1, dt * 9)
      if (b.y > v.mouth + 0.02) {
        const up = clamp((b.y - y0) / Math.max(dt, 1e-3), 0.25, 1.05)
        this.in.splice(i, 1)
        if (this.out.length + this.in.length > 545) this.out.shift()
        this.out.push({ x: b.nx * R * 0.7, y: oy + b.y, z: b.nz * R * 0.7, vx: b.nx * 0.06 + Math.sin(time * 1.3) * 0.13, vy: up, vz: b.nz * 0.06 + Math.cos(time * 0.9) * 0.13 + 0.05, r: 0.075, R: rnd(0.075, 0.1), rot: b.rot, col: b.col, age: 0 })
        continue
      }
    }
    this.fill += (Math.min(v.mouth + 0.02, y) - this.fill) * Math.min(1, dt * 10)
    this.solve(dt, v, oy)
    this.tick = (this.tick || 0) + 1; const calm = !this.in.length && !this.out.some((b) => Math.abs(b.vy) + Math.abs(b.vx) + Math.abs(b.vz) > 0.12); if (this.tick % (calm ? 6 : this.lite ? 3 : this.res > 50 ? 1 : 2) === 0 || !this.out.length) this.build()
  }
  solve(dt, v, oy) {
    const L = this.out
    for (const b of L) { b.age += dt; b.r += (b.R * (b.age > 14 ? Math.max(0, 1 - (b.age - 14) / 16) : 1) - b.r) * Math.min(1, dt * 3); b.vy -= 3.4 * dt; const d = Math.exp(-dt * (b.y < b.r * 1.3 ? 9 : 2.6)); b.vx *= d; b.vz *= d; b.vy *= Math.exp(-dt * 0.9); b.px = b.x; b.py = b.y; b.pz = b.z; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt }
    for (let i = L.length - 1; i >= 0; i--) if (L[i].r < 0.008 && L[i].age > 1) L.splice(i, 1)
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < L.length; i++) { const a = L[i]; for (let j = i + 1; j < L.length; j++) { const b = L[j]; const m = (a.r + b.r) * 0.6; const w = m * 1.7; const dx = b.x - a.x; if (dx > w || dx < -w) continue; const dy = b.y - a.y; if (dy > w || dy < -w) continue; const dz = b.z - a.z; const q = dx * dx + dy * dy + dz * dz; if (q >= w * w || q < 1e-9) continue; const s = Math.sqrt(q); const k = (m - s) / s * (s > m ? (a.y > 0.3 ? 0.02 : 0) : 0.42); a.x -= dx * k; a.y -= dy * k; a.z -= dz * k; b.x += dx * k; b.y += dy * k; b.z += dz * k } }
      for (const b of L) {
        b.x = clamp(b.x, -BOX + 0.14, BOX - 0.14); b.z = clamp(b.z, -1.18, 1.2); if (b.y < b.r * 0.62) b.y = b.r * 0.62
        const ly = b.y - oy; if (ly < v.mouth && ly > -0.05) { const R = v.outer(Math.max(0, ly)) + b.r * 0.62; const d = Math.hypot(b.x, b.z); if (d < R) { const k = R / Math.max(d, 1e-3); b.x = d < 1e-3 ? R : b.x * k; b.z *= k } }
      }
    }
    for (const b of L) { const q = 1 / Math.max(dt, 1e-3); b.vx = clamp((b.x - b.px) * q, -0.42, 0.42); b.vy = clamp((b.y - b.py) * q, -1.5, 1.2); b.vz = clamp((b.z - b.pz) * q, -0.42, 0.42) }
  }
  clear() { this.in.length = 0; this.out.length = 0; this.acc = 0; this.quota = 0; this.fill = 0; if (this.mc) this.mc.visible = false }
}

// ——— Siniqlar, tomchilar va mayda zarrachalar: otilib chiqadi, stolga urilib sakraydi va qoladi.
export class Debris {
  constructor(scene, geometry, material, max, order) { this.pool = new Pool(scene, geometry, material, max, order); this.list = [] }
  add(o) { if (this.list.length >= this.pool.max) this.list.shift(); this.list.push({ rx: rnd(6), ry: rnd(6), rz: rnd(6), wx: rnd(-14, 14), wy: rnd(-14, 14), g: 9, bounce: 0.35, life: 60, t: 0, sx: 1, sy: 1, sz: 1, ...o }) }
  update(dt, onLand) {
    this.pool.begin()
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.t += dt
      if (p.t > p.life || p.y < -4) { this.list.splice(i, 1); continue }
      if (!p.rest) {
        p.vy -= p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.ry += p.wy * dt
        if (p.y < 0.012 && Math.abs(p.x) < 2.9 && Math.abs(p.z) < 1.3 && p.y > -0.4) {
          p.y = 0.012; if (onLand?.(p)) { this.list.splice(i, 1); continue }
          p.vy = Math.abs(p.vy) * p.bounce; p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.5; p.wy *= 0.5
          if (p.vy < 0.35) { p.rest = true; p.rx = p.flat ? 0 : Math.PI / 2; p.ry = 0; if (p.flat) p.rz = 0 }
        }
      }
      const k = p.t > p.life - 0.4 ? (p.life - p.t) / 0.4 : 1
      this.pool.put(p.x, p.y, p.z, p.sx * k, p.sy * k, p.sz * k, p.rx, p.ry, p.rz, p.col)
    }
    this.pool.end()
  }
  clear() { this.list.length = 0; this.pool.begin(); this.pool.end() }
}
export function shardGeometry() {
  const g = new THREE.BufferGeometry(); const a = [[-0.9, -0.5, 0], [1, -0.35, 0], [0.1, 0.95, 0]]; const t = 0.09; const f = []
  const tri = (...v) => v.forEach((q) => f.push(...q)); const up = a.map(([x, y]) => [x, y, t]); const dn = a.map(([x, y]) => [x, y, -t])
  tri(up[0], up[1], up[2]); tri(dn[0], dn[2], dn[1]); for (let i = 0; i < 3; i++) { const k = (i + 1) % 3; tri(up[i], dn[i], dn[k]); tri(up[i], dn[k], up[k]) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); return g
}

// ——— Alanga: tepasi tebranadigan til shaklidagi olov. `tint` berilsa butun alanga o'sha rangga bo'yaladi (alanga sinovi).
const FLAME_V = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'
const FLAME_F = `varying vec2 vU; uniform float t,seed,k,mixT; uniform vec3 tint;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ float y=vU.y; float w=(n(vec2(y*3.-t*2.6,seed))-.5)*.34*y+(n(vec2(y*7.-t*5.,seed+4.))-.5)*.14*y; float x=(vU.x-.5+w)*2.;
 float wd=.62*pow(max(1.-y,0.),.62)*smoothstep(-.12,.2,y); float e=abs(x)/max(wd,.001); float a=smoothstep(1.,.45,e)*smoothstep(1.,.75,y+(n(vec2(x*3.,t*4.))-.5)*.25);
 float core=smoothstep(.9,.1,e)*smoothstep(.75,.15,y); vec3 c=mix(vec3(1.,.42,.06),vec3(1.,.86,.42),core); c=mix(c,vec3(.2,.42,1.),smoothstep(.24,.0,y)*.85);
 vec3 q=mix(tint,vec3(1.),core*.28); c=mix(c,q,mixT); a*=mix(1.,.55,smoothstep(.2,.0,y)); gl_FragColor=vec4(c*1.15,a*k);
 #include <colorspace_fragment>
}`
export class Flame {
  constructor(parent, w, h) {
    this.u = { t: { value: 0 }, seed: { value: rnd(50) }, k: { value: 1 }, mixT: { value: 0 }, tint: { value: new THREE.Color('#ffffff') } }
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.46, 0), new THREE.ShaderMaterial({ vertexShader: FLAME_V, fragmentShader: FLAME_F, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
    this.m.scale.set(w, h, 1); this.w = w; this.h = h; this.m.renderOrder = 5; parent.add(this.m)
  }
  size(k) { this.m.scale.set(this.w * k, this.h * k, 1) }
  color(hex) { if (hex) this.u.tint.value.set(hex); this.want = hex ? 1 : 0 }
  update(dt, cam) { this.u.t.value += dt; this.u.mixT.value += ((this.want || 0) - this.u.mixT.value) * Math.min(1, dt * 5); this.m.getWorldPosition(P); const a = Math.atan2(cam.position.x - P.x, cam.position.z - P.z); this.m.rotation.y = a - (this.yaw || 0) }
}

// ——— Tovush: fayllarsiz, WebAudio bilan hosil qilinadi. Birinchi bosishdan keyin ishlaydi (brauzer qoidasi).
const MUTE_KEY = 'chem-lab-muted'
export class LabAudio {
  constructor() { try { this.muted = localStorage.getItem(MUTE_KEY) === '1' } catch { this.muted = false } }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume?.().catch?.(() => {}); return }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return
    try {
      const c = this.ctx = new A(); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; const lim = c.createDynamicsCompressor(); this.out.connect(lim); lim.connect(c.destination)
      const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(); return g }
      this.fizzG = loop('highpass', 5200, 0.4); this.boilG = loop('lowpass', 420, 1.2); this.fireG = loop('bandpass', 700, 0.5); this.pourG = loop('bandpass', 1500, 2.2)
    } catch { this.ctx = null }
  }
  mute(on) { this.muted = on; try { localStorage.setItem(MUTE_KEY, on ? '1' : '0') } catch { /* xotira yopiq bo'lishi mumkin */ } if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : 0.8, this.ctx.currentTime, 0.03) }
  levels({ fizz = 0, boil = 0, fire = 0, pour = 0 }) { if (!this.ctx) return; const t = this.ctx.currentTime; const s = (g, v) => g.gain.setTargetAtTime(v, t, 0.08); s(this.fizzG, clamp(fizz, 0, 1) * 0.16); s(this.boilG, clamp(boil, 0, 1) * 0.5); s(this.fireG, clamp(fire, 0, 1) * 0.12); s(this.pourG, clamp(pour, 0, 1) * 0.12) }
  burst(freq, dur, vol, type = 'lowpass', end = 60) {
    if (!this.ctx) return; const c = this.ctx; const t = c.currentTime; const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + dur); const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, rnd(1)); s.stop(t + dur)
  }
  tone(f0, f1, dur, vol, at = 0) { if (!this.ctx) return; const c = this.ctx; const t = c.currentTime + at; const o = c.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur) }
  boom(p) { this.burst(2600, 1.1 + p, 0.7 + p * 0.5, 'lowpass', 45); this.tone(120, 32, 0.7, 0.8 * p + 0.2) }
  pop(p) { this.burst(1800, 0.16 + p * 0.2, 0.5 + p * 0.4, 'lowpass', 160); this.tone(340, 90, 0.14, 0.4) }
  glass() { for (let i = 0; i < 16; i++) this.tone(rnd(2200, 7200), rnd(1800, 5200), rnd(0.08, 0.4), rnd(0.02, 0.09), rnd(0.02, 0.65)) }
  hiss(p) { this.burst(6000, 0.9, 0.25 * p, 'highpass', 2500) }
  clink() { this.tone(3100, 2800, 0.12, 0.05); this.tone(4700, 4500, 0.09, 0.03) }
  close() { this.ctx?.close?.().catch?.(() => {}); this.ctx = null }
}
