// Biologiya 3D laboratoriyasi: sahna, qismlar, qatlamlar, yorliqlar, topshiriqlar va mikroskop.
// Sahifa (BiologyLabPage.jsx) bu modulni bo'sh <div> ichiga o'rnatadi; DOM'ni shu modul o'zi boshqaradi.
// Haqiqiy a'zolar modeli: BodyParts3D (CC BY-SA 2.1 JP), public/biolab/models/*.json.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- materials and geometry helpers ---------- */
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y, px) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, w = a => ((a % px) + px) % px;
  const a = hash2(w(xi), yi), b = hash2(w(xi + 1), yi), c = hash2(w(xi), yi + 1), d = hash2(w(xi + 1), yi + 1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, px, oct = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, px * f); a *= 0.5; f *= 2; } return s; }
const texCache = {};
function tex(kind) {
  if (texCache[kind]) return texCache[kind];
  const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(W, W), d = img.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    let g;
    if (kind === 'fiber') g = 0.55 * fbm(u * 24 + v * 5, v * 3, 24, 4) + 0.45 * fbm(u * 10, v * 10, 10, 5);
    else if (kind === 'bone') { g = 0.6 + 0.4 * fbm(u * 12, v * 12, 12, 5); const pit = fbm(u * 48, v * 48, 48, 2); if (pit > 0.66) g -= (pit - 0.66) * 2.2; }
    else if (kind === 'blotch') g = fbm(u * 6, v * 6, 6, 4);
    else g = fbm(u * 14, v * 14, 14, 5);
    const c = Math.max(0, Math.min(255, g * 255)), i = (y * W + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = c; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return (texCache[kind] = t);
}
function applyRim(mat) {
  const k = mat.userData.rim; if (!k) return mat;
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float frr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
      gl_FragColor.rgb += frr * ${k.toFixed(2)} * 0.45 * diffuseColor.rgb;
      gl_FragColor.a = clamp(gl_FragColor.a + frr * ${k.toFixed(2)}, 0.0, 1.0);`);
  };
  mat.customProgramCacheKey = () => 'rim' + k;
  return mat;
}
function M(color, o = {}) {
  const transparent = o.op != null;
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: o.r ?? 0.5, metalness: o.m ?? 0,
    clearcoat: o.cc ?? 0, clearcoatRoughness: o.ccr ?? 0.3,
    sheen: o.sh ?? 0, sheenColor: new THREE.Color(o.shc ?? 0xffffff), sheenRoughness: 0.6,
    transparent, opacity: o.op ?? 1, depthWrite: !transparent || o.op > 0.6,
    side: o.ds ? THREE.DoubleSide : THREE.FrontSide,
    emissive: new THREE.Color(o.e ?? 0x000000), emissiveIntensity: o.ei ?? 1,
  });
  if (o.bump) { m.bumpMap = tex(o.bump); m.bumpScale = o.bs ?? 1.5; }
  if (o.rmap) m.roughnessMap = tex(o.rmap);
  if (o.rim) { m.userData.rim = o.rim; applyRim(m); }
  return m;
}
function shadowDisc(r, y) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d'), g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.raycast = () => {};
  return o;
}
function noise3(x, y, z) {
  return Math.sin(x * 1.7 + Math.sin(y * 2.3)) * Math.sin(y * 1.9 + Math.sin(z * 2.1)) * Math.sin(z * 1.3 + Math.sin(x * 2.7))
    + 0.5 * Math.sin(x * 3.1 + y * 2.2) * Math.sin(z * 2.9 - y * 1.4);
}
function organic(g, amp, freq, sd = 0) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const l = v.length() || 1;
    const d = amp * noise3(v.x * freq + sd, v.y * freq + sd * 1.3, v.z * freq - sd);
    v.multiplyScalar((l + d) / l);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const blob = (r, seg, amp, freq, sd) => organic(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), amp, freq, sd);
const tubeG = (pts, r, seg = 64, rs = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs, false);
function mesh(g, m, pos, rot, scl) {
  const o = new THREE.Mesh(g, m);
  if (pos) o.position.copy(pos);
  if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
  if (scl != null) typeof scl === 'number' ? o.scale.setScalar(scl) : o.scale.set(scl[0], scl[1], scl[2]);
  return o;
}
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
function between(o, a, b) {
  const d = b.clone().sub(a), len = d.length() || 1e-4;
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
  o.scale.y = len;
  return o;
}
function rod(a, b, r, m) { const o = new THREE.Mesh(CYL, m); o.scale.set(r, 1, r); return between(o, a, b); }


const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const TEMPLATE = `<section id="lab" class="lab">
  <div class="lab-head">
    <button class="btn" id="back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 18l-6-6 6-6"/></svg>Mavzular</button>
    <div class="t"><b id="ltitle">Laboratoriya</b><small id="lgrade"></small></div>
    <div class="lab-tools">
      <button class="btn pri" id="taskBtn">Topshiriq</button>
      <button class="icb" id="panelBtn" title="Panelni ko'rsatish yoki yashirish" aria-label="Panel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/></svg></button>
      <button class="icb" id="fsBtn" title="To'liq ekran" aria-label="To'liq ekran"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
    </div>
  </div>
  <div class="lab-body">
    <div class="stage" id="stage">
      <div class="loading" id="loading">3D model yuklanmoqda…</div>
      <div class="labels" id="labels"></div>
      <div class="stage-tools">
        <button class="icb" id="lblBtn" title="Yorliqlar" aria-label="Yorliqlar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v10H9l-5 4z"/></svg></button>
        <button class="icb" id="rotBtn" title="Avtomatik aylantirish" aria-label="Aylantirish"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/></svg></button>
        <button class="icb" id="resetBtn" title="Ko'rinishni tiklash" aria-label="Tiklash"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>
      </div>
      <div class="task card" id="task" hidden></div>
      <div class="info" id="info" hidden><button class="x" id="infoX" aria-label="Yopish">✕</button><b id="iname"></b><p id="itext"></p></div>
      <div class="scope" id="scope" hidden>
        <div class="eye" id="eye"><canvas id="scv" width="720" height="720"></canvas></div>
        <div class="ctl">
          <div class="r"><span>Preparat</span><div id="slides" class="r"></div></div>
          <div class="r"><span>Obyektiv</span><div id="objs" class="r"></div><b id="magTxt"></b></div>
          <div class="r"><span>Makrovint</span><input type="range" id="macro" min="0" max="100" value="15"></div>
          <div class="r"><span>Mikrovint</span><input type="range" id="micro" min="-20" max="20" value="0"></div>
          <div class="r"><span>Yorug'lik</span><input type="range" id="light" min="20" max="140" value="90"></div>
          <div class="r"><span class="st" id="focusTxt">Xira</span><button id="scopeX">3D mikroskopga qaytish</button></div>
        </div>
      </div>
      <div class="toast" id="toast"></div>
    </div>
    <aside class="panel" id="panel">
      <div class="card"><h3>Qismlar</h3><div class="parts" id="parts"></div></div>
      <div class="card layer" id="layerCard"><h3>Qatlamlar</h3><div class="now" id="layerNow"></div><input type="range" id="layer" min="0" max="1" value="0" aria-label="Qatlamlarni ochish"><div class="ln"><span>Butun</span><span>Ichki tuzilish</span></div></div>
      <div class="card" id="actCard"><h3>Tajriba</h3><div class="acts" id="acts"></div></div>
      <div class="card"><h3>Qanday ishlatiladi</h3><p style="margin:0;font-size:14px;color:var(--mute)">Bir barmoq bilan aylantiring, ikki barmoq bilan kattalashtiring yoki suring. Qismni bossangiz, uning vazifasi chiqadi.</p><p id="credit" style="margin:8px 0 0;font-size:12px;color:var(--mute)" hidden></p></div>
    </aside>
  </div>
</section>
`;

export function mountBioLab(root, opts) {
  root.classList.add('bl');
  root.innerHTML = TEMPLATE;
  const $ = id => root.querySelector('#' + id);
  const listeners = [];
  const on = (target, ev, fn) => { target.addEventListener(ev, fn); listeners.push([target, ev, fn]); };
  let destroyed = false;
  $('back').onclick = () => opts.onBack && opts.onBack();

/* ---------- three.js setup ---------- */
const stage = $('stage');
  let ro = null;
let renderer, scene, camera, controls, env, clipPlane, raycaster, pointer;
function initGL() {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    $('loading').textContent = "Bu qurilmada 3D (WebGL) ishlamadi. Brauzerni yangilab ko'ring.";
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'gl';
  stage.prepend(renderer.domElement);
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a1c12, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(5, 8, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd3ff, 0.9); rim.position.set(-6, 3, -7); scene.add(rim);
  camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.8; controls.autoRotateSpeed = 1.2;
  clipPlane = new THREE.Plane(V(0, 0, -1), 0.05);
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  ro = new ResizeObserver(resize); ro.observe(stage);
  bindPick();
  resize();
  return true;
}
function resize() {
  if (!renderer) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

/* ---------- lab state ---------- */
let L = null; // current lab
const labelsEl = $('labels');

function makeCtx() {
  const root = new THREE.Group();
  const parts = new Map();
  const ctx = {
    root, parts, ticks: [], wob: [], actions: [], tasks: [], layers: [],
    part(id, name, info, o = {}) { parts.set(id, { id, name, info, shell: !!o.shell, virtual: !!o.virtual, meshes: [], first: null, anchor: o.anchor || null, hidden: false, mats: new Map() }); },
    add(id, obj, parent) {
      const p = parts.get(id);
      (parent || root).add(obj);
      if (!p.first) p.first = obj;
      obj.traverse(m => {
        if (!m.isMesh) return;
        m.userData.part = id;
        let mat = p.mats.get(m.material);
        if (!mat) { mat = applyRim(m.material.clone()); p.mats.set(m.material, mat); mat.userData.side0 = mat.side; mat.userData.em0 = mat.emissive.clone(); mat.userData.ei0 = mat.emissiveIntensity; }
        m.material = mat;
        p.meshes.push(m);
      });
      return obj;
    },
    wobble(obj, amp = 0.05) { ctx.wob.push({ obj, base: obj.position.clone(), ph: rnd() * 6.28, amp }); },
  };
  return ctx;
}
function disposeLab() {
  if (!L) return;
  scene.remove(L.root);
  L.root.traverse(o => {
    if (o.geometry && o.geometry !== CYL) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
  });
  labelsEl.innerHTML = '';
  L = null;
}

let openToken = 0;
async function openLab(id) {
  const tok = ++openToken;
  const meta = opts.topic;
  $('ltitle').textContent = meta.title;
  $('lgrade').textContent = meta.gradeLabel + ' · ' + meta.group;
  if (!initGL()) return;
  disposeLab();
  seed = 7;
  const ctx = makeCtx(meta);
  $('loading').hidden = false; $('loading').textContent = '3D model yuklanmoqda…';
  try { await BUILD[id](ctx); } catch (e) { $('loading').textContent = "Model yuklanmadi: " + (e.message || e); return; }
  if (tok !== openToken || destroyed) return;
  const builderCheck = (ctx.tasks || []).find(x => x.t === 'check');
  ctx.tasks = (meta.tasks || []).map(t => (t.t === 'check' ? { ...t, fn: builderCheck ? builderCheck.fn : () => false } : t));
  scene.add(ctx.root);
  const cp = ctx.clip || [0, 0, -1, 0.05];
  clipPlane.normal.set(cp[0], cp[1], cp[2]); clipPlane.constant = cp[3];
  ctx.root.updateMatrixWorld(true);
  const box = new THREE.Box3(), tmp = new THREE.Box3();
  for (const p of ctx.parts.values()) {
    if (p.anchor || !p.first) continue;
    box.makeEmpty();
    p.first.updateMatrixWorld(true);
    tmp.setFromObject(p.first); box.union(tmp);
    const c = box.getCenter(V(0, 0, 0));
    if (p.shell) c.y = box.max.y * 0.96;
    p.anchor = ctx.root.worldToLocal(c);
  }
  L = Object.assign(ctx, { id, meta, sel: null, layer: 0, task: null, t: 0, showLabels: $('lblBtn').classList.contains('on') });
  // labels
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'lines'); labelsEl.appendChild(svg);
  for (const p of ctx.parts.values()) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = '<line/><circle r="3.5"/>'; svg.appendChild(g); p.ln = g;
    const d = document.createElement('div');
    d.className = 'lbl'; d.textContent = p.name; p.lbl = d; labelsEl.appendChild(d);
  }
  L.center = ctx.root.worldToLocal(new THREE.Box3().setFromObject(ctx.root).getCenter(V(0, 0, 0)));
  // camera
  const cv = ctx.cam || { pos: [0, 0, 12], target: [0, 0, 0], min: 3, max: 30 };
  L.cam = cv;
  resize();
  resetView();
  controls.minDistance = cv.min; controls.maxDistance = cv.max;
  // panel
  renderParts();
  const lc = $('layerCard');
  lc.hidden = !ctx.layers.length;
  $('layer').max = ctx.layers.length; $('layer').value = 0;
  setLayer(0);
  $('actCard').hidden = !ctx.actions.length;
  $('acts').innerHTML = ctx.actions.map((a, i) => `<button class="btn${a.on ? ' on' : ''}" data-i="${i}">${esc(a.label)}</button>`).join('');
  $('info').hidden = true; $('task').hidden = true; $('scope').hidden = true;
  $('taskBtn').textContent = 'Topshiriq';
  $('loading').hidden = true;
  $('credit').textContent = ctx.credit || ''; $('credit').hidden = !ctx.credit;
  resize();
}
function resetView() {
  const cv = L.cam;
  controls.target.set(...cv.target);
  const k = camera.aspect < 1 ? Math.min(1.6, 1 / Math.sqrt(camera.aspect)) : 1;
  camera.position.set(...cv.pos).sub(controls.target).multiplyScalar(k).add(controls.target);
  L.focus = controls.target.clone();
  controls.update();
}
$('resetBtn').onclick = () => L && resetView();

function renderParts() {
  $('parts').innerHTML = [...L.parts.values()].map(p => `<button data-id="${p.id}" class="${L.sel === p.id ? 'sel' : ''}${p.hidden ? ' off' : ''}">${esc(p.name)}</button>`).join('');
}
$('parts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !L) return;
  const p = L.parts.get(b.dataset.id);
  if (p.hidden) { toast("Bu qism yopiq qatlamda. Qatlamni qaytaring.", true); return; }
  onPick(p.id, true);
});
$('acts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !L) return;
  const a = L.actions[+b.dataset.i];
  a.fn(a);
  if (a.toggle) { a.on = !a.on; b.classList.toggle('on', a.on); }
  if (a.label2) b.textContent = a.on ? a.label2 : a.label;
});

function setLayer(k) {
  L.layer = k;
  L.layers.forEach((ly, i) => {
    const active = i < k;
    for (const id of ly.parts) {
      const p = L.parts.get(id);
      if (ly.mode === 'hide') {
        p.hidden = active;
        p.meshes.forEach(m => { m.visible = !active; });
      } else {
        for (const mat of p.mats.values()) {
          mat.clippingPlanes = active ? [clipPlane] : [];
          mat.side = active ? THREE.DoubleSide : mat.userData.side0;
          mat.needsUpdate = true;
        }
        p.cut = active;
      }
    }
  });
  // a part hidden by an earlier hide layer stays hidden
  L.layers.forEach((ly, i) => { if (ly.mode === 'hide' && i < k) ly.parts.forEach(id => { L.parts.get(id).hidden = true; L.parts.get(id).meshes.forEach(m => { m.visible = false; }); }); });
  $('layerNow').textContent = k === 0 ? 'Hammasi yopiq: tashqi ko‘rinish' : 'Ochildi: ' + L.layers.slice(0, k).map(l => l.name).join(', ');
  if (L.sel && L.parts.get(L.sel).hidden) select(null);
  else if (L.sel && outMat) outMat.clippingPlanes = L.parts.get(L.sel).cut ? [clipPlane] : [];
  renderParts();
}
$('layer').addEventListener('input', e => L && setLayer(+e.target.value));

/* ---------- selection, info, labels ---------- */
const OUT_V = `uniform float uThick;
#include <clipping_planes_pars_vertex>
void main() {
  vec3 n = normal; vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 mvPosition = modelViewMatrix * p;
  vec3 nv = normalize(normalMatrix * n);
  mvPosition.xyz += nv * uThick * max(0.5, -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const OUT_F = `uniform vec3 uColor;
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  gl_FragColor = vec4(uColor, 1.0);
}`;
let outlines = [], outMat = null;
let marker = null;
function clearOutline() {
  outlines.forEach(o => o.parent && o.parent.remove(o)); outlines = [];
  if (marker) { marker.parent && marker.parent.remove(marker); marker.geometry.dispose(); marker.material.dispose(); marker = null; }
  if (outMat) { outMat.dispose(); outMat = null; }
}
function addOutline(p) {
  clearOutline();
  if (p.virtual) {
    marker = new THREE.Mesh(new THREE.SphereGeometry(p.mr || 0.35, 24, 16), new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45, depthTest: false }));
    marker.renderOrder = 10; marker.position.copy(p.anchor); marker.raycast = () => {}; L.root.add(marker);
    return;
  }
  outMat = new THREE.ShaderMaterial({ vertexShader: OUT_V, fragmentShader: OUT_F, side: THREE.BackSide, clipping: true,
    uniforms: { uThick: { value: 0.0055 }, uColor: { value: new THREE.Color(0x34d399) } } });
  outMat.clippingPlanes = p.cut ? [clipPlane] : [];
  for (const m of p.meshes) {
    let o;
    if (m.isInstancedMesh) { o = new THREE.InstancedMesh(m.geometry, outMat, m.count); o.instanceMatrix = m.instanceMatrix; }
    else o = new THREE.Mesh(m.geometry, outMat);
    o.raycast = () => {};
    m.add(o); outlines.push(o);
  }
}
function select(id) {
  clearOutline();
  if (L.sel) {
    const p = L.parts.get(L.sel);
    for (const mat of p.mats.values()) { mat.emissive.copy(mat.userData.em0); mat.emissiveIntensity = mat.userData.ei0; }
  }
  L.sel = id;
  if (id) {
    const p = L.parts.get(id);
    $('iname').textContent = p.name; $('itext').textContent = p.info; $('info').hidden = false;
    L.focus = L.root.localToWorld(p.anchor.clone());
    addOutline(p);
  } else $('info').hidden = true;
  renderParts();
}
$('infoX').onclick = () => L && select(null);

function onPick(id, fromList) {
  if (L.task && !L.task.done) {
    const t = L.tasks[L.task.i];
    if (t.t === 'find') { checkFind(id, t); return; }
  }
  select(L.sel === id && !fromList ? null : id);
}

function isShown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function bindPick() {
  const el = renderer.domElement;
  let down = null;
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  el.addEventListener('pointerup', e => {
    if (!down || !L) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t; down = null;
    if (moved > 8 || dt > 600) return;
    const r = el.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(L.root, true).filter(h => h.object.userData.part && isShown(h.object)
      && !(h.object.material.clippingPlanes && h.object.material.clippingPlanes.length && clipPlane.distanceToPoint(h.point) < 0));
    if (!hits.length) { if (!(L.task && !L.task.done)) select(null); return; }
    const inner = hits.find(h => !L.parts.get(h.object.userData.part).shell);
    const hh = inner || hits[0];
    let pid = hh.object.userData.part;
    if (L.region) pid = L.region(pid, L.root.worldToLocal(hh.point.clone())) || pid;
    onPick(pid, false);
  });
}

const tmpV = new THREE.Vector3();
const cV = new THREE.Vector3();
function updateLabels() {
  const w = stage.clientWidth, h = stage.clientHeight, far = Math.max(55, Math.min(w, h) * 0.14);
  cV.copy(L.center); L.root.localToWorld(cV); cV.project(camera);
  const cx = (cV.x + 1) / 2 * w, cy = (1 - cV.y) / 2 * h;
  const sides = [[], []];
  for (const p of L.parts.values()) {
    const show = !p.hidden && (L.showLabels || L.sel === p.id);
    p.vis = false;
    if (!show) { p.lbl.style.display = p.ln.style.display = 'none'; continue; }
    tmpV.copy(p.anchor); L.root.localToWorld(tmpV); tmpV.project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.1 || Math.abs(tmpV.y) > 1.1) { p.lbl.style.display = p.ln.style.display = 'none'; continue; }
    p.ax = (tmpV.x + 1) / 2 * w; p.ay = (1 - tmpV.y) / 2 * h;
    let dx = p.ax - cx, dy = p.ay - cy; const dl = Math.hypot(dx, dy) || 1;
    const right = dx >= 0;
    const half = (p.lbl.offsetWidth || 90) / 2 + 8;
    p.lx = right ? Math.min(w - half, Math.max(p.ax + far, cx + far * 1.2) ) : Math.max(half, Math.min(p.ax - far, cx - far * 1.2));
    p.ly = p.ay + dy / dl * far * 0.45;
    p.vis = true;
    sides[right ? 1 : 0].push(p);
  }
  for (const list of sides) {
    list.sort((a, b) => a.ly - b.ly);
    for (let i = 0; i < list.length; i++) {
      const prev = list[i - 1];
      list[i].ly = Math.max(list[i].ly, 18, prev ? prev.ly + 26 : -1e9);
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const nxt = list[i + 1];
      list[i].ly = Math.min(list[i].ly, h - 18, nxt ? nxt.ly - 26 : 1e9);
    }
  }
  for (const p of L.parts.values()) {
    if (!p.vis) continue;
    p.lbl.style.display = p.ln.style.display = '';
    const on = L.sel === p.id;
    p.lbl.classList.toggle('sel', on); p.ln.classList.toggle('sel', on);
    p.lbl.style.transform = `translate(${p.lx.toFixed(1)}px,${p.ly.toFixed(1)}px) translate(-50%,-50%)`;
    const ln = p.ln.querySelector('line'), ci = p.ln.querySelector('circle');
    ln.setAttribute('x1', p.ax.toFixed(1)); ln.setAttribute('y1', p.ay.toFixed(1)); ln.setAttribute('x2', p.lx.toFixed(1)); ln.setAttribute('y2', p.ly.toFixed(1));
    ci.setAttribute('cx', p.ax.toFixed(1)); ci.setAttribute('cy', p.ay.toFixed(1));
  }
}
$('lblBtn').onclick = e => { const b = e.currentTarget; b.classList.toggle('on'); if (L) L.showLabels = b.classList.contains('on'); };
$('rotBtn').onclick = e => { const b = e.currentTarget; b.classList.toggle('on'); controls && (controls.autoRotate = b.classList.contains('on')); };

let toastT = 0;
function toast(msg, bad) {
  const t = $('toast'); t.textContent = msg; t.classList.toggle('badt', !!bad); t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1400);
}

