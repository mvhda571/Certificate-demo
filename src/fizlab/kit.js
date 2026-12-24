// Fizika laboratoriyasi: 3D sahna asosi, materiallar, uchqun/tutun/portlash effektlari va tovush.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (v, d = 2) => (Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('.', ',') : '∞');
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- materiallar ---------- */
export function mat(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: o.r ?? 0.5, metalness: o.m ?? 0, clearcoat: o.cc ?? 0, clearcoatRoughness: 0.25,
    transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null || o.op > 0.6,
    side: o.ds ? THREE.DoubleSide : THREE.FrontSide, emissive: new THREE.Color(o.e ?? 0), emissiveIntensity: o.ei ?? 1, map: o.map ?? null,
  });
}
export const steel = () => mat(0xc7ccd3, { m: 0.95, r: 0.28 });
export const copper = () => mat(0xc77a43, { m: 0.9, r: 0.32 });
export const brass = () => mat(0xd6ab4f, { m: 0.9, r: 0.3 });
export const black = () => mat(0x15181d, { r: 0.55 });
export const plastic = (c) => mat(c, { r: 0.42, cc: 0.35 });
export const glass = (c = 0xdfefff, op = 0.22) => mat(c, { r: 0.05, op, cc: 1, ds: true });

export function mesh(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = !m.transparent; o.receiveShadow = true;
  return o;
}
export const box = (w, h, d, r = 0.03) => (r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d));
export const cyl = (r, h, r2 = r, s = 28) => new THREE.CylinderGeometry(r2, r, h, s);
export const ball = (r, s = 24) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
export const lathe = (pts, s = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), s);
export const tube = (pts, r, seg = 40, s = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, s, false);
export const group = (...c) => { const g = new THREE.Group(); c.forEach((x) => x && g.add(x)); return g; };
export function helix(r, len, turns, wire, axis = 'x') {
  const pts = [];
  for (let i = 0; i <= turns * 12; i++) { const a = i / 12 * Math.PI * 2, t = i / (turns * 12) * len - len / 2; pts.push(axis === 'x' ? V(t, Math.cos(a) * r, Math.sin(a) * r) : V(Math.cos(a) * r, t, Math.sin(a) * r)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 14, wire, 6, false);
}
// O'qni ikki nuqta orasiga tortish (sterjen, nur, ip)
const UP = V(0, 1, 0);
export function stretch(o, a, b) {
  const d = b.clone().sub(a), l = d.length() || 1e-4;
  o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); o.scale.y = l;
  return o;
}
export const rod = (r, m, s = 12) => mesh(cyl(r, 1, r, s), m);
export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = (f) => { f(ctx, w, h); t.needsUpdate = true; };
  return t;
}
export function textPlane(text, w, h, o = {}) {
  const k = 160, t = canvasTex(Math.round(w * k), Math.round(h * k), (c, W, H) => {
    if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); }
    c.fillStyle = o.color || '#0f172a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let s = H * (o.size || 0.7); c.font = `700 ${s}px Inter, system-ui, sans-serif`;
    const tw = c.measureText(text).width; if (tw > W * 0.92) { s *= W * 0.92 / tw; c.font = `700 ${s}px Inter, system-ui, sans-serif`; }
    c.fillText(text, W / 2, H / 2 + s * 0.05);
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !o.bg, roughness: 0.6 }));
  return p;
}
export const flat = (p, x, y, z) => { p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); return p; };