/* ---------- tasks ---------- */
$('taskBtn').onclick = () => {
  if (!L) return;
  if (L.task && !L.task.done) { L.task = null; $('task').hidden = true; $('taskBtn').textContent = 'Topshiriq'; return; }
  L.task = { i: 0, mistakes: 0, tries: 0, done: false, log: [], startedAt: Date.now() };
  $('taskBtn').textContent = "Topshiriqni to'xtatish";
  select(null);
  renderTask();
};
function renderTask(fb) {
  const T = L.task, el = $('task'); el.hidden = false;
  if (T.done) {
    const stars = T.mistakes === 0 ? 3 : T.mistakes <= 2 ? 2 : 1;
    el.innerHTML = `<div class="res"><div class="tp"><span>Natija</span><span>${L.tasks.length}/${L.tasks.length}</span></div><div class="big">${starStr(stars)}</div><div class="q" id="xpLine">Natija saqlanmoqda…</div><div style="font-size:13px;color:var(--mute)">Xatolar: ${T.mistakes}.</div><div class="opts"><button id="again">Qaytadan</button>${opts.onNext ? '<button id="nextTopic">Keyingi mavzu →</button>' : ''}</div></div>`;
    $('again').onclick = () => { L.task = { i: 0, mistakes: 0, tries: 0, done: false, log: [], startedAt: Date.now() }; renderTask(); };
    if (opts.onNext) $('nextTopic').onclick = () => opts.onNext();
    $('taskBtn').textContent = 'Topshiriq';
    if (!T.sent) {
      T.sent = true;
      Promise.resolve(opts.onFinish ? opts.onFinish({ answers: T.log, durationSec: Math.round((Date.now() - T.startedAt) / 1000) }) : null)
        .then(res => { const x = $('xpLine'); if (x) x.textContent = res ? (res.xpAwarded > 0 ? `+${res.xpAwarded} XP hisobingizga yozildi` : 'Natija saqlandi (bu yulduzlar uchun XP oldin olingan)') : 'Natija saqlandi'; })
        .catch(() => { const x = $('xpLine'); if (x) x.textContent = "Natijani saqlab bo'lmadi, internetni tekshiring."; });
    }
    return;
  }
  const t = L.tasks[T.i];
  const pct = Math.round(T.i / L.tasks.length * 100);
  let body = `<div class="tp"><span>${t.t === 'mcq' ? 'Savol' : t.t === 'check' ? 'Amaliy topshiriq' : 'Modelda toping'}</span><span>${T.i + 1}/${L.tasks.length}</span></div><div class="q">${esc(t.q)}</div>`;
  if (t.t === 'mcq') body += `<div class="opts">${t.a.map((a, i) => `<button data-i="${i}">${esc(a)}</button>`).join('')}</div>`;
  if (t.t === 'find') body += `<div style="font-size:13px;color:var(--mute)">Modeldagi qismni bosing (yoki pastdagi ro'yxatdan tanlang).</div>`;
  if (t.hint) body += `<div style="font-size:13px;color:var(--mute)">${esc(t.hint)}</div>`;
  if (fb) body += `<div class="fb ${fb.ok ? 'ok' : 'bad'}">${esc(fb.msg)}</div>`;
  body += `<div class="bar"><i style="width:${pct}%"></i></div>`;
  el.innerHTML = body;
  if (t.t === 'mcq') el.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    T.log.push({ i: T.i, a: +b.dataset.i });
    if (+b.dataset.i === t.c) next('To‘g‘ri!');
    else { miss(); renderTask({ ok: false, msg: "Noto'g'ri. Yana o'ylab ko'ring." }); }
  });
}
function miss() { L.task.mistakes++; L.task.tries++; }
function next(msg) {
  toast(msg || 'To‘g‘ri!');
  L.task.i++; L.task.tries = 0;
  if (L.task.i >= L.tasks.length) L.task.done = true;
  renderTask();
}
function checkFind(id, t) {
  const p = L.parts.get(id);
  L.task.log.push({ i: L.task.i, a: id });
  if (id === t.part) { select(id); next('To‘g‘ri! Bu — ' + p.name); return; }
  miss();
  let msg = 'Bu — ' + p.name + ". Boshqasini bosing.";
  if (L.task.tries >= 2) {
    const tp = L.parts.get(t.part);
    msg += tp.hidden ? ' Yordam: qatlamni qaytaring.' : ' Yordam: yashil yorliqqa qarang.';
    select(t.part); $('info').hidden = true;
  }
  toast('Bu — ' + p.name, true);
  renderTask({ ok: false, msg });
}

/* =====================================================================
   BUILDERS
   ===================================================================== */
const BUILD = {};

function mitoObj(r = 0.22, len = 0.62) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(r, len, 10, 20), M(0xfb923c, { op: 0.42, r: 0.25, cc: 0.8, rim: 0.8, bump: 'organic', bs: 0.6 })));
  g.add(mesh(new THREE.CapsuleGeometry(r * 0.84, len * 0.95, 8, 16), M(0xfed7aa, { op: 0.35, r: 0.5 })));
  const cm = M(0xea580c, { r: 0.4, cc: 0.4, ds: true, e: 0x431407, ei: 0.3 });
  const n = 7;
  for (let i = 0; i < n; i++) {
    const y = -len / 2 - r * 0.4 + (i + 0.5) * (len + r * 0.8) / n;
    const rad = Math.sqrt(Math.max(0.01, r * r - Math.max(0, Math.abs(y) - len / 2) ** 2)) * 0.8;
    const pl = mesh(new THREE.CylinderGeometry(rad, rad, 0.022, 18, 1, false, 0, Math.PI * 1.25), cm, V(0, y, 0), [0, (i % 2) * Math.PI, 0]);
    g.add(pl);
  }
  return g;
}
function golgi(c, id, pos, rot, col) {
  const g = new THREE.Group();
  const m = M(col, { r: 0.4, cc: 0.6, ds: true });
  for (let i = 0; i < 5; i++) {
    const r = 0.85 - i * 0.08;
    const cap = new THREE.SphereGeometry(r, 28, 8, 0, Math.PI * 2, 0, 0.55);
    g.add(mesh(cap, m, V(0, i * 0.11, 0), null, [1, 0.45, 0.7]));
  }
  const vg = new THREE.SphereGeometry(0.07, 10, 8);
  for (let i = 0; i < 6; i++) g.add(mesh(vg, m, V(rr(-0.8, 0.8), rr(0.2, 0.8), rr(-0.6, 0.6))));
  g.position.copy(pos); g.rotation.set(...rot);
  c.add(id, g); c.wobble(g, 0.03);
}
function nucleus(c, N, r) {
  c.add('yadro', mesh(blob(r, 44, 0.04, 3, 7), M(0xa78bfa, { op: 0.3, r: 0.3, cc: 0.6, ds: true, rim: 0.6, bump: 'organic', bs: 0.6 }), N));
  const pm = M(0x4c1d95, { r: 0.6 });
  const pg = new THREE.SphereGeometry(0.05, 8, 6);
  const nr = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const d = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(r * 1.01);
    nr.add(mesh(pg, pm, d));
  }
  nr.position.copy(N);
  c.add('yadro', nr);
  c.add('yadrocha', mesh(blob(r * 0.38, 28, 0.03, 6, 3), M(0x5b21b6, { r: 0.55, cc: 0.4 }), N.clone().add(V(0.2, 0.15, 0.15))));
  const chm = M(0xd8b4fe, { r: 0.5, e: 0x3b0764, ei: 0.4 });
  const chg = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const pts = [];
    let p = V(rr(-0.5, 0.5), rr(-0.5, 0.5), rr(-0.5, 0.5)).multiplyScalar(r);
    for (let i = 0; i < 7; i++) { pts.push(p.clone()); p.add(V(rr(-0.35, 0.35), rr(-0.35, 0.35), rr(-0.35, 0.35)).multiplyScalar(r)); p.clampLength(0, r * 0.75); }
    chg.add(new THREE.Mesh(tubeG(pts, 0.028, 40, 5), chm));
  }
  chg.position.copy(N);
  c.add('xromatin', chg);
  // rough ER around nucleus with ribosomes
  const er = new THREE.Group();
  const em = M(0xf783ac, { op: 0.85, r: 0.35, cc: 0.5, ds: true });
  const ribPts = [];
  for (let i = 0; i < 4; i++) {
    const R = r + 0.35 + i * 0.24;
    const g = new THREE.TorusGeometry(R, 0.06, 8, 48, 2.3 + i * 0.25);
    const t = mesh(g, em, null, [0, Math.PI / 2 + 0.3 * i, 0.4 + i * 0.5], [1, 1, 0.55]);
    er.add(t);
    t.updateMatrix();
    for (let k = 0; k < 18; k++) {
      const a = rnd() * (2.3 + i * 0.25);
      ribPts.push(V(Math.cos(a) * R, Math.sin(a) * R, rr(-0.09, 0.09)).applyMatrix4(t.matrix));
    }
  }
  er.position.copy(N);
  c.add('er', er);
  return ribPts.map(p => p.add(N));
}
function ribosomes(c, pts, color = 0x6b4226) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 8, 6), M(color, { r: 0.6 }), pts.length);
  const mt = new THREE.Matrix4();
  pts.forEach((p, i) => im.setMatrixAt(i, mt.makeTranslation(p.x, p.y, p.z)));
  c.add('ribosoma', im);
}

/* ---------- plant cell ---------- */
BUILD.osimlik = c => {
  c.cam = { pos: [5.5, 4, 11], target: [0, 0, 0], min: 3, max: 26 };
  c.part('devor', 'Hujayra devori', "Hujayra devori — asosan sellulozadan iborat mustahkam qobiq. Hujayraga shakl beradi va uni himoya qiladi. Hujayra devori o'simlik, zamburug' va bakteriyalarda bo'ladi, hayvon hujayrasida yo'q.", { shell: true });
  c.part('membrana', 'Hujayra membranasi', "Hujayra membranasi (plazmatik membrana) — yupqa, yarim o'tkazuvchan parda. Hujayraga qaysi moddalar kirib, qaysilari chiqishini boshqaradi.", { shell: true });
  c.part('vakuola', 'Markaziy vakuola', "Markaziy vakuola — hujayra shirasi bilan to'la katta pufak. Suv, tuz va zaxira moddalarni saqlaydi, hujayrani tarang tutadi (turgor bosimi).");
  c.part('yadro', 'Yadro', "Yadro — hujayraning boshqaruv markazi. Ichida irsiy axborot (DNK) saqlanadi. Ikki qavatli yadro qobig'ida teshikchalar bor, ular orqali moddalar almashinadi.");
  c.part('yadrocha', 'Yadrocha', "Yadrocha — yadro ichidagi zich tanacha. Bu yerda ribosomalarning qismlari hosil bo'ladi.");
  c.part('xromatin', 'Xromatin', "Xromatin — DNK va oqsillardan iborat ingichka iplar. Hujayra bo'linishidan oldin zichlashib xromosomalarga aylanadi.");
  c.part('xloroplast', 'Xloroplast', "Xloroplast — yashil plastida. Xlorofill yordamida quyosh nuri energiyasidan foydalanib fotosintez qiladi: karbonat angidrid + suv → glyukoza + kislorod. Ichidagi tangacha to'plamlari grana deyiladi.");
  c.part('mito', 'Mitoxondriya', "Mitoxondriya — hujayraning «energiya stansiyasi». Glyukozani kislorod yordamida parchalab, ATF ko'rinishidagi energiya hosil qiladi. Ichki membranasi burmali (kristalar).");
  c.part('er', 'Endoplazmatik to‘r', "Endoplazmatik to'r (EPT) — hujayra bo'ylab kanallar tizimi. Donador EPT ustida ribosomalar joylashib oqsil hosil qiladi; moddalar shu kanallar orqali tashiladi.");
  c.part('golji', 'Golji apparati', "Golji apparati — yassi pufakchalar to'plami. Oqsil va boshqa moddalarni saralab, «qadoqlab» kerakli joyga yoki hujayradan tashqariga jo'natadi.");
  c.part('ribosoma', 'Ribosomalar', "Ribosomalar — juda mayda donachalar. Aminokislotalardan oqsil yig'adi. Sitoplazmada erkin yoki EPT ustida bo'ladi.", { anchor: V(1.2, -2.2, 1.9) });

  const wall = new RoundedBoxGeometry(9.2, 6.2, 6.2, 6, 1.35); organic(wall, 0.05, 0.9, 2);
  c.add('devor', mesh(wall, M(0x4ade80, { op: 0.12, r: 0.35, cc: 0.7, ds: true, e: 0x052e16, ei: 0.3, rim: 0.55, bump: 'blotch', bs: 0.8 })));
  const mem = new RoundedBoxGeometry(8.6, 5.6, 5.6, 6, 1.1); organic(mem, 0.06, 1.1, 5);
  c.add('membrana', mesh(mem, M(0xd9f99d, { op: 0.07, r: 0.25, cc: 0.5, ds: true, rim: 0.35 })));
  c.add('vakuola', mesh(blob(1, 48, 0.07, 2.2, 3), M(0x7dd3fc, { op: 0.22, r: 0.06, cc: 1, e: 0x0c4a6e, ei: 0.25, rim: 0.6 }), V(0.9, -0.1, 0), null, [3.0, 1.9, 1.9]));
  const N = V(-2.75, 0.45, 0.5);
  const ribER = nucleus(c, N, 1.05);
  // chloroplasts
  const chlPos = [[-1.5, 2.0, 1.6], [0.5, 2.15, -1.5], [2.6, 1.95, 1.2], [3.2, -1.85, -1.0], [-0.8, -2.1, 1.8], [1.6, -2.05, 1.95], [-3.3, -1.6, -1.2], [-1.0, 1.95, -2.0], [3.5, 1.4, -1.6]];
  const chM = M(0x22a33b, { op: 0.5, r: 0.35, cc: 0.8, sh: 0.4, e: 0x052e16, ei: 0.35, rim: 0.5, bump: 'organic', bs: 0.7 });
  const grM = M(0x14532d, { r: 0.5 });
  const grG = new THREE.CylinderGeometry(0.12, 0.12, 0.026, 16);
  chlPos.forEach(p => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.SphereGeometry(0.5, 32, 20), chM, null, null, [1.5, 0.62, 0.9]));
    for (let s = 0; s < 4; s++) for (let k = 0; k < 5; k++) g.add(mesh(grG, grM, V(-0.48 + s * 0.32, -0.07 + k * 0.035, rr(-0.12, 0.12))));
    g.position.set(...p); g.rotation.set(rr(-0.5, 0.5), rr(0, 3), rr(-0.4, 0.4));
    c.add('xloroplast', g); c.wobble(g, 0.06);
  });

  [[-1.6, -1.1, -2.0], [3.4, 0.9, -1.9], [-3.4, 1.4, 1.5], [0.3, -2.3, 0.2], [-0.2, 1.9, 2.0]].forEach(p => {
    const o = mitoObj(); o.position.set(...p); o.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
    c.add('mito', o); c.wobble(o, 0.05);
  });
  golgi(c, 'golji', V(-1.6, -1.0, 1.9), [0.4, 0.3, -0.2], 0xfacc15);
  const free = [];
  while (free.length < 160) {
    const p = V(rr(-4, 4), rr(-2.5, 2.5), rr(-2.5, 2.5));
    const vq = ((p.x - 0.9) / 3.1) ** 2 + (p.y / 2) ** 2 + (p.z / 2) ** 2;
    if (vq > 1.05 && p.distanceTo(N) > 1.3) free.push(p);
  }
  ribosomes(c, free.concat(ribER));
  c.layers = [{ name: 'Hujayra devori', parts: ['devor'], mode: 'hide' }, { name: 'Membrana', parts: ['membrana'], mode: 'hide' }, { name: 'Yadro qobig‘i', parts: ['yadro'], mode: 'hide' }];
  c.tasks = [
    { t: 'find', part: 'xloroplast', q: 'Fotosintez qiladigan organoidni toping.' },
    { t: 'find', part: 'vakuola', q: "Hujayra shirasi to'plangan eng katta pufakni toping." },
    { t: 'find', part: 'yadro', q: 'Irsiy axborot saqlanadigan qismni toping.' },
    { t: 'mcq', q: "Qaysi organoid faqat o'simlik hujayrasida bo'ladi?", a: ['Mitoxondriya', 'Xloroplast', 'Ribosoma'], c: 1 },
    { t: 'mcq', q: 'Hujayra devori asosan nimadan iborat?', a: ['Selluloza', 'Oqsil', "Yog'"], c: 0 },
  ];
};