function woodTex() {
  const t = canvasTex(1024, 512, (c, W, H) => {
    c.fillStyle = '#a9713f'; c.fillRect(0, 0, W, H);
    for (let p = 0; p < 4; p++) {
      c.fillStyle = `rgba(${p % 2 ? '60,30,10' : '255,220,170'},${0.05 + p * 0.015})`; c.fillRect(0, p * H / 4, W, H / 4);
      for (let i = 0; i < 46; i++) {
        const y = p * H / 4 + Math.abs(Math.sin(i * 12.9 + p * 4) * 43758.5) % (H / 4);
        c.strokeStyle = `rgba(70,35,12,${0.05 + (i % 5) * 0.025})`; c.lineWidth = 0.6 + (i % 4) * 0.6; c.beginPath(); c.moveTo(0, y);
        for (let x = 0; x <= W; x += 32) c.lineTo(x, y + Math.sin(x * 0.008 + i + p * 2) * 4);
        c.stroke();
      }
      c.fillStyle = 'rgba(40,18,6,.55)'; c.fillRect(0, p * H / 4, W, 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function table(w = 15, d = 10) {
  const top = mesh(box(w, 0.35, d, 0.08), mat(0xffffff, { map: woodTex(), r: 0.5, cc: 0.25 }), 0, -0.175, 0);
  return group(top);
}

const spriteTex = (stops) => canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 1, 32, 32, 32); stops.forEach(([p, s]) => g.addColorStop(p, s)); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
export function glow(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  s.scale.setScalar(size); s.raycast = () => {};
  return s;
}

/* ---------- tovush (faqat foydalanuvchi bosganidan keyin) ---------- */
export function createSound() {
  let ac = null, muted = false;
  const get = () => { if (muted) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  const noise = (dur, freq, vol, decay = 3) => {
    const a = get(); if (!a) return;
    const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** decay;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start();
  };
  return {
    click: () => noise(0.05, 3500, 0.25), pop: () => noise(0.25, 2400, 0.5, 5), boom: () => { noise(1.1, 420, 1, 3); noise(0.3, 3000, 0.5, 6); }, zap: () => noise(0.5, 6000, 0.45, 1.2),
    toggle: () => { muted = !muted; return muted; }, close: () => { ac?.close().catch(() => {}); },
  };
}

/* ---------- effektlar ---------- */
function createFx(scene, sound) {
  const parts = [], smokeT = spriteTex([[0, 'rgba(255,255,255,.7)'], [0.6, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]);
  const N = 260, pos = new Float32Array(N * 3).fill(-99), vel = Array.from({ length: N }, () => V()), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffc861, size: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: spriteTex([[0, '#fff'], [0.4, 'rgba(255,220,140,.9)'], [1, 'rgba(255,140,40,0)']]) }));
  pts.frustumCulled = false; pts.raycast = () => {}; scene.add(pts);
  const light = new THREE.PointLight(0xffb060, 0, 14, 1.6); scene.add(light);
  let next = 0, flash = 0, shake = 0;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const fx = {
    sparks(p, n = 40, speed = 3) {
      for (let i = 0; i < n; i++) { const k = next++ % N; pos.set([p.x, p.y, p.z], k * 3); vel[k].set(Math.random() - 0.5, Math.random() * 0.9 + 0.1, Math.random() - 0.5).multiplyScalar(speed * (0.5 + Math.random())); life[k] = 0.5 + Math.random() * 0.7; }
    },
    smoke(p, n = 6, color = 0x555a62, size = 0.6, fire = false) {
      for (let i = 0; i < n; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, color, transparent: true, depthWrite: false, opacity: 0, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending }));
        s.position.copy(p).add(V((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3)); s.raycast = () => {}; scene.add(s);
        parts.push({ o: s, v: V((Math.random() - 0.5) * 0.35, fire ? 1.4 : 0.7 + Math.random() * 0.5, (Math.random() - 0.5) * 0.35), t: -i * (fire ? 0.03 : 0.14), life: fire ? 0.5 : 2.4, size: size * (0.7 + Math.random() * 0.6), op: fire ? 0.9 : 0.5 });
      }
    },
    flash(p, k = 30, color = 0xffb060) { light.position.copy(p).add(V(0, 0.6, 0)); light.color.set(color); flash = reduce ? k * 0.2 : k; },
    debris(p, color, n = 14) {
      for (let i = 0; i < n; i++) {
        const o = mesh(new THREE.TetrahedronGeometry(0.05 + Math.random() * 0.09), mat(i % 3 ? color : 0x222222, { r: 0.6 }), p.x, p.y + 0.1, p.z); o.raycast = () => {}; scene.add(o);
        parts.push({ o, v: V((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5), t: 0, life: 3.5, g: true, w: Math.random() * 12 });
      }
    },
    explode(p, color = 0x444444) { fx.flash(p, 90); fx.sparks(p, 90, 5); fx.smoke(p, 7, 0xff7a1a, 1.3, true); fx.smoke(p, 16, 0x3a3d42, 1.2); fx.debris(p, color, 18); if (!reduce) shake = 0.35; sound.boom(); },
    burn(p) { fx.flash(p, 24); fx.sparks(p, 26, 2); fx.smoke(p, 8, 0x6b7078, 0.7); sound.pop(); },
    arc(p) { fx.flash(p, 80, 0x9fd0ff); fx.sparks(p, 110, 4.5); fx.smoke(p, 9, 0x4a4d52, 0.9); if (!reduce) shake = 0.25; sound.zap(); },
    tick(dt) {
      for (let k = 0; k < N; k++) if (life[k] > 0) {
        life[k] -= dt; vel[k].y -= 7 * dt; const i = k * 3;
        pos[i] += vel[k].x * dt; pos[i + 1] += vel[k].y * dt; pos[i + 2] += vel[k].z * dt;
        if (pos[i + 1] < 0.03) { pos[i + 1] = 0.03; vel[k].y *= -0.35; }
        if (life[k] <= 0) pos[i + 1] = -99;
      }
      geo.attributes.position.needsUpdate = true;
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i]; q.t += dt; if (q.t < 0) continue;
        if (q.g) { q.v.y -= 9 * dt; q.o.rotation.x += q.w * dt; q.o.position.addScaledVector(q.v, dt); if (q.o.position.y < 0.05) { q.o.position.y = 0.05; q.v.multiplyScalar(0.4); q.v.y = 0; q.w *= 0.5; } }
        else { const k = q.t / q.life; q.o.position.addScaledVector(q.v, dt); q.o.scale.setScalar(q.size * (0.5 + k * 1.6)); q.o.material.opacity = q.op * Math.min(1, k * 8) * (1 - k); }
        if (q.t > q.life) { scene.remove(q.o); q.o.material.dispose(); if (q.g) q.o.geometry.dispose(); parts.splice(i, 1); }
      }
      light.intensity = flash; flash *= Math.exp(-dt * 9); if (flash < 0.05) flash = 0;
      shake = Math.max(0, shake - dt);
      return shake > 0 ? V((Math.random() - 0.5) * shake * 0.4, (Math.random() - 0.5) * shake * 0.4, 0) : null;
    },
  };
  return fx;
}