/* ---------- animal cell ---------- */
BUILD.hayvon = c => {
  c.cam = { pos: [4, 3, 11], target: [0, 0, 0], min: 3, max: 26 };
  c.part('membrana', 'Hujayra membranasi', "Hujayra membranasi — hayvon hujayrasini o'rab turgan yupqa, egiluvchan parda. Hujayra devori yo'qligi uchun hayvon hujayrasi shakli o'zgaruvchan bo'ladi. Membrana moddalarning kirishi va chiqishini boshqaradi.", { shell: true });
  c.part('yadro', 'Yadro', "Yadro — hujayraning boshqaruv markazi. DNK shu yerda saqlanadi va hujayrada qaysi oqsillar hosil bo'lishini belgilaydi.");
  c.part('yadrocha', 'Yadrocha', 'Yadrocha — yadro ichidagi zich tanacha, ribosoma qismlari shu yerda hosil bo‘ladi.');
  c.part('xromatin', 'Xromatin', "Xromatin — DNK va oqsillardan iborat iplar; bo'linishda xromosomalarga aylanadi.");
  c.part('mito', 'Mitoxondriya', "Mitoxondriya — energiya stansiyasi. Hujayra nafasi orqali ATF hosil qiladi. Mushak hujayralarida ayniqsa ko'p bo'ladi.");
  c.part('er', 'Donador EPT', 'Donador endoplazmatik to‘r — ustida ribosomalar bor kanallar. Oqsil hosil qiladi va tashiydi.');
  c.part('silliq', 'Silliq EPT', "Silliq endoplazmatik to'r — ribosomasiz kanallar. Yog'lar va uglevodlar hosil bo'lishida qatnashadi.");
  c.part('golji', 'Golji apparati', "Golji apparati — moddalarni saralaydi, pufakchalarga joylab jo'natadi; lizosomalarni ham hosil qiladi.");
  c.part('lizosoma', 'Lizosoma', "Lizosoma — hazm qiluvchi fermentlar bor pufakcha. Eskirgan qismlarni va hujayraga tushgan zarrachalarni parchalaydi.");
  c.part('sentriola', 'Hujayra markazi', "Hujayra markazi — ikkita sentrioladan iborat. Hujayra bo'linganda bo'linish urchug'ini hosil qilishda qatnashadi. Hayvon hujayrasida bo'ladi.");
  c.part('ribosoma', 'Ribosomalar', 'Ribosomalar — oqsil hosil qiluvchi mayda donachalar.', { anchor: V(2.2, 2.4, 1.6) });

  c.add('membrana', mesh(blob(4.4, 72, 0.22, 0.55, 11), M(0xfda4af, { op: 0.08, r: 0.3, cc: 0.6, ds: true, e: 0x4c0519, ei: 0.25, rim: 0.7, bump: 'blotch', bs: 0.8 })));
  c.add('membrana', mesh(blob(4.3, 48, 0.2, 0.55, 11), M(0xffe4e6, { op: 0.05, r: 0.5, rim: 0.25 })));
  const N = V(-0.4, 0.2, 0);
  const ribER = nucleus(c, N, 1.25);

  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, rad = rr(2.5, 3.1);
    const o = mitoObj(0.24, 0.7); o.position.set(Math.cos(a) * rad, rr(-1.6, 1.6), Math.sin(a) * rad * 0.8); o.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
    c.add('mito', o); c.wobble(o, 0.06);
  }
  const sm = M(0xfdba74, { op: 0.9, r: 0.35, cc: 0.5 });
  const sg = new THREE.Group();
  for (let k = 0; k < 5; k++) {
    const pts = []; let p = V(rr(-0.5, 0.5), rr(-0.5, 0.5), rr(-0.5, 0.5));
    for (let i = 0; i < 6; i++) { pts.push(p.clone()); p.add(V(rr(-0.5, 0.5), rr(-0.4, 0.4), rr(-0.5, 0.5))); }
    sg.add(new THREE.Mesh(tubeG(pts, 0.07, 50, 8), sm));
  }
  sg.position.set(1.8, -1.7, -0.9);
  c.add('silliq', sg);
  golgi(c, 'golji', V(2.0, 1.2, 0.9), [0.5, -0.6, 0.3], 0xfacc15);
  const lm = M(0xc084fc, { r: 0.3, cc: 0.8, e: 0x3b0764, ei: 0.3, bump: 'organic', bs: 0.6 });
  [[-2.4, -1.6, 1.2], [0.8, 2.3, -1.4], [2.6, -0.2, 1.7], [-2.2, 1.9, -1.3], [0.2, -2.6, 1.3]].forEach(p => {
    const o = mesh(blob(0.28, 20, 0.02, 6, rr(0, 9)), lm, V(...p)); c.add('lizosoma', o); c.wobble(o, 0.05);
  });
  const cg = new THREE.Group(), cm = M(0x60a5fa, { r: 0.35, cc: 0.6, e: 0x172554, ei: 0.3 });
  for (let s = 0; s < 2; s++) {
    const one = new THREE.Group();
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; one.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), cm, V(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14))); }
    if (s) { one.rotation.x = Math.PI / 2; one.position.set(0.25, 0.05, 0); }
    cg.add(one);
  }
  cg.position.set(1.2, -0.4, 2.3);
  c.add('sentriola', cg);
  const free = [];
  while (free.length < 180) {
    const p = V(rr(-3.6, 3.6), rr(-3.6, 3.6), rr(-3.6, 3.6));
    if (p.length() < 3.7 && p.distanceTo(N) > 1.45) free.push(p);
  }
  ribosomes(c, free.concat(ribER));
  c.layers = [{ name: 'Membrana', parts: ['membrana'], mode: 'hide' }, { name: 'Yadro qobig‘i', parts: ['yadro'], mode: 'hide' }];
  c.tasks = [
    { t: 'find', part: 'mito', q: 'Hujayraga energiya beradigan organoidni toping.' },
    { t: 'find', part: 'lizosoma', q: 'Hazm qiluvchi fermentlari bor pufakchani toping.' },
    { t: 'find', part: 'sentriola', q: "Bo'linishda qatnashadigan hujayra markazini toping." },
    { t: 'mcq', q: 'Hayvon hujayrasida qaysi qism yo‘q?', a: ['Hujayra devori', 'Membrana', 'Yadro'], c: 0 },
    { t: 'mcq', q: 'Oqsilni qaysi organoid hosil qiladi?', a: ['Lizosoma', 'Ribosoma', 'Golji apparati'], c: 1 },
  ];
};

/* ---------- real anatomy (BodyParts3D) ---------- */
const anatCache = {};
async function anat(name) { return anatCache[name] || (anatCache[name] = fetch((opts.modelBase || '/biolab/models/') + name + '.json').then(r => { if (!r.ok) throw new Error('model ' + r.status); return r.json(); }).catch(e => { delete anatCache[name]; throw e; })); }
function b64(str, T) { const bin = atob(str), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); }
function anatGeo(d, o) {
  const q = b64(d.p, Uint16Array), idx = b64(d.i, d.i32 ? Uint32Array : Uint16Array);
  const n = q.length / 3, pos = new Float32Array(q.length);
  for (let i = 0; i < n; i++) {
    const X = d.min[0] + q[i * 3] / 65535 * d.size[0], Y = d.min[1] + q[i * 3 + 1] / 65535 * d.size[1], Z = d.min[2] + q[i * 3 + 2] / 65535 * d.size[2];
    pos[i * 3] = (X - o.c[0]) * o.s; pos[i * 3 + 1] = (Z - o.c[2]) * o.s; pos[i * 3 + 2] = -(Y - o.c[1]) * o.s;
  }
  let ind = idx;
  if (o.clip) {
    const r2 = (o.clip * o.s) ** 2, keep = [];
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3; if (pos[a] ** 2 + pos[a + 1] ** 2 + pos[a + 2] ** 2 < r2) keep.push(idx[t], idx[t + 1], idx[t + 2]); }
    ind = n < 65536 ? new Uint16Array(keep) : new Uint32Array(keep);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ind, 1)); g.computeVertexNormals();
  return g;
}
const BP3D = "3D modellar: BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan litsenziyasi. Haqiqiy odam MRI tasvirlari asosida yasalgan; veb uchun soddalashtirildi.";

/* ---------- heart ---------- */
BUILD.yurak = async c => {
  c.cam = { pos: [0, 0.4, 13], target: [0, 0, 0], min: 3, max: 24 };
  const S = 0.042, A = (x, y, z) => V(x * S, y * S, z * S);
  c.part('miokard', 'Yurak devori (miokard)', "Miokard — yurakning mushak devori. To'xtovsiz qisqarib, qonni tomirlarga haydaydi. Chap qorincha devori eng qalin, chunki u qonni butun tanaga yuboradi.");
  c.part('ong_b', "O'ng bo'lmacha", "O'ng bo'lmacha — kovak venalar orqali tanadan qaytgan, karbonat angidridga boy (vena) qonni qabul qiladi.", { virtual: true, anchor: A(-38, 10, 2) });
  c.part('chap_b', "Chap bo'lmacha", "Chap bo'lmacha — o'pka venalaridan kislorodga boy (arterial) qonni qabul qiladi.", { virtual: true, anchor: A(8, 24, -30) });
  c.part('ong_q', "O'ng qorincha", "O'ng qorincha — vena qonini o'pka arteriyasi orqali o'pkaga haydaydi. Bu kichik qon aylanish doirasi.", { virtual: true, anchor: A(-12, -12, 26) });
  c.part('chap_q', 'Chap qorincha', "Chap qorincha — yurakning eng kuchli kamerasi. Kislorodga boy qonni aorta orqali butun tanaga haydaydi. Bu katta qon aylanish doirasi.", { virtual: true, anchor: A(22, -14, -8) });
  c.part('aorta', 'Aorta', "Aorta — tanadagi eng yirik arteriya. Chap qorinchadan chiqadi, yoy hosil qilib pastga tushadi va kislorodga boy qonni butun tanaga tarqatadi.");
  c.part('opka_a', "O'pka arteriyasi", "O'pka arteriyasi — o'ng qorinchadan vena qonini o'pkaga olib boradi. Arteriya bo'lsa ham, unda kislorodi kam qon oqadi. Bu yerda uning o'pka ichidagi shoxlari ham ko'rinadi.");
  c.part('opka_v', "O'pka venalari", "O'pka venalari — o'pkada kislorodga to'yingan qonni chap bo'lmachaga olib keladi.");
  c.part('kovak', 'Kovak venalar', "Yuqori va pastki kovak venalar — tanadan qaytgan qonni o'ng bo'lmachaga olib keladi.");
  c.part('toj', 'Toj arteriyalar', "Toj (koronar) arteriyalar — yurak mushagining o'zini qon bilan ta'minlaydi. Ular to'silib qolsa, infarkt yuz beradi.");
  c.part('yvena', 'Yurak venalari', "Yurak venalari va toj sinus — yurak mushagidan qaytgan qonni o'ng bo'lmachaga yig'adi.");
  c.part('klapan', "O'pka arteriyasi klapani", "Yarimoysimon klapan — o'ng qorinchadan o'pka arteriyasiga chiqqan qon orqaga qaytmasligi uchun yopiladi. Yurakda yana uch tavaqali, ikki tavaqali va aorta klapanlari bor.");
  c.part('sorgich', "So'rg'ichsimon mushaklar", "So'rg'ichsimon mushaklar — qorinchalar ichidagi mushak bo'rtiqlari. Paylar orqali tavaqali klapanlarni ushlab, ular bo'lmachaga ag'darilib ketishiga yo'l qo'ymaydi.");
  const d = await anat('yurak');
  const O = { s: S, c: [21.4, -121.9, 1237.0] }, OC = { s: S, c: O.c, clip: 74 };
  const muscle = M(0x7a1414, { r: 0.52, cc: 0.75, ccr: 0.18, sh: 0.2, shc: 0xff9a9a, e: 0x140101, ei: 0.4 });
  const art = M(0xb72b2b, { r: 0.42, cc: 0.75, ccr: 0.2, sh: 0.3, e: 0x300000, ei: 0.3 });
  const vein = M(0x3b4f9f, { r: 0.42, cc: 0.7, ccr: 0.2, sh: 0.3, e: 0x0b1440, ei: 0.3 });
  const vg = new THREE.Group(); c.root.add(vg);
  c.add('miokard', new THREE.Mesh(anatGeo(d.miokard, O), muscle), vg);
  c.add('sorgich', new THREE.Mesh(anatGeo(d.sorgich, O), M(0xb83a3a, { r: 0.5, cc: 0.5 })), vg);
  c.add('toj', new THREE.Mesh(anatGeo(d.toj, O), M(0xd03232, { r: 0.35, cc: 0.8, e: 0x400000, ei: 0.3 })), vg);
  c.add('yvena', new THREE.Mesh(anatGeo(d.yvena, O), M(0x5a4fa8, { r: 0.4, cc: 0.7 })), vg);
  c.add('klapan', new THREE.Mesh(anatGeo(d.klapan, O), M(0xf1e3cf, { r: 0.5, sh: 0.6 })));
  c.add('aorta', new THREE.Mesh(anatGeo(d.aorta, OC), art));
  c.add('opka_a', new THREE.Mesh(anatGeo(d.opka_a, OC), vein));
  c.add('opka_v', new THREE.Mesh(anatGeo(d.opka_v, OC), M(0xc9433f, { r: 0.42, cc: 0.7, ccr: 0.2 })));
  c.add('kovak', new THREE.Mesh(anatGeo(d.kovak, OC), vein));
  const chambers = ['ong_b', 'chap_b', 'ong_q', 'chap_q'];
  c.region = (id, p) => {
    if (id !== 'miokard' || !c.parts.get('miokard').cut) return null;
    let best = null, bd = 1e9;
    for (const ch of chambers) { const dd = p.distanceTo(c.parts.get(ch).anchor); if (dd < bd) { bd = dd; best = ch; } }
    return bd < 1.7 ? best : null;
  };
  let beating = true, bt = 0;
  c.actions.push({ label: 'Urishni to‘xtatish', label2: 'Urishni davom ettirish', toggle: true, on: false, fn: a => { beating = !!a.on; } });
  c.ticks.push((t, dt) => {
    if (beating) bt += dt;
    const ph = bt * 2 * Math.PI * 1.15, bv = Math.pow(Math.max(0, Math.sin(ph)), 4);
    vg.scale.setScalar(1 - 0.035 * bv);
  });
  c.layers = [{ name: 'Old yarmi kesildi', parts: ['miokard', 'aorta', 'opka_a', 'opka_v', 'kovak', 'toj', 'yvena'], mode: 'cut' }, { name: 'Mushak devori', parts: ['miokard', 'toj', 'yvena'], mode: 'hide' }];
  c.credit = BP3D;
  c.tasks = [
    { t: 'find', part: 'chap_q', q: 'Qonni butun tanaga haydaydigan kamerani toping.', hint: "Maslahat: qatlamni ochib (yurakni kesib), devorning chap pastki ichki qismini bosing." },
    { t: 'find', part: 'aorta', q: 'Tanadagi eng yirik arteriyani toping.' },
    { t: 'find', part: 'kovak', q: "Tanadan qonni o'ng bo'lmachaga olib keladigan venalarni toping." },
    { t: 'mcq', q: 'Tinch holatda yurak bir daqiqada taxminan necha marta uradi?', a: ['30–40', '60–80', '150–200'], c: 1 },
    { t: 'mcq', q: 'Kislorodga boy qon tanaga qaysi tomir orqali chiqadi?', a: ['Aorta', "O'pka arteriyasi", 'Kovak vena'], c: 0 },
  ];
};

/* ---------- skeleton ---------- */
BUILD.skelet = async c => {
  c.cam = { pos: [2.8, 0.6, 14], target: [0, 0.15, 0], min: 2, max: 25 };
  const info = {
    bosh: ['Bosh suyagi', "Bosh suyagi (kalla) — miyani himoya qiladi. Miya va yuz qismidan iborat; suyaklari choklar orqali harakatsiz birikkan."],
    jag: ["Pastki jag'", "Pastki jag' — bosh suyagining yagona harakatchan suyagi. Chaynash va gapirishda qatnashadi."],
    umurtqa: ["Umurtqa pog'onasi", "Umurtqa pog'onasi 33–34 umurtqadan iborat: bo'yin (7), ko'krak (12), bel (5), dumg'aza va dum. Orqa miyani himoya qiladi. Umurtqalar orasida tog'ay disklar bor, S-simon egriligi yurganda zarbni yumshatadi."],
    qovurga: ["Qovurg'alar", "Qovurg'alar — 12 juft. Ko'krak qafasini hosil qilib, yurak va o'pkani himoya qiladi. Yuqori 7 jufti to'sh suyagiga tog'aylar orqali birikadi, oxirgi 2 jufti erkin."],
    tosh: ["To'sh suyagi", "To'sh suyagi — ko'krak qafasining old qismidagi yassi suyak. Qovurg'alar unga tog'aylar orqali birikadi."],
    omrov: ["O'mrov suyagi", "O'mrov suyagi — qo'lni tanaga bog'lab turadi, yelka kamari tarkibiga kiradi."],
    kurak: ['Kurak', "Kurak — orqadagi uchburchak yassi suyak. Yelka bo'g'imini hosil qilishda qatnashadi."],
    yelka: ['Yelka suyagi', "Yelka suyagi — qo'lning yuqori qismidagi uzun naysimon suyak."],
    bilak: ['Bilak suyaklari', "Bilak ikki suyakdan iborat: bilak suyagi va tirsak suyagi. Ular kaftni burish imkonini beradi."],
    qolp: ["Qo'l panjasi", "Qo'l panjasi 27 ta suyakdan iborat: kaft usti (8), kaft (5) va barmoq falangalari (14). Bu modelda kaft va barmoq suyaklari ko'rsatilgan."],
    tos: ['Tos suyaklari', "Tos suyaklari umurtqa pog'onasi bilan oyoqlarni bog'laydi va qorin bo'shlig'i a'zolarini himoya qiladi."],
    son: ['Son suyagi', "Son suyagi — tanadagi eng uzun va eng mustahkam suyak."],
    tizza: ["Tizza qopqog'i", "Tizza qopqog'i — tizza bo'g'imini old tomondan himoya qiluvchi kichik suyak."],
    boldir: ['Boldir suyaklari', "Boldir katta boldir va kichik boldir suyaklaridan iborat."],
    oyoqp: ['Oyoq panjasi', "Oyoq panjasi 26 ta suyakdan iborat. Gumbazsimon tuzilishi yurganda zarbni yumshatadi."],
  };
  for (const k in info) c.part(k, info[k][0], info[k][1]);
  const d = await anat('skelet');
  const bm = M(0xe6dcc6, { r: 0.62, cc: 0.15, ccr: 0.4, sh: 0.35, shc: 0xfff4dc });
  const O = { s: 0.0054, c: [0, -115, 790] };
  for (const k in info) c.add(k, new THREE.Mesh(anatGeo(d[k], O), bm));
  c.root.add(shadowDisc(1.5, (-4 - 790) * 0.0054 - 0.01));
  c.credit = BP3D;
  c.tasks = [
    { t: 'find', part: 'son', q: 'Tanadagi eng uzun suyakni toping.' },
    { t: 'find', part: 'bosh', q: 'Miyani himoya qiladigan suyakni toping.' },
    { t: 'find', part: 'qovurga', q: "Yurak va o'pkani o'rab turgan suyaklarni toping." },
    { t: 'mcq', q: 'Katta yoshdagi odam skeletida taxminan nechta suyak bor?', a: ['106', '206', '306'], c: 1 },
    { t: 'mcq', q: "Qovurg'alar necha juft?", a: ['10', '12', '14'], c: 1 },
  ];
};