/* ---------- sahna ---------- */
export function createStage(stage, labelsEl) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0, 0); renderer.domElement.className = 'gl'; stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; scene.environmentIntensity = 0.55; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x4a3020, 0.55));
  const key = new THREE.DirectionalLight(0xfff3e0, 2); key.position.set(5, 11, 6); key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fd3ff, 0.7); rim.position.set(-7, 5, -7); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200), controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.09; controls.maxPolarAngle = Math.PI * 0.52; controls.autoRotateSpeed = 1.2;
  const root = new THREE.Group(); scene.add(root);
  const sound = createSound(), fx = createFx(scene, sound), labels = new Set(), ray = new THREE.Raycaster();
  let home = null, w = 1, h = 1, fly = null;
  const S = {
    renderer, scene, camera, controls, root, sound, fx, key, stage,
    resize() {
      w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return;
      const before = camera.aspect;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (home && Math.abs(before - camera.aspect) > 0.05) S.view();
    },
    // Tor (telefon) ekranda kamera avtomatik uzoqlashadi
    setView(pos, target, min = 3, max = 34) { home = { pos: V(...pos), target: V(...target) }; controls.minDistance = min; controls.maxDistance = max; S.view(); },
    fly(pos, target) { const from = camera.position.clone(), t0 = controls.target.clone(); S.setView(pos, target, controls.minDistance, controls.maxDistance); fly = { t: 0, a: from, ta: t0, b: camera.position.clone(), tb: controls.target.clone() }; camera.position.copy(from); controls.target.copy(t0); },
    view() { fly = null; const k = Math.max(1, 1.45 / camera.aspect) ** 0.9; controls.target.copy(home.target); camera.position.copy(home.pos).sub(home.target).multiplyScalar(k).add(home.target); controls.maxDistance = Math.max(controls.maxDistance, camera.position.distanceTo(home.target) * 1.2); controls.update(); },
    label(text, at, cls = '') { const el = document.createElement('div'); el.className = `lbl ${cls}`; el.textContent = text; labelsEl.appendChild(el); const l = { el, at, show: true, set: (t) => { if (el.textContent !== t) el.textContent = t; }, remove() { el.remove(); labels.delete(l); } }; labels.add(l); return l; },
    project(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, z: p.z }; },
    rayAt(e) { const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera); return ray; },
    labelsOn: true, size: () => ({ w, h }),
    render(dt) {
      const sh = fx.tick(dt);
      if (fly) { // qurilma orqasiga aylanib o'tish: yoy bo'ylab, model ichidan o'tmaydi
        fly.t = Math.min(1, fly.t + dt * 1.1); const e = fly.t * fly.t * (3 - 2 * fly.t), A = new THREE.Spherical().setFromVector3(fly.a.clone().sub(fly.ta)), B = new THREE.Spherical().setFromVector3(fly.b.clone().sub(fly.tb)); let d = B.theta - A.theta; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        controls.target.lerpVectors(fly.ta, fly.tb, e); camera.position.setFromSpherical(new THREE.Spherical(A.radius + (B.radius - A.radius) * e, A.phi + (B.phi - A.phi) * e, A.theta + d * e)).add(controls.target); if (fly.t >= 1) fly = null;
      }
      controls.update();
      if (sh) camera.position.add(sh);
      renderer.render(scene, camera);
      if (sh) camera.position.sub(sh);
      S.after?.();
      for (const l of labels) {
        if (l.at === null) continue; // joyini rejimning o‘zi belgilaydi
        const p = l.at && l.show && (S.labelsOn || l.always) ? S.project(typeof l.at === 'function' ? l.at() : l.at) : null;
        if (!p || p.z > 1 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) { l.el.style.display = 'none'; continue; }
        l.el.style.display = '';
        const hw = (l.el.offsetWidth || 60) / 2 + 4;
        l.el.style.transform = `translate(${clamp(p.x, hw, w - hw).toFixed(1)}px,${clamp(p.y, 14, h - 14).toFixed(1)}px) translate(-50%,-50%)`;
      }
    },
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } });
      env.dispose(); controls.dispose(); sound.close(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
  return S;
}
export function disposeObj(o) { o.parent?.remove(o); o.traverse((q) => { q.geometry?.dispose(); for (const m of [].concat(q.material || [])) { m.map?.dispose(); m.dispose(); } }); }