/* ---------- more organs (BodyParts3D) ---------- */
function organTopic(spec) {
  return async c => {
    c.cam = spec.cam;
    for (const p of spec.parts) c.part(p.id, p.name, p.info, p.o || {});
    const d = await anat(spec.file);
    const groups = {};
    for (const p of spec.parts) {
      let parent;
      if (p.g) { if (!groups[p.g]) { groups[p.g] = new THREE.Group(); c.root.add(groups[p.g]); } parent = groups[p.g]; }
      const mat = M(p.col, Object.assign({ r: 0.55, cc: 0.55, ccr: 0.28, sh: 0.3 }, p.m || {}));
      c.add(p.id, new THREE.Mesh(anatGeo(d[p.id], { s: spec.s, c: spec.c, clip: p.clip }), mat), parent);
    }
    c.layers = spec.layers || []; c.tasks = spec.tasks; c.credit = BP3D; c.clip = spec.clip;
    if (spec.extra) spec.extra(c, groups);
  };
}
BUILD.miya = organTopic({
  file: 'miya', s: 0.028, c: [0, -90, 1556], cam: { pos: [5.2, 1.7, 6.6], target: [0, 0, 0], min: 2.5, max: 20 },
  clip: [-1, 0, 0, 0.0],
  parts: [
    { id: 'peshona', col: 0xd8958a, m: { r: 0.6, cc: 0.6, ccr: 0.3, sh: 0.15 }, name: "Peshona bo'lagi", info: "Peshona bo'lagi — fikrlash, reja tuzish, qaror qabul qilish va ixtiyoriy harakatlarni boshqaradi. Oldingi markaziy pushtada harakat markazi joylashgan." },
    { id: 'tepa', col: 0xd09aa0, m: { r: 0.6, cc: 0.6, ccr: 0.3, sh: 0.15 }, name: "Tepa bo'lagi", info: "Tepa bo'lagi — teri sezgilari (tegish, og'riq, harorat) shu yerda qabul qilinadi; fazoda mo'ljal olishga yordam beradi." },
    { id: 'chakka', col: 0xd49c84, m: { r: 0.6, cc: 0.6, ccr: 0.3, sh: 0.15 }, name: "Chakka bo'lagi", info: "Chakka bo'lagi — eshitish markazi joylashgan; nutqni tushunish va xotirada qatnashadi." },
    { id: 'ensa', col: 0xcc9298, m: { r: 0.6, cc: 0.6, ccr: 0.3, sh: 0.15 }, name: "Ensa bo'lagi", info: "Ensa bo'lagi — ko'rish markazi. Ko'zdan kelgan signallar shu yerda tasvirga aylanadi." },
    { id: 'oqmodda', col: 0xf1e9df, name: 'Oq modda', info: "Oq modda — nerv tolalaridan iborat. Kulrang po'stloq ostida joylashib, miya qismlari orasida signallarni o'tkazadi." },
    { id: 'miyacha', col: 0xc98a80, m: { r: 0.6, cc: 0.6, ccr: 0.3, sh: 0.15 }, name: 'Miyacha', info: "Miyacha — harakatlar muvofiqligi va muvozanatni saqlaydi. Masalan, velosiped haydash yoki yozishdagi aniq harakatlarni boshqaradi." },
    { id: 'korik', col: 0xe3b5a6, name: "Varoliy ko'prigi", info: "Varoliy ko'prigi — bosh miya, orqa miya va miyacha orasida signallarni o'tkazadi; nafasni boshqarishda qatnashadi." },
    { id: 'uzunchoq', col: 0xe8bfae, name: 'Uzunchoq miya', info: "Uzunchoq miya — hayot uchun muhim markazlar shu yerda: nafas olish, yurak urishi, yutish, yo'tal va aksirish reflekslari." },
    { id: 'orta', col: 0xdcab9c, name: "O'rta miya", info: "O'rta miya — yorug'lik yoki tovush tomonga burilish kabi mo'ljal reflekslari va muskul tonusini boshqaradi." },
    { id: 'talamus', col: 0xcf9a9f, name: 'Oraliq miya', info: "Oraliq miya — talamus sezgi signallarini po'stloqqa yo'naltiradi; gipotalamus tana harorati, ochlik, chanqoq va gormonlarni boshqaradi." },
    { id: 'qadoq', col: 0xf7f1e6, name: 'Qadoqsimon tana', info: "Qadoqsimon tana — ikki yarim sharni bog'lovchi eng katta nerv tolalari ko'prigi. Bu yerda gumbaz (forniks) ham ko'rinadi." },
    { id: 'qorincha', col: 0x5ea8ff, m: { op: 0.75, r: 0.2, cc: 1, e: 0x0b2a55, ei: 0.4 }, name: 'Miya qorinchalari', info: "Miya qorinchalari — miya ichidagi bo'shliqlar. Ular likvor (orqa miya suyuqligi) bilan to'la; bu suyuqlik miyani zarbdan himoya qiladi va oziqlantiradi." },
    { id: 'limbik', col: 0xe39a7c, name: 'Limbik tizim', info: "Limbik tizim — gippokamp yangi xotiralarni hosil qiladi, belbog' pushtasi his-tuyg'ular bilan bog'liq." },
    { id: 'yadrolar', col: 0xb88576, name: "Po'stloq osti yadrolari", info: "Po'stloq osti yadrolari (dumli yadro va qobiq) — harakatlarni silliq va to'g'ri bajarishga yordam beradi." },
    { id: 'korish', col: 0xf2deb0, name: 'Ko‘ruv nervlari', info: "Ko'ruv nervlari — ko'zdan olingan tasvir signallarini miyaga olib boradi." },
  ],
  layers: [
    { name: "O'rtasidan kesildi", parts: ['peshona', 'tepa', 'chakka', 'ensa', 'oqmodda', 'miyacha', 'korik', 'uzunchoq', 'orta', 'talamus', 'qadoq', 'qorincha', 'limbik', 'yadrolar'], mode: 'cut' },
    { name: "Po'stloq va oq modda", parts: ['peshona', 'tepa', 'chakka', 'ensa', 'oqmodda', 'limbik'], mode: 'hide' },
  ],
  tasks: [
    { t: 'find', part: 'miyacha', q: 'Muvozanatni saqlaydigan qismni toping.' },
    { t: 'find', part: 'ensa', q: "Ko'rish markazi joylashgan bo'lakni toping." },
    { t: 'find', part: 'uzunchoq', q: 'Nafas va yurak urishi markazlari joylashgan qismni toping.', hint: 'Maslahat: miya ustunining eng pastki qismiga qarang.' },
    { t: 'mcq', q: 'Bosh miyaning katta yarim sharlari nechta?', a: ['1 ta', '2 ta', '4 ta'], c: 1 },
    { t: 'mcq', q: 'Eshitish markazi qaysi bo‘lakda joylashgan?', a: ['Ensa', 'Chakka', 'Peshona'], c: 1 },
  ],
});
BUILD.nafas = organTopic({
  file: 'nafas', s: 0.018, c: [0, -110, 1215], cam: { pos: [0, 0.5, 13], target: [0, 0, 0], min: 3, max: 24 },
  parts: [
    { id: 'hiqildoq', col: 0xe8d8c2, m: { r: 0.45, sh: 0.5 }, name: 'Hiqildoq', info: "Hiqildoq — havo yo'li va ovoz hosil qiluvchi a'zo. Bu yerda qalqonsimon tog'ay ko'rinadi, ichida ovoz paychalari bor." },
    { id: 'traxeya', col: 0xeedcc6, m: { r: 0.45, sh: 0.5 }, name: 'Traxeya (kekirdak)', info: "Traxeya — uzunligi 10–12 sm bo'lgan nay. Yarim halqa tog'aylar uni doim ochiq tutadi. Pastda ikkita bosh bronxga bo'linadi." },
    { id: 'bronx', g: 'lung', col: 0xf1e2cf, m: { r: 0.45, sh: 0.5 }, name: 'Bronxlar daraxti', info: "Bronxlar — traxeyadan o'pkaga kiruvchi naylar. O'pka ichida daraxtdek shoxlanib, eng mayda bronxiolalargacha bo'linadi." },
    { id: 'ong_opka', g: 'lung', col: 0xd98e8a, m: { r: 0.75, cc: 0.35, sh: 0.6, shc: 0xffd6d6 }, name: "O'ng o'pka", info: "O'ng o'pka — uch bo'lakdan iborat (yuqori, o'rta, pastki). Mayda pufakchalar (alveolalar)da qonga kislorod o'tadi, karbonat angidrid chiqariladi." },
    { id: 'chap_opka', g: 'lung', col: 0xd48a86, m: { r: 0.75, cc: 0.35, sh: 0.6, shc: 0xffd6d6 }, name: "Chap o'pka", info: "Chap o'pka — ikki bo'lakdan iborat, chunki uning yonida yurak joylashgan va joy kamroq." },
    { id: 'diafragma', g: 'dia', col: 0xa33434, m: { r: 0.55, cc: 0.6, sh: 0.3, ds: true }, name: 'Diafragma', info: "Diafragma — ko'krak va qorin bo'shlig'ini ajratuvchi gumbazsimon muskul. Qisqarganda pastga tushadi va havo o'pkaga so'riladi; bo'shashganda havo chiqadi." },
  ],
  layers: [{ name: "O'pkalar", parts: ['ong_opka', 'chap_opka'], mode: 'hide' }],
  extra: (c, g) => {
    let on = true, bt = 0;
    c.actions.push({ label: 'Nafasni to‘xtatish', label2: 'Nafas olishni boshlash', toggle: true, on: false, fn: a => { on = !!a.on; } });
    c.ticks.push((t, dt) => {
      if (on) bt += dt;
      const k = (1 - Math.cos(bt * 2 * Math.PI / 4)) / 2;
      g.lung.scale.set(1 + 0.035 * k, 1 + 0.05 * k, 1 + 0.04 * k); g.lung.position.y = -0.12 * k;
      g.dia.position.y = -0.3 * k;
    });
  },
  tasks: [
    { t: 'find', part: 'traxeya', q: 'Havoni o‘pkaga olib boradigan tog‘ayli nayni toping.' },
    { t: 'find', part: 'diafragma', q: 'Nafas olishda asosiy ish bajaradigan gumbazsimon muskulni toping.' },
    { t: 'find', part: 'chap_opka', q: "Ikki bo'lakdan iborat o'pkani toping.", hint: "Maslahat: odam bizga qarab turibdi, uning chap tomoni ekranda o'ngda." },
    { t: 'mcq', q: "O'ng o'pka necha bo'lakdan iborat?", a: ['2 ta', '3 ta', '4 ta'], c: 1 },
    { t: 'mcq', q: "Gaz almashinuvi o'pkaning qayerida bo'ladi?", a: ['Bronxlarda', 'Alveolalarda', 'Traxeyada'], c: 1 },
  ],
});
BUILD.hazm = organTopic({
  file: 'hazm', s: 0.0128, c: [-3, -110, 1086], cam: { pos: [0, 0.3, 12.5], target: [0, 0, 0], min: 3, max: 24 },
  parts: [
    { id: 'qizilongach', col: 0xd98282, name: "Qizilo'ngach", info: "Qizilo'ngach — halqum va oshqozonni bog'lovchi muskulli nay (taxminan 25 sm). To'lqinsimon qisqarib, ovqatni oshqozonga suradi." },
    { id: 'oshqozon', col: 0xe39a8f, name: 'Oshqozon', info: "Oshqozon — ovqat bu yerda oshqozon shirasi (xlorid kislota va pepsin) bilan aralashadi, oqsillar hazm bo'la boshlaydi. Ovqat 3–5 soat turadi." },
    { id: 'jigar', col: 0x7a2a20, m: { r: 0.4, cc: 0.8, ccr: 0.2, sh: 0.2 }, name: 'Jigar', info: "Jigar — tanadagi eng yirik bez (taxminan 1,5 kg). O't suyuqligi ishlab chiqaradi, zaharli moddalarni zararsizlantiradi va glikogen saqlaydi." },
    { id: 'otpufak', col: 0x557d3b, m: { r: 0.35, cc: 0.8 }, name: "O't pufagi", info: "O't pufagi — jigar ishlab chiqargan o'tni yig'adi va yog'li ovqat kelganda ichakka chiqaradi. O't yog'larni mayda tomchilarga ajratadi." },
    { id: 'meda_osti', col: 0xe8c39a, m: { r: 0.6, sh: 0.4 }, name: "Me'da osti bezi", info: "Me'da osti bezi — hazm shirasini ichakka chiqaradi, qonga esa insulin gormonini ajratadi." },
    { id: 'onikki', col: 0xe0a090, name: "O'n ikki barmoqli ichak", info: "O'n ikki barmoqli ichak — ingichka ichakning boshlanishi. Bu yerga o't va me'da osti bezi shirasi quyiladi." },
    { id: 'ingichka', col: 0xe8a898, name: 'Ingichka ichak', info: "Ingichka ichak — uzunligi 5–6 metr. Ovqat oxirigacha hazm bo'ladi va foydali moddalar vorsinkalar orqali qonga so'riladi." },
    { id: 'yogon', col: 0xd6a07c, name: "Yo'g'on ichak", info: "Yo'g'on ichak — suv va tuzlar so'riladi, hazm bo'lmagan qoldiqlardan najas hosil bo'ladi. Bu yerda foydali bakteriyalar yashaydi." },
    { id: 'korichak', col: 0xd29a76, name: 'Chuvalchangsimon o‘simta', info: "Chuvalchangsimon o'simta (appendiks) — ko'richakdagi kichik o'simta. Immunitetda qatnashadi; yallig'lansa appenditsit bo'ladi." },
    { id: 'togri', col: 0xc98070, name: "To'g'ri ichak", info: "To'g'ri ichak — yo'g'on ichakning oxirgi qismi; najas chiqarilgunga qadar shu yerda to'planadi." },
  ],
  layers: [{ name: 'Jigar', parts: ['jigar'], mode: 'hide' }, { name: 'Ichaklar', parts: ['ingichka', 'yogon'], mode: 'hide' }],
  tasks: [
    { t: 'find', part: 'jigar', q: 'Tanadagi eng yirik bezni toping.' },
    { t: 'find', part: 'oshqozon', q: 'Ovqat kislotali shira bilan aralashadigan a‘zoni toping.' },
    { t: 'find', part: 'ingichka', q: 'Moddalar qonga so‘riladigan eng uzun ichakni toping.' },
    { t: 'mcq', q: "O't suyuqligi qayerda ishlab chiqariladi?", a: ["O't pufagida", 'Jigarda', 'Oshqozonda'], c: 1 },
    { t: 'mcq', q: 'Insulin gormonini qaysi a‘zo ishlab chiqaradi?', a: ["Me'da osti bezi", 'Jigar', 'Oshqozon'], c: 0 },
  ],
});
BUILD.buyrak = organTopic({
  file: 'buyrak', s: 0.0172, c: [-5, -95, 1046], cam: { pos: [0, 0.3, 12], target: [0, 0, 0], min: 3, max: 24 },
  parts: [
    { id: 'buyraklar', col: 0x8b2b2b, m: { r: 0.4, cc: 0.8, ccr: 0.2, sh: 0.2 }, name: 'Buyraklar', info: "Buyraklar — loviyasimon juft a'zo. Qonni filtrlab, ortiqcha suv, tuz va zararli moddalarni siydik sifatida ajratadi. Har bir buyrakda 1 millionga yaqin nefron bor." },
    { id: 'siydik_yoli', col: 0xead2b2, name: "Siydik yo'llari", info: "Siydik yo'llari — buyrakdan qovuqqa siydikni olib boruvchi ingichka naylar (25–30 sm)." },
    { id: 'qovuq', col: 0xe3a7a0, name: 'Siydik pufagi (qovuq)', info: "Siydik pufagi — siydik to'planadigan muskulli xalta; 300–500 ml siydik sig'adi." },
    { id: 'usti_bez', col: 0xd9a440, name: 'Buyrak usti bezlari', info: "Buyrak usti bezlari — buyraklar ustidagi endokrin bezlar. Adrenalin gormonini ishlab chiqaradi; u xavf paytida yurak urishini tezlashtiradi." },
    { id: 'aorta', col: 0xb72b2b, name: 'Aorta', info: "Aorta — buyrak arteriyalari aortadan chiqib, buyrakka tozalanadigan qonni olib keladi." },
    { id: 'kovak', col: 0x3b4f9f, name: 'Pastki kovak vena', info: "Pastki kovak vena — buyraklarda tozalangan qon buyrak venalari orqali shu venaga quyiladi." },
  ],
  tasks: [
    { t: 'find', part: 'buyraklar', q: 'Qonni filtrlab siydik hosil qiladigan a‘zoni toping.' },
    { t: 'find', part: 'qovuq', q: 'Siydik to‘planadigan a‘zoni toping.' },
    { t: 'find', part: 'usti_bez', q: 'Adrenalin ishlab chiqaradigan bezni toping.' },
    { t: 'mcq', q: 'Buyrakning tuzilish va ish birligi nima?', a: ['Neyron', 'Nefron', 'Alveola'], c: 1 },
    { t: 'mcq', q: 'Siydik buyrakdan qovuqqa nima orqali boradi?', a: ["Siydik yo'li", 'Kovak vena', 'Aorta'], c: 0 },
  ],
});

/* ---------- whole body ---------- */
BUILD.tana = async c => {
  c.cam = { pos: [2.6, 1.2, 12.5], target: [0, 0.9, 0], min: 2, max: 28 };
  const sys = [
    { id: 'skelet', file: 'skelet', name: 'Skelet', def: 0xe6dcc6, info: "Skelet — tananing tayanchi. Katta odamda 206 ta suyak bor. Bosh suyagi miyani, ko'krak qafasi yurak va o'pkani himoya qiladi." },
    { id: 'miya', file: 'miya', name: 'Bosh miya', def: 0xd8958a, col: { qorincha: 0x5ea8ff, oqmodda: 0xf1e9df, korish: 0xf2deb0 }, info: "Bosh miya — markaziy nerv tizimining asosiy qismi. Bosh suyagi ichida joylashib, butun tanani boshqaradi." },
    { id: 'yurak', file: 'yurak', name: 'Yurak va qon tomirlari', def: 0xb72b2b, col: { miokard: 0x7a1414, opka_a: 0x3b4f9f, kovak: 0x3b4f9f, yvena: 0x5a4fa8, klapan: 0xf1e3cf, sorgich: 0xb83a3a }, info: "Yurak — ko'krak qafasida, ikki o'pka orasida, biroz chap tomonda joylashgan. Qonni tomirlar orqali butun tanaga haydaydi." },
    { id: 'nafas', file: 'nafas', name: "O'pka va nafas yo'llari", def: 0xeedcc6, col: { ong_opka: 0xd98e8a, chap_opka: 0xd48a86, diafragma: 0xa33434 }, info: "Nafas olish a'zolari — traxeya, bronxlar va o'pkalar ko'krak qafasida joylashgan. Diafragma ularni qorin bo'shlig'idan ajratadi." },
    { id: 'hazm', file: 'hazm', name: "Hazm qilish a'zolari", def: 0xe8a898, col: { jigar: 0x7a2a20, otpufak: 0x557d3b, meda_osti: 0xe8c39a, oshqozon: 0xe39a8f, yogon: 0xd6a07c, qizilongach: 0xd98282 }, info: "Hazm qilish a'zolari — asosan qorin bo'shlig'ida: oshqozon chap tomonda, jigar o'ng tomonda, ularning ostida ichaklar." },
    { id: 'buyrak', file: 'buyrak', name: "Ayirish a'zolari", def: 0xead2b2, col: { buyraklar: 0x8b2b2b, usti_bez: 0xd9a440, qovuq: 0xe3a7a0 }, skip: ['aorta', 'kovak'], info: "Ayirish a'zolari — buyraklar qorin bo'shlig'ining orqa devorida, bel sohasida; qovuq esa tos ichida joylashgan." },
  ];
  for (const sy of sys) c.part(sy.id, sy.name, sy.info);
  const data = await Promise.all(sys.map(sy => anat(sy.file)));
  const O = { s: 0.0054, c: [0, -115, 790] };
  sys.forEach((sy, i) => {
    const g = new THREE.Group(), mats = {};
    for (const k in data[i]) {
      if (sy.skip && sy.skip.includes(k)) continue;
      const col = (sy.col && sy.col[k]) || sy.def;
      mats[col] ||= M(col, sy.id === 'skelet' ? { r: 0.62, cc: 0.15, ccr: 0.4, sh: 0.35, shc: 0xfff4dc } : { r: 0.5, cc: 0.6, ccr: 0.25, sh: 0.25 });
      g.add(new THREE.Mesh(anatGeo(data[i][k], O), mats[col]));
    }
    c.add(sy.id, g);
  });
  c.root.add(shadowDisc(1.5, (-4 - 790) * 0.0054 - 0.01));
  c.layers = [{ name: 'Skelet', parts: ['skelet'], mode: 'hide' }, { name: "O'pkalar", parts: ['nafas'], mode: 'hide' }];
  c.credit = BP3D;
  c.tasks = [
    { t: 'find', part: 'yurak', q: 'Qonni butun tanaga haydaydigan a‘zoni toping.', hint: 'Maslahat: qatlamni ochib, skeletni yashiring.' },
    { t: 'find', part: 'miya', q: 'Butun tanani boshqaradigan a‘zoni toping.' },
    { t: 'find', part: 'hazm', q: "Ovqatni hazm qiladigan a'zolarni toping." },
    { t: 'mcq', q: "Diafragma qaysi ikki bo'shliqni ajratadi?", a: ["Ko'krak va qorin", "Bosh va ko'krak", 'Qorin va tos'], c: 0 },
    { t: 'mcq', q: "Qaysi a'zo ko'krak qafasida joylashgan?", a: ['Jigar', 'Yurak', 'Buyrak'], c: 1 },
  ];
};

/* ---------- DNA ---------- */
BUILD.dnk = c => {
  c.cam = { pos: [0, 0, 14], target: [0, 0, 0], min: 2.5, max: 24 };
  c.part('fosfat', 'Fosfat guruhi', "Fosfat guruhi — nukleotidlarni bir-biriga bog'lab, zanjirning tashqi «tayanch ipi»ni hosil qiladi.");
  c.part('qand', 'Dezoksiriboza (qand)', "Dezoksiriboza — besh uglerodli qand. Fosfat bilan navbatlashib DNKning tashqi zanjirini tuzadi; azotli asoslar unga birikadi.");
  c.part('A', 'Adenin (A)', "Adenin (A) — azotli asos. Doim Timin (T) bilan 2 ta vodorod bog' orqali juftlashadi.");
  c.part('T', 'Timin (T)', "Timin (T) — azotli asos. Adenin (A) bilan juftlashadi.");
  c.part('G', 'Guanin (G)', "Guanin (G) — azotli asos. Sitozin (C) bilan 3 ta vodorod bog' orqali juftlashadi.");
  c.part('C', 'Sitozin (C)', "Sitozin (C) — azotli asos. Guanin (G) bilan juftlashadi.");
  c.part('H', 'Vodorod bog‘lari', "Vodorod bog'lari — ikki zanjirni bir-biriga ulaydi. Ular kuchsiz, shuning uchun replikatsiyada DNK «zamok»dek ochiladi.");
  const seq = 'ATGCGTACCTGAATCGGATCCTAG';
  const pairOf = { A: 'T', T: 'A', G: 'C', C: 'G' };
  const colr = { A: 0xef4444, T: 0x3b82f6, G: 0x22c55e, C: 0xa855f7 };
  const N = seq.length, R = 1.05, rise = 0.32, tw = 0.6, off = 2.4;
  const spin = new THREE.Group(); c.root.add(spin);
  const phM = M(0xfacc15, { r: 0.3, cc: 0.8, m: 0.1 }), suM = M(0xfb923c, { r: 0.4, cc: 0.5 }), bbM = M(0xe5e7eb, { r: 0.35, cc: 0.6 });
  const hM = M(0xffffff, { op: 0.75, e: 0xffffff, ei: 0.6 });
  const baseM = {}; for (const k in colr) baseM[k] = M(colr[k], { r: 0.35, cc: 0.6, e: colr[k], ei: 0.12 });
  const sugG = new THREE.CylinderGeometry(0.13, 0.13, 0.07, 5), phG = new THREE.SphereGeometry(0.13, 18, 14);
  const items = [];
  for (let i = 0; i < N; i++) {
    const b = seq[i], b2 = pairOf[b];
    const it = { i, sA: new THREE.Mesh(sugG, suM), sB: new THREE.Mesh(sugG, suM), pA: new THREE.Mesh(phG, phM), pB: new THREE.Mesh(phG, phM),
      bA: new THREE.Mesh(CYL, baseM[b]), bB: new THREE.Mesh(CYL, baseM[b2]), h: new THREE.Mesh(CYL, hM) };
    it.bA.scale.set(0.085, 1, 0.085); it.bB.scale.set(0.085, 1, 0.085); it.h.scale.set(0.022, 1, 0.022);
    c.add('qand', it.sA, spin); c.add('qand', it.sB, spin); c.add('fosfat', it.pA, spin); c.add('fosfat', it.pB, spin);
    c.add(b, it.bA, spin); c.add(b2, it.bB, spin); c.add('H', it.h, spin);
    items.push(it);
  }
  let tubeA = null, tubeB = null, u = 0, target = 0, spinning = true;
  const pos = (i, s, o) => {
    const th = i * tw + (s ? off : 0), y = (i - (N - 1) / 2) * rise;
    const p = V(Math.cos(th) * R, y, Math.sin(th) * R);
    if (o > 0) { const q = V(Math.cos(i * tw + (s ? 0 : off)) * R, y, Math.sin(i * tw + (s ? 0 : off)) * R); p.add(p.clone().sub(q).setY(0).normalize().multiplyScalar(o * 1.1)); p.y += (s ? -1 : 1) * o * 0.0; }
    return p;
  };
  function layout() {
    const A = [], B = [];
    for (const it of items) {
      const o = THREE.MathUtils.clamp(u * (N + 4) - (N - 1 - it.i), 0, 1);
      const a = pos(it.i, 0, o), b = pos(it.i, 1, o);
      A.push(a); B.push(b);
      it.sA.position.copy(a); it.sB.position.copy(b);
      it.sA.lookAt(0, a.y, 0); it.sB.lookAt(0, b.y, 0); it.sA.rotateX(Math.PI / 2); it.sB.rotateX(Math.PI / 2);
      const d = b.clone().sub(a), mA = a.clone().addScaledVector(d, 0.47), mB = a.clone().addScaledVector(d, 0.53);
      between(it.bA, a, mA); between(it.bB, b, mB);
      between(it.h, mA, mB); it.h.visible = o < 0.2;
      const na = pos(it.i + 0.5, 0, o), nb = pos(it.i + 0.5, 1, o);
      it.pA.position.copy(na).multiplyScalar(1).setY(na.y); it.pB.position.copy(nb).setY(nb.y);
      it.pA.visible = it.pB.visible = it.i < N - 1;
    }
    if (tubeA) { spin.remove(tubeA, tubeB); tubeA.geometry.dispose(); tubeB.geometry.dispose(); }
    tubeA = new THREE.Mesh(tubeG(A, 0.055, N * 6, 8), bbM); tubeB = new THREE.Mesh(tubeG(B, 0.055, N * 6, 8), bbM);
    tubeA.userData.part = tubeB.userData.part = 'fosfat';
    spin.add(tubeA, tubeB);
  }
  layout();
  c.actions.push({ label: 'Replikatsiya: ochish', label2: 'Zanjirlarni yopish', toggle: true, on: false, fn: a => { target = a.on ? 0 : 1; } });
  c.actions.push({ label: 'Aylanishni to‘xtatish', label2: 'Aylantirish', toggle: true, on: false, fn: a => { spinning = !!a.on; } });
  c.ticks.push((t, dt) => {
    if (spinning) spin.rotation.y += dt * 0.35;
    if (Math.abs(u - target) > 1e-3) { u += Math.sign(target - u) * Math.min(Math.abs(target - u), dt * 0.22); layout(); }
  });
  c.tasks = [
    { t: 'find', part: 'A', q: 'Adenin (A) asosini toping.', hint: 'Ranglar: A qizil, T ko‘k, G yashil, C binafsha. Yorliqlarni yoqib ko‘ring.' },
    { t: 'find', part: 'C', q: 'Guanin bilan juftlashadigan asosni toping.' },
    { t: 'find', part: 'fosfat', q: 'Zanjirning tashqi tayanch qismidagi fosfat guruhini toping.' },
    { t: 'mcq', q: 'Adenin qaysi asos bilan juftlashadi?', a: ['Guanin', 'Timin', 'Sitozin'], c: 1 },
    { t: 'mcq', q: 'DNK molekulasi qanday shaklda?', a: ["Qo'sh spiral", 'Halqa', 'Bitta tekis zanjir'], c: 0 },
  ];
};

/* ---------- microscope ---------- */
const scope = { open: false, slide: 'piyoz', obj: 1, blur: 9, shapes: {} };
const OBJ = [{ k: 4, mag: 40, T: 38, s: 0.5 }, { k: 10, mag: 100, T: 54, s: 0.8 }, { k: 40, mag: 400, T: 63, s: 1.6 }];
const SLIDES = { piyoz: "Piyoz po'sti", qon: 'Qon surtmasi', barg: 'Barg epidermisi' };
let revolver = null, lightMat = null;
BUILD.mikroskop = c => {
  c.cam = { pos: [3.6, 2.8, 6.2], target: [0, 1.7, 0], min: 2, max: 16 };
  const P = (id, n, t) => c.part(id, n, t);
  P('okulyar', 'Okulyar', "Okulyar — ko'z bilan qaraladigan linza. Odatda 10 marta (10x) kattalashtiradi.");
  P('tubus', 'Tubus', 'Tubus — okulyar va obyektivlarni bog‘lovchi naycha.');
  P('revolver', 'Revolver', 'Revolver — obyektivlarni almashtirish uchun aylanuvchi disk.');
  P('obyektiv', 'Obyektivlar', "Obyektivlar — preparatga yaqin turgan linzalar (4x, 10x, 40x). Umumiy kattalashtirish = okulyar × obyektiv, masalan 10 × 40 = 400 marta.");
  P('stolcha', 'Predmet stolchasi', 'Predmet stolchasi — preparat qo‘yiladigan stol. Qisqichlar buyum oynasini ushlab turadi.');
  P('preparat', 'Preparat', "Preparat — buyum oynasidagi tekshiriladigan namuna, masalan, yod bilan bo'yalgan piyoz po'sti.");
  P('diafragma', 'Diafragma', "Diafragma — preparatga tushadigan yorug'lik miqdorini sozlaydi.");
  P('yoritgich', 'Yoritgich', 'Yoritgich (yoki ko‘zgu) — preparatni pastdan yoritadi.');
  P('makrovint', 'Makrovint', "Makrovint — katta murvat. Tubusni tez siljitib, tasvirni taxminan fokuslaydi.");
  P('mikrovint', 'Mikrovint', 'Mikrovint — kichik murvat. Tasvirni aniq (nozik) fokuslash uchun.');
  P('shtativ', 'Shtativ va asos', 'Shtativ va asos — mikroskopning tayanch qismi. Ko‘chirganda bir qo‘l bilan shtativdan, ikkinchisi bilan asosdan ushlanadi.');
  const body = M(0x27313d, { r: 0.35, m: 0.35, cc: 0.8 }), white = M(0xe8edf2, { r: 0.3, m: 0.1, cc: 0.9 }), chrome = M(0xd1d5db, { r: 0.18, m: 1 }), blk = M(0x111418, { r: 0.4, m: 0.2, cc: 0.5 });
  const sh = new THREE.Group();
  sh.add(mesh(new RoundedBoxGeometry(2.0, 0.28, 1.6, 3, 0.1), white, V(0, 0.14, -0.1)));
  sh.add(new THREE.Mesh(tubeG([V(0, 0.25, -0.65), V(0, 1.2, -0.85), V(0, 2.1, -0.75), V(0, 2.75, -0.35)], 0.17, 40, 16), white));
  c.add('shtativ', sh);
  const st = new THREE.Group();
  st.add(mesh(new RoundedBoxGeometry(1.45, 0.09, 1.25, 2, 0.03), blk, V(0, 1.3, 0.1)));
  [-1, 1].forEach(s => st.add(mesh(new THREE.BoxGeometry(0.06, 0.02, 0.5), chrome, V(s * 0.38, 1.36, 0.25), [0, s * 0.3, 0])));
  st.add(rod(V(0, 1.25, -0.5), V(0, 1.25, -0.72), 0.08, white));
  c.add('stolcha', st);
  c.add('preparat', mesh(new THREE.BoxGeometry(1.0, 0.018, 0.32), M(0xdbeafe, { op: 0.45, r: 0.05, cc: 1 }), V(0, 1.36, 0.15)));
  c.add('preparat', mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), M(0xd97706, { op: 0.8, r: 0.3 }), V(0, 1.37, 0.15)));
  c.add('diafragma', mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24), blk, V(0, 1.15, 0.15)));
  lightMat = M(0xfff7d6, { r: 0.2, e: 0xfff1b8, ei: 1.2 });
  const yg = new THREE.Group();
  yg.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.14, 24), body, V(0, 0.35, 0.15)));
  yg.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), lightMat, V(0, 0.43, 0.15)));
  c.add('yoritgich', yg);
  lightMat = c.parts.get('yoritgich').mats.get(lightMat);
  c.add('tubus', new THREE.Mesh(tubeG([V(0, 2.35, -0.05), V(0, 2.85, -0.25), V(0, 3.3, -0.45)], 0.13, 20, 20), white));
  const ok = new THREE.Group();
  ok.add(rod(V(0, 3.28, -0.44), V(0, 3.62, -0.6), 0.1, blk));
  ok.add(mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 24), chrome, V(0, 3.62, -0.6), [Math.PI / 2 + 0.43, 0, 0]));
  c.add('okulyar', ok);
  revolver = new THREE.Group(); revolver.position.set(0, 2.3, -0.05);
  const disc = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 32), blk);
  c.add('revolver', disc, revolver);
  const og = new THREE.Group();
  OBJ.forEach((o, i) => {
    const a = i * Math.PI * 2 / 3, len = 0.22 + i * 0.12;
    const x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2;
    og.add(rod(V(x, -0.05, z), V(x, -0.05 - len, z), 0.065 - i * 0.008, chrome));
    og.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 18), M([0xef4444, 0xeab308, 0x3b82f6][i], { r: 0.4 }), V(x, -0.12, z), [Math.PI / 2, 0, 0]));
  });
  c.add('obyektiv', og, revolver);
  c.root.add(revolver);
  const mk = new THREE.Group(), mi = new THREE.Group();
  [-1, 1].forEach(s => {
    mk.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 28), blk, V(s * 0.3, 1.65, -0.72), [0, 0, Math.PI / 2]));
    mi.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 24), body, V(s * 0.42, 1.65, -0.72), [0, 0, Math.PI / 2]));
  });
  c.add('makrovint', mk); c.add('mikrovint', mi);
  c.root.add(shadowDisc(1.7, 0.002));
  c.actions.push({ label: 'Okulyardan qarash', fn: () => openScope() });
  c.ticks.push((t, dt) => {
    const want = -scope.obj * Math.PI * 2 / 3;
    revolver.rotation.y += (want - revolver.rotation.y) * Math.min(1, dt * 6);
    mk.rotation.x = +$('macro').value / 15; mi.rotation.x = +$('micro').value / 4;
  });
  c.tasks = [
    { t: 'find', part: 'okulyar', q: "Ko'z bilan qaraladigan qismni toping." },
    { t: 'find', part: 'obyektiv', q: 'Preparatga eng yaqin turgan linzalarni toping.' },
    { t: 'find', part: 'makrovint', q: 'Taxminiy (katta) fokuslash murvatini toping.' },
    { t: 'check', q: "Okulyardan qarang: piyoz po'stini 10x obyektivda (100 marta) aniq ko'ring.", hint: "Tajriba bo'limidagi «Okulyardan qarash» tugmasini bosing, so'ng makro va mikrovintni bura boshlang.", fn: () => scope.open && scope.slide === 'piyoz' && scope.obj === 1 && scope.blur < 0.7 },
    { t: 'mcq', q: 'Okulyar 10x, obyektiv 40x bo‘lsa, umumiy kattalashtirish qancha?', a: ['50 marta', '400 marta', '4000 marta'], c: 1 },
  ];
};

// microscope eyepiece view (2D canvas)
function genSlide(kind) {
  seed = kind === 'piyoz' ? 11 : kind === 'qon' ? 23 : 37;
  const S = [];
  if (kind === 'piyoz') {
    for (let r = -1; r < 15; r++) {
      const h = 72, y = r * h + rr(-6, 6), sh = (r % 2) * 60;
      for (let x = -120 + sh; x < 1100; x += 0) {
        const w = rr(150, 230);
        S.push({ k: 'cell', x, y, w, h: h + rr(-4, 4), sk: rr(-8, 8), nx: x + rr(0.25, 0.75) * w, ny: y + rr(0.3, 0.7) * h, nr: rr(8, 11), tone: rr(0, 1) });
        x += w;
      }
    }
  } else if (kind === 'qon') {
    for (let i = 0; i < 700; i++) S.push({ k: 'rbc', x: rr(0, 1000), y: rr(0, 1000), r: rr(8.5, 11), a: rr(0, 3), e: rr(0.85, 1) });
    for (let i = 0; i < 7; i++) S.push({ k: 'wbc', x: rr(80, 920), y: rr(80, 920), r: rr(15, 19), lobes: 2 + Math.floor(rr(0, 3)) });
    for (let i = 0; i < 40; i++) S.push({ k: 'plt', x: rr(0, 1000), y: rr(0, 1000), r: rr(1.5, 2.5) });
  } else {
    const cols = 12, rows = 12, g = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) g.push([i * 1000 / cols + rr(-25, 25), j * 1000 / rows + rr(-25, 25)]);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const id = j * (cols + 1) + i;
      S.push({ k: 'epi', pts: [g[id], g[id + 1], g[id + cols + 2], g[id + cols + 1]], ph: rr(0, 6) });
    }
    for (let i = 0; i < 26; i++) S.push({ k: 'sto', x: rr(40, 960), y: rr(40, 960), a: rr(0, 3.14), open: rr(0.3, 1) });
  }
  return S;
}
function wavyEdge(ctx, a, b, ph, amp) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l, o = Math.sin(ph + a[0] * 0.03) * amp;
  ctx.bezierCurveTo(a[0] + dx * 0.25 + nx * o, a[1] + dy * 0.25 + ny * o, mx - dx * 0.0 - nx * o, my - ny * o, mx, my);
  ctx.bezierCurveTo(mx + dx * 0.25 - nx * o, my + dy * 0.25 - ny * o, b[0] - dx * 0.2 + nx * o, b[1] - dy * 0.2 + ny * o, b[0], b[1]);
}
let pan = { x: 0, y: 0 };
function drawScope() {
  const cv = $('scv'), ctx = cv.getContext('2d'), W = cv.width;
  const o = OBJ[scope.obj], zoom = o.mag / 40, sh = scope.shapes[scope.slide] || (scope.shapes[scope.slide] = genSlide(scope.slide));
  const k = W / 1000 * zoom;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = { piyoz: '#f6ecc9', qon: '#fbe3e4', barg: '#e7f3d8' }[scope.slide];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, W);
  ctx.setTransform(k, 0, 0, k, W / 2 - (500 + pan.x) * k, W / 2 - (500 + pan.y) * k);
  const lw = 1 / k;
  for (const s of sh) {
    if (s.k === 'cell') {
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y + s.sk * 0.3); ctx.lineTo(s.x + s.w + s.sk * 0.2, s.y + s.h); ctx.lineTo(s.x - s.sk * 0.2, s.y + s.h - s.sk * 0.3); ctx.closePath();
      ctx.fillStyle = `hsl(${42 + s.tone * 8},70%,${80 - s.tone * 6}%)`; ctx.fill();
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = Math.max(2.2, lw * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(s.nx, s.ny, s.nr * 1.25, s.nr, 0.2, 0, 6.29); ctx.fillStyle = '#9a5b13'; ctx.fill();
      ctx.beginPath(); ctx.arc(s.nx + 2, s.ny - 1, s.nr * 0.35, 0, 6.29); ctx.fillStyle = '#6b3a0b'; ctx.fill();
      ctx.fillStyle = 'rgba(161,98,7,.25)'; for (let g = 0; g < 6; g++) { ctx.beginPath(); ctx.arc(s.x + (g * 37 % Math.max(1, s.w)), s.y + 10 + (g * 23 % 50), 2, 0, 6.29); ctx.fill(); }
    } else if (s.k === 'rbc') {
      const gr = ctx.createRadialGradient(s.x, s.y, s.r * 0.15, s.x, s.y, s.r);
      gr.addColorStop(0, '#f8b4b4'); gr.addColorStop(0.55, '#ef6b6b'); gr.addColorStop(0.85, '#dc3d3d'); gr.addColorStop(1, '#b91c1c');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * s.e, s.a, 0, 6.29); ctx.fill();
    } else if (s.k === 'wbc') {
      ctx.fillStyle = '#e9d5ff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#6d28d9';
      for (let l = 0; l < s.lobes; l++) { ctx.beginPath(); ctx.ellipse(s.x + Math.cos(l * 2.1) * s.r * 0.35, s.y + Math.sin(l * 2.1) * s.r * 0.35, s.r * 0.42, s.r * 0.3, l, 0, 6.29); ctx.fill(); }
    } else if (s.k === 'plt') {
      ctx.fillStyle = '#a78bfa'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
    } else if (s.k === 'epi') {
      ctx.beginPath(); ctx.moveTo(...s.pts[0]);
      for (let i = 0; i < 4; i++) wavyEdge(ctx, s.pts[i], s.pts[(i + 1) % 4], s.ph + i, 14);
      ctx.fillStyle = '#eaf6dc'; ctx.fill(); ctx.strokeStyle = '#5b8c3a'; ctx.lineWidth = Math.max(2, lw * 1.4); ctx.stroke();
    } else if (s.k === 'sto') {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
      ctx.fillStyle = '#4d9a2a';
      ctx.beginPath(); ctx.ellipse(-7, 0, 7, 17, 0, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(7, 0, 7, 17, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#1f3d12'; ctx.beginPath(); ctx.ellipse(0, 0, 2.2 * s.open, 11, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#86c45a'; for (let q = 0; q < 5; q++) { ctx.beginPath(); ctx.arc(-8 + (q % 2) * 16, -9 + q * 4.5, 1.8, 0, 6.29); ctx.fill(); }
      ctx.restore();
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  updateScopeFilter();
}
function updateScopeFilter() {
  const o = OBJ[scope.obj];
  const f = +$('macro').value + +$('micro').value * 0.15;
  scope.blur = Math.min(16, Math.abs(f - o.T) * o.s);
  const br = +$('light').value / 100;
  $('scv').style.filter = `blur(${scope.blur.toFixed(2)}px) brightness(${br.toFixed(2)})`;
  lightMat && (lightMat.emissiveIntensity = br * 1.3);
  const sharp = scope.blur < 0.7;
  $('focusTxt').textContent = sharp ? 'Aniq ko‘rinyapti' : scope.blur < 3 ? 'Deyarli aniq' : 'Xira: vintlarni buring';
  $('focusTxt').style.color = sharp ? '#34d399' : '#fbbf24';
  $('magTxt').textContent = '= ' + OBJ[scope.obj].mag + ' marta';
  checkTaskCond();
}
function renderScopeCtl() {
  $('slides').innerHTML = Object.entries(SLIDES).map(([k, n]) => `<button data-k="${k}" class="${scope.slide === k ? 'on' : ''}">${esc(n)}</button>`).join('');
  $('objs').innerHTML = OBJ.map((o, i) => `<button data-i="${i}" class="${scope.obj === i ? 'on' : ''}">${o.k}x</button>`).join('');
}
function openScope() { scope.open = true; $('scope').hidden = false; $('info').hidden = true; renderScopeCtl(); drawScope(); }
$('scopeX').onclick = () => { scope.open = false; $('scope').hidden = true; };
$('slides').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; scope.slide = b.dataset.k; pan = { x: 0, y: 0 }; renderScopeCtl(); drawScope(); });
$('objs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; scope.obj = +b.dataset.i; renderScopeCtl(); drawScope(); });
['macro', 'micro', 'light'].forEach(id => $(id).addEventListener('input', updateScopeFilter));
{
  let d = null;
  const eye = $('eye');
  eye.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; eye.setPointerCapture(e.pointerId); });
  eye.addEventListener('pointermove', e => {
    if (!d) return;
    const z = OBJ[scope.obj].mag / 40, s = 1000 / eye.clientWidth / z;
    pan.x = THREE.MathUtils.clamp(d.px - (e.clientX - d.x) * s, -420, 420); pan.y = THREE.MathUtils.clamp(d.py - (e.clientY - d.y) * s, -420, 420);
    drawScope();
  });
  eye.addEventListener('pointerup', () => { d = null; });
  eye.addEventListener('pointercancel', () => { d = null; });
}
function checkTaskCond() {
  if (!L || !L.task || L.task.done) return;
  const t = L.tasks[L.task.i];
  if (t.t === 'check' && t.fn()) { L.task.log.push({ i: L.task.i, a: 'ok' }); next("Zo'r! Hujayralar aniq ko'rindi."); }
}

/* ---------- panel and fullscreen ---------- */
$('panelBtn').onclick = () => { const on = $('lab').classList.toggle('nopanel'); $('panelBtn').classList.toggle('on', !on); setTimeout(resize, 30); };
$('panelBtn').classList.add('on');
let nativeFs = false;
$('fsBtn').onclick = () => {
  const lab = $('lab');
  if (lab.classList.contains('fs')) {
    lab.classList.remove('fs');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } else {
    lab.classList.add('fs');
    if (lab.requestFullscreen) lab.requestFullscreen().then(() => { nativeFs = true; }).catch(() => {});
  }
  $('fsBtn').classList.toggle('on', lab.classList.contains('fs'));
  setTimeout(resize, 60);
};
on(document, 'fullscreenchange', () => {
  if (!document.fullscreenElement && nativeFs) { nativeFs = false; $('lab').classList.remove('fs'); $('fsBtn').classList.remove('on'); setTimeout(resize, 60); }
});

/* ---------- loop ---------- */
const clock = new THREE.Clock();
let raf = 0;
function loop() {
  raf = requestAnimationFrame(loop);
  if (!L || $('lab').hidden) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  L.t += dt;
  if (L.focus) {
    const d = L.focus.clone().sub(controls.target);
    if (d.lengthSq() > 1e-6) { d.multiplyScalar(0.08); controls.target.add(d); camera.position.add(d); }
  }
  if (marker) marker.scale.setScalar(1 + 0.12 * Math.sin(L.t * 5));
  for (const w of L.wob) w.obj.position.set(w.base.x + Math.sin(L.t * 0.6 + w.ph) * w.amp, w.base.y + Math.sin(L.t * 0.45 + w.ph * 2) * w.amp, w.base.z + Math.cos(L.t * 0.5 + w.ph) * w.amp);
  for (const f of L.ticks) f(L.t, dt);
  if (L.sel) {
    const p = L.parts.get(L.sel), k = 0.12 + 0.08 * Math.sin(L.t * 4);
    for (const mat of p.mats.values()) { mat.emissive.setHex(0x10b981); mat.emissiveIntensity = k; }
  }
  controls.update();
  renderer.render(scene, camera);
  updateLabels();
}


  openLab(opts.topic.id);
  loop();
  // Faqat avtomatik testlar uchun: ichki holatni ko'rsatadi, sahifalar buni bermaydi.
  if (opts.testHook) opts.testHook({ get L() { return L; }, onPick, setLayer });
  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      listeners.forEach(([t, e, f]) => t.removeEventListener(e, f));
      if (ro) ro.disconnect();
      if (document.fullscreenElement === $('lab')) document.exitFullscreen().catch(() => {});
      try { if (scene) disposeLab(); } catch { /* ignore */ }
      if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
      root.innerHTML = '';
    },
  };
}
