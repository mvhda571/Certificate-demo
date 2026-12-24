// Odam: muskullar (BodyParts3D skanlari), ko'z, teri, ichak vorsinkalari, alveola, nefron, neyron va sinaps.
import * as THREE from 'three';
import { V, rnd, rr, M, T, mesh, tubeG, blob, rod, shadowDisc, smin, smax, ell, cap, sdf, loft, many, P, cavity, fibers } from './kit.js';

const B = {};
const RED = 0xb3202a, BLUE = 0x3a4fa3;
// Nuqtalar yo'l bo'ylab oqadi (qon, ozuqa, filtrat, ionlar). part berilsa, bosilganda shu qism tanlanadi.
function flow(c, id, paths, n, m, r, speed, o = {}) {
  const cv = paths.map(p => (p.getPointAt ? p : new THREE.CatmullRomCurve3(p))), im = new THREE.InstancedMesh(o.g || new THREE.SphereGeometry(r, 10, 8), m, n), d = new THREE.Object3D(), it = [];
  im.frustumCulled = false;
  for (let i = 0; i < n; i++) it.push({ k: i % cv.length, t: rnd(), j: V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(o.j ?? 0) });
  c.add(id, im);
  const st = { on: o.on !== false }; im.visible = st.on;
  const step = dt => { it.forEach((q, i) => { q.t = (q.t + dt * speed) % 1; cv[q.k].getPointAt(q.t, d.position); d.position.add(q.j); d.scale.setScalar(o.fade ? Math.min(1, q.t * 8, (1 - q.t) * 8) + 0.001 : 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
  step(0);
  c.ticks.push((t, dt) => { im.visible = st.on && !c.parts.get(id).hidden; if (st.on) step(dt); });
  return st;
}

/* ---------- muskullar ---------- */
B.muskul = async c => {
  c.cam = { pos: [2.6, 0.9, 12.8], target: [0, 0.15, 0], min: 1.6, max: 25 };
  const [d, sk] = await Promise.all([c.anat('muskul'), c.anat('skelet')]);
  const O = { s: 0.0054, c: [0, -115, 790] };
  const mus = T(0x8f2a24, { v: 0.25, f: 3, fib: 34, t0: 0.8, ten: 0.85, b: 0.02, cav: 0.55 }, { r: 0.42, cc: 0.5 });
  const face = T(0x96332b, { v: 0.25, f: 6, fib: 60, t0: 0.9, ten: 0.5, b: 0.012 }, { r: 0.42, cc: 0.5 });
  const ten = T(0xd9ccb0, { v: 0.15, f: 4, fib: 46, t0: 3, ten: 0, b: 0.01 }, { r: 0.35, cc: 0.6, sh: 0.3 });
  for (const k in d) for (const piece of d[k]) c.add(k, new THREE.Mesh(fibers(cavity(c.anatGeo(piece, O), 4)), k === 'axill' || k === 'pay' ? ten : k === 'mimika' ? face : mus));
  const bone = T(0xd9ccae, { v: 0.18, f: 6, b: 0.008 }, { r: 0.55, cc: 0.2 });
  for (const k in sk) c.add('suyak', new THREE.Mesh(cavity(c.anatGeo(sk[k], O), 4), bone));
  c.root.add(shadowDisc(1.5, (-4 - 790) * 0.0054 - 0.01));
  c.credit = c.BP3D;
  c.layers = [
    { name: 'Yuza muskullar', parts: ['trapetsiya', 'delta', 'kokrak', 'orqa', 'qiya', 'dumba', 'tikuvchi', 'mimika', 'boyin'], mode: 'hide' },
    { name: 'Ikkinchi qatlam', parts: ['tishsimon', 'qorin', 'bitseps', 'tortbosh', 'ikkibosh', 'boldir', 'axill', 'chaynov', 'pay'], mode: 'hide' },
  ];
};

/* ---------- ko'z ---------- */
function irisTex() {
  const W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d');
  const g = x.createRadialGradient(256, 256, 70, 256, 256, 256); g.addColorStop(0, '#7a4a1c'); g.addColorStop(0.35, '#6b3d17'); g.addColorStop(0.85, '#4a270f'); g.addColorStop(1, '#1b0f08'); x.fillStyle = g; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, r0 = rr(70, 130), r1 = rr(150, 250); x.strokeStyle = rnd() > 0.5 ? `rgba(201,140,70,${rr(0.08, 0.3)})` : `rgba(25,12,4,${rr(0.1, 0.35)})`; x.lineWidth = rr(0.6, 2.2); x.beginPath(); x.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); x.quadraticCurveTo(256 + Math.cos(a + rr(-0.05, 0.05)) * (r0 + r1) / 2, 256 + Math.sin(a + rr(-0.05, 0.05)) * (r0 + r1) / 2, 256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
B.koz = c => {
  c.cam = { pos: [6.2, 2.6, 7.4], target: [0, 0, 0], min: 2.6, max: 20 };
  c.clip = [0, 0, -1, 0]; // old yarmi kesiladi; optik o'q +x bo'ylab
  const ax = [0, 0, -Math.PI / 2], th = 0.62;
  const shell = (r, t0) => new THREE.SphereGeometry(r, 72, 48, 0, Math.PI * 2, t0, Math.PI - t0);
  c.opt('sklera', { shell: true });
  c.add('sklera', mesh(shell(2.4, th - 0.13), T(0xece5da, { v: 0.08, f: 2, vein: 0.5, vf: 1.9, vc: 0xb5383a, b: 0.012, bf: 5 }, { r: 0.3, cc: 0.85, ds: true }), null, ax));
  c.add('tomirli', mesh(shell(2.3, th), T(0x5a1712, { v: 0.35, f: 5, vein: 0.7, vf: 4, vc: 0xc23a2a }, { r: 0.5, ds: true }), null, ax));
  c.add('tor', mesh(shell(2.23, th + 0.2), T(0xd98a54, { v: 0.18, f: 3, vein: 0.8, vf: 1.5, vc: 0x8f1818 }, { r: 0.35, cc: 0.5, ds: true }), null, ax));
  c.add('sariq', mesh(new THREE.SphereGeometry(2.215, 24, 16, 0, Math.PI * 2, 0, 0.12), T(0xe0a92a, { v: 0.2 }, { ds: true }), null, [0.0, 0, Math.PI / 2 + 0.05]));
  c.add('shox', mesh(new THREE.SphereGeometry(1.42, 48, 24, 0, Math.PI * 2, 0, 0.98), M(0xeaf6fb, { op: 0.09, r: 0.02, cc: 1, rim: 0.3 }), V(1.3, 0, 0), ax));
  const iris = mesh(new THREE.RingGeometry(0.42, 1.2, 72, 6), new THREE.MeshPhysicalMaterial({ map: irisTex(), roughness: 0.45, side: THREE.DoubleSide }), V(1.98, 0, 0), [0, Math.PI / 2, 0]);
  const ig = iris.geometry, uv0 = ig.attributes.position.array.slice();
  c.add('rangdor', iris);
  c.part2('qorachiq', { virtual: true, anchor: V(2.0, 0, 0), mr: 0.3 });
  // butun ko'zda qorachiq qora ko'rinadi: ichkaridan yorug'lik qaytmaydi. Kesilganda yashiriladi.
  const hole = mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ color: 0x020202, side: THREE.DoubleSide }), V(1.965, 0, 0), [0, Math.PI / 2, 0]); hole.raycast = () => {}; c.root.add(hole);
  c.ticks.push(() => { hole.visible = !c.layer; });
  let pup = 0.42, want = 0.42;
  const setPupil = r => { const p = ig.attributes.position; for (let i = 0; i < p.count; i++) { const x = uv0[i * 3], y = uv0[i * 3 + 1], q = Math.hypot(x, y), k = (r + (q - 0.42) / 0.78 * (1.2 - r)) / q; p.setXYZ(i, x * k, y * k, 0); } p.needsUpdate = true; };
  c.actions.push({ label: "Qorong'i qilish", label2: "Yorug' qilish", toggle: true, on: false, fn: a => { want = a.on ? 0.42 : 0.86; } });
  c.ticks.push((t, dt) => { if (Math.abs(pup - want) > 1e-3) { pup += (want - pup) * Math.min(1, dt * 5); setPupil(pup); } });
  const lens = mesh(new THREE.SphereGeometry(0.98, 48, 32), M(0xf6eecb, { op: 0.34, r: 0.03, cc: 1, rim: 0.4 }), V(1.42, 0, 0), null, [0.42, 0.98, 0.98]);
  c.add('gavhar', lens);
  let near = false, nk = 0;
  c.actions.push({ label: 'Yaqinga qarash', label2: 'Uzoqqa qarash', toggle: true, on: false, fn: a => { near = !a.on; } });
  c.ticks.push((t, dt) => { nk += ((near ? 1 : 0) - nk) * Math.min(1, dt * 4); lens.scale.set(0.42 + 0.13 * nk, 0.98 - 0.08 * nk, 0.98 - 0.08 * nk); });
  const cil = new THREE.Group(), cm = T(0x4a1a14, { v: 0.3 }, { r: 0.45 }), zm = M(0xf4f4f0, { r: 0.3 });
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, y = Math.sin(a), z = Math.cos(a); cil.add(mesh(blob(0.14, 10, 0.02, 7, i), cm, V(1.62, y * 1.42, z * 1.42), [a, 0, 0], [1.9, 0.8, 1])); cil.add(rod(V(1.6, y * 1.3, z * 1.3), V(1.53, y * 0.97, z * 0.97), 0.008, zm)); }
  c.add('kiprik', cil);
  c.add('shisha', mesh(new THREE.SphereGeometry(2.17, 48, 32), M(0xdff1f7, { op: 0.1, r: 0.02, cc: 1, rim: 0.2 }), V(-0.4, 0, 0), null, [0.81, 0.96, 0.96]));
  c.add('nerv', new THREE.Mesh(loft(P(-2.12, 0.62, 0, -2.7, 0.74, 0, -3.5, 0.6, 0, -4.4, 0.15, 0), [0.24, 0.36, 0.34, 0.33], 60, 26), T(0xeadfc6, { v: 0.15, b: 0.01 }, { r: 0.4, ds: true })));
  c.add('nerv', mesh(new THREE.SphereGeometry(2.212, 24, 12, 0, Math.PI * 2, 0, 0.13), T(0xf3dfae, {}, { ds: true }), null, [0, 0, Math.PI / 2 - 0.285]));
  const mm = T(0x8f2a24, { v: 0.25, fib: 40, ten: 0.9, t0: 0.55 }, { r: 0.4, cc: 0.6 });
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const y = Math.cos(a), z = Math.sin(a), q = (x, r) => V(x, y * r, z * r); c.add('muskullar', new THREE.Mesh(fibers(loft([q(1.15, 2.13), q(0.2, 2.5), q(-1.4, 2.25), q(-3.0, 1.2), q(-4.3, 0.55)], [0.3, 0.42, 0.42, 0.3, 0.14], 70, 20, { up: V(0, y, z), mod: (t, u) => 0.28 + 0.72 * Math.abs(Math.sin(u)) })), mm)); }
  c.layers = [{ name: "O'rtasidan kesildi", parts: ['sklera', 'tomirli', 'tor', 'muskullar', 'shisha', 'nerv'], mode: 'cut' }, { name: 'Shox parda', parts: ['shox'], mode: 'hide' }, { name: 'Rangdor parda', parts: ['rangdor'], mode: 'hide' }];
};

/* ---------- teri ---------- */
B.teri = c => {
  c.real = {};
  c.cam = { pos: [5.6, 4.6, 9.2], target: [0, -0.3, 0], min: 2.5, max: 22 };
  const W = 3, D = 1.7;
  const surf = (x, z) => 1.55 + 0.035 * Math.sin(x * 6 + Math.sin(z * 4)) + 0.03 * Math.sin(z * 7 + x * 2);
  const pap = (x, z) => 1.12 + 0.13 * Math.sin(x * 7.5) * Math.cos(z * 7.5) + 0.03 * Math.sin(x * 3);
  const slab = (top, bot, n = 90, m = 52) => { // to'lqinsimon ikki sirt orasidagi qatlam
    const pos = [], ind = [], G = (u, v, k) => { const x = -W + 2 * W * u, z = -D + 2 * D * v; return [x, k ? top(x, z) : bot(x, z), z]; };
    const grid = (f, a, b, flip) => { const o = pos.length / 3; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) pos.push(...f(i / a, j / b)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = o + i * (b + 1) + j; flip ? ind.push(q, q + b + 1, q + 1, q + 1, q + b + 1, q + b + 2) : ind.push(q, q + 1, q + b + 1, q + 1, q + b + 2, q + b + 1); } };
    grid((u, v) => G(u, v, 1), n, m, false); grid((u, v) => G(u, v, 0), n, m, true);
    for (const [v, fl] of [[0, false], [1, true]]) grid((u, w) => { const a = G(u, v, 0), b = G(u, v, 1); return [a[0], a[1] + (b[1] - a[1]) * w, a[2]]; }, n, 6, !fl);
    for (const [u, fl] of [[0, true], [1, false]]) grid((v, w) => { const a = G(u, v, 0), b = G(u, v, 1); return [a[0], a[1] + (b[1] - a[1]) * w, a[2]]; }, m, 6, !fl);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
  };
  c.add('shox_qavat', new THREE.Mesh(slab(surf, (x, z) => surf(x, z) - 0.13), T(0xdcae8c, { v: 0.15, f: 5, bf: 11, b: 0.04 }, { r: 0.55, cc: 0.15, ds: true })));
  c.add('epidermis', new THREE.Mesh(slab((x, z) => surf(x, z) - 0.13, pap), T(0xb87c66, { v: 0.25, f: 9, spot: 0.35, sc: 0x6d3550, s0: 0.5, s1: 0.58, bf: 26, b: 0.02 }, { r: 0.55, cc: 0.2, ds: true })));
  c.opt('derma', { shell: true });
  c.add('derma', new THREE.Mesh(slab(pap, (x, z) => -0.62 + 0.08 * Math.sin(x * 3 + z)), M(0xe4a79a, { op: 0.34, r: 0.5, ds: true, tis: { v: 0.4, f: 4, bf: 8, b: 0.03 } })));
  const fl = []; for (let i = 0; i < 420; i++) fl.push({ p: V(rr(-W + 0.24, W - 0.24), rr(-1.95, -0.86), rr(-D + 0.22, D - 0.22)), s: [rr(0.8, 1.25), rr(0.75, 1.05), rr(0.8, 1.2)] });
  for (let i = 0; i < 90; i++) { const f = i % 3; fl.push({ p: f === 0 ? V(rr(-W + 0.2, W - 0.2), rr(-1.95, -0.86), D - 0.2) : f === 1 ? V(W - 0.2, rr(-1.95, -0.86), rr(-D + 0.2, D - 0.2)) : V(-W + 0.2, rr(-1.95, -0.86), rr(-D + 0.2, D - 0.2)), s: 1 }); }
  c.add('yog', many(blob(0.23, 16, 0.02, 5, 3), T(0xe9c763, { v: 0.15, vein: 0.2, vf: 4 }, { r: 0.25, cc: 0.8 }), fl));
  const hairs = [[-1.55, 0.55], [1.35, 0.35], [0.1, -0.9]];
  hairs.forEach(([x, z], i) => {
    const b = V(x - 0.35, -0.95, z), m = V(x - 0.12, 0.3, z), t = V(x, surf(x, z), z), o = V(x + 0.45, surf(x, z) + 1.35, z + 0.1), hm = T(0x2a1a10, { v: 0.2 }, { r: 0.35, cc: 0.6 });
    c.add('soch', new THREE.Mesh(loft([b, m, t, V(x + 0.18, 2.2, z), o], [0.075, 0.062, 0.058, 0.05, 0.012], 80, 12), hm));
    c.add('soch', mesh(blob(0.17, 22, 0.01, 5, i), T(0xb98a78, { v: 0.2 }), b, null, [1, 1.25, 1]));
    c.add('soch', new THREE.Mesh(loft([b, m, t], [0.16, 0.12, 0.1], 40, 16), M(0xd8a38c, { op: 0.5, ds: true, r: 0.4 })));
    const s = V(x + 0.22, 0.52, z);
    c.add('yog_bezi', new THREE.Mesh(sdf((X, Y, Z) => { let d = ell(X, Y, Z, [s.x, s.y, s.z], [0.17, 0.2, 0.15]); for (let k = 0; k < 6; k++) { const a = k * 1.05; d = smin(d, ell(X, Y, Z, [s.x + 0.06 + Math.cos(a) * 0.12, s.y - 0.06 + Math.sin(a) * 0.14, s.z + Math.sin(a * 2) * 0.1], [0.1, 0.1, 0.1]), 0.05); } return smin(d, cap(X, Y, Z, [s.x, s.y + 0.1, s.z], [x - 0.02, 0.92, z], 0.05, 0.04), 0.06); }, [x - 0.2, 0.1, z - 0.35], [x + 0.6, 1.05, z + 0.35], 46), T(0xe8d28f, { v: 0.2 }, { r: 0.25, cc: 0.8 })));
    c.add('muskul', new THREE.Mesh(loft([V(x - 0.36, -0.35, z), V(x + 0.3, 0.05, z + 0.04), V(x + 0.95, 0.98, z)], [0.05, 0.08, 0.04], 30, 10), T(0xa2443a, { v: 0.3 })));
  });
  [[-0.35, 0.95], [2.3, 0.75], [-2.45, 0.9]].forEach(([x, z]) => {
    const pts = []; for (let i = 0; i < 90; i++) { const a = i * 0.55; pts.push(V(x + Math.cos(a) * 0.2 * Math.sin(0.3 + i / 90 * 2.6), -0.72 + Math.sin(a * 0.73) * 0.2, z + Math.sin(a) * 0.2 * Math.cos(i * 0.09))); }
    pts.push(V(x, -0.3, z), V(x + 0.05, 0.3, z), V(x - 0.03, 0.85, z)); for (let i = 0; i < 14; i++) pts.push(V(x + Math.cos(i * 0.9) * 0.045, 1.0 + i * 0.04, z + Math.sin(i * 0.9) * 0.045));
    c.add('ter_bezi', new THREE.Mesh(tubeG(pts, 0.042, 520, 9), T(0xd8a088, { v: 0.2 }, { r: 0.28, cc: 0.8 })));
    c.add('ter_bezi', mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 18), T(0xc98f72, {}), V(x, surf(x, z), z), [Math.PI / 2, 0, 0]));
  });
  const am = T(RED, { v: 0.15 }, { r: 0.25, cc: 0.9 }), vm = T(BLUE, { v: 0.15 }, { r: 0.25, cc: 0.9 });
  c.add('tomir', new THREE.Mesh(tubeG(P(-3, -0.7, -0.4, -1, -0.62, -0.2, 1, -0.68, -0.5, 3, -0.6, -0.3), 0.075, 60, 12), am));
  c.add('tomir', new THREE.Mesh(tubeG(P(-3, -0.88, -0.1, -1, -0.8, 0.1, 1, -0.86, -0.2, 3, -0.8, 0), 0.09, 60, 12), vm));
  for (let i = 0; i < 26; i++) { const x = -2.8 + (i % 13) * 0.46, z = i < 13 ? -0.55 : 1.15, h = pap(x, z) - 0.04; c.add('tomir', new THREE.Mesh(tubeG([V(x - 0.1, -0.64, -0.3), V(x - 0.08, 0.2, z * 0.8), V(x - 0.05, h - 0.2, z), V(x - 0.02, h - 0.04, z), V(x + 0.03, h, z)], 0.018, 40, 6), am)); c.add('tomir', new THREE.Mesh(tubeG([V(x + 0.03, h, z), V(x + 0.08, h - 0.06, z), V(x + 0.09, h - 0.25, z), V(x + 0.1, 0.2, z * 0.8), V(x + 0.12, -0.8, 0)], 0.02, 40, 6), vm)); }
  const nm = T(0xf0dc8a, {}, { r: 0.35 });
  c.add('retseptor', new THREE.Mesh(tubeG(P(-3, -0.52, 0.4, 0, -0.5, 0.5, 3, -0.48, 0.45), 0.05, 50, 10), nm));
  for (const [x, z] of [[-2.0, 1.35], [0.62, 1.3], [1.9, 1.3], [-0.9, 1.35]]) { const y = pap(x, z) - 0.14; c.add('retseptor', mesh(blob(0.075, 16, 0.006, 6, 1), T(0xf3d9a0, { v: 0.2 }), V(x, y, z), null, [0.8, 1.5, 0.8])); c.add('retseptor', new THREE.Mesh(tubeG([V(x, y, z), V(x + 0.05, 0.3, z), V(x, -0.5, 0.48)], 0.014, 30, 6), nm)); }
  const pac = new THREE.Group(); for (let i = 0; i < 6; i++) pac.add(mesh(new THREE.SphereGeometry(0.1 + i * 0.035, 24, 16), M(0xf2e3c2, { op: i ? 0.22 : 0.95, r: 0.2, cc: 1, rim: 0.3 }), null, null, [1.4, 1, 1])); pac.position.set(0.95, -0.55, 1.35); c.add('retseptor', pac);
  c.layers = [{ name: 'Derma ichi', parts: ['derma'], mode: 'hide' }, { name: "Teri osti yog' qavati", parts: ['yog'], mode: 'hide' }, { name: 'Epidermis', parts: ['shox_qavat', 'epidermis'], mode: 'hide' }];
};

/* ---------- ichak ichi: vorsinkalar ---------- */
B.vorsinka = c => {
  c.real = {};
  c.cam = { pos: [4.6, 4.2, 9.6], target: [0, 0.35, 0], min: 1.8, max: 22 };
  const W = 3.1, D = 1.55;
  const lay = (id, y0, y1, h, tis, o) => c.add(id, mesh(new THREE.BoxGeometry(W * 2, y1 - y0, D * 2, 60, 4, 30), T(h, { v: 0.3, f: 4, bf: 9, b: 0.03, ...tis }, { r: 0.7, cc: 0.12, ...o }), V(0, (y0 + y1) / 2, 0)));
  lay('seroz', -2.3, -2.2, 0xe6cfc0, { v: 0.1 });
  const strands = (id, n, axis, y0, y1, h) => { const l = []; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) l.push(axis ? { p: V(-W + (i + 0.5) * 2 * W / n, y0 + (j + 0.5) * (y1 - y0) / 4, 0), r: [Math.PI / 2, 0, 0], s: [W / n * 1.1, D * 2, (y1 - y0) / 7] } : { p: V(0, y0 + (j + 0.5) * (y1 - y0) / 4, -D + (i + 0.5) * 2 * D / n), r: [0, 0, Math.PI / 2], s: [(y1 - y0) / 7, W * 2, D / n * 1.1] }); c.add(id, many(new THREE.CylinderGeometry(1, 1, 1, 10), T(h, { v: 0.35, f: 0.8, b: 0.01 }, { r: 0.4 }), l)); };
  strands('muskul_b', 22, false, -2.2, -1.85, 0xa9483f);
  strands('muskul_h', 40, true, -1.85, -1.4, 0xb8564b);
  lay('shilliq_osti', -1.4, -0.75, 0xe3b7a4, { fib: 0 });
  lay('shilliq', -0.75, -0.62, 0xb8655a, {});
  lay('shilliq', -0.62, -0.12, 0xd99585, { spot: 0.4, sc: 0x9a4a55, s0: 0.5, s1: 0.56, f: 7 });
  const am = T(RED, { v: 0.12 }, { r: 0.22, cc: 0.9 }), vm = T(BLUE, { v: 0.12 }, { r: 0.22, cc: 0.9 }), lm = T(0xe9e2b0, { v: 0.1 }, { r: 0.22, cc: 0.9 });
  for (const [y, z, m, r] of [[-1.0, 1.5, am, 0.09], [-1.2, 1.46, vm, 0.11], [-0.92, 1.2, lm, 0.07]]) c.add(m === lm ? 'limfa' : 'kapillyar', new THREE.Mesh(tubeG(P(-W, y, z, -1, y + 0.05, z, 1, y - 0.04, z, W, y, z), r, 50, 12), m));
  // vorsinkalar: old qatordagi uchtasining old yarmi ochiq
  const H = 2.05, R = 0.36, rad = t => R * (0.88 + 0.2 * Math.sin(t * 3)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.8) / 0.2, 2))) + 0.001;
  const epi = { v: 0.28, f: 6, spot: 0.45, sc: 0x9a5560, s0: 0.54, s1: 0.6, bf: 24, b: 0.02 };
  const em = T(0xe0a08e, epi, { r: 0.3, cc: 0.75, ds: true });
  const villus = (x, z, h, lean, open) => { const pts = [V(x, -0.2, z), V(x + lean * 0.3, h * 0.5, z), V(x + lean, h, z + lean * 0.3)]; return loft(pts, rad, 60, 34, { up: V(0, 0, 1), a0: open ? 0.95 : 0, a1: open ? Math.PI * 2 - 0.95 : Math.PI * 2, mod: (t, a) => 1 + 0.02 * Math.sin(a * 17) * Math.sin(t * 60) }); };
  c.opt('epiteliy', { shell: true });
  const openX = [-1.85, 0, 1.85];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const x = -2.7 + i * 0.77 + (j % 2) * 0.3, z = -1.15 + j * 0.72; if (x > 2.85) continue; c.add('epiteliy', new THREE.Mesh(villus(x, z, H * rr(0.88, 1.08), rr(-0.14, 0.14), false), em)); }
  const suv = [], yogP = [], gob = [], brush = [];
  for (const x0 of openX) {
    const z = 1.12;
    c.add('epiteliy', new THREE.Mesh(villus(x0, z, H, 0, true), em));
    c.add('epiteliy', new THREE.Mesh(loft([V(x0, -0.2, z), V(x0, H * 0.5, z), V(x0, H, z)], t => rad(t) * 0.8, 50, 28, { up: V(0, 0, 1), a0: 0.98, a1: Math.PI * 2 - 0.98 }), T(0xc67f7a, { v: 0.25, f: 9, spot: 0.5, sc: 0x74324f, s0: 0.5, s1: 0.56 }, { ds: true })));
    for (let i = 0; i < 700; i++) { const t = rr(0.12, 0.985), a = rr(0.95, Math.PI * 2 - 0.95), r = rad(t), y = -0.2 + t * (H + 0.2); const n = V(Math.sin(a), t > 0.8 ? (t - 0.8) * 5 : 0, Math.cos(a)); brush.push({ p: V(x0 + Math.sin(a) * r, y, z + Math.cos(a) * r), d: n }); }
    for (let i = 0; i < 13; i++) { const t = rr(0.12, 0.8), a = (i % 2 ? 1 : -1) * rr(1.02, 1.7), r = rad(t) * 0.94; gob.push({ p: V(x0 + Math.sin(a) * r, -0.2 + t * (H + 0.2), z + Math.cos(a) * r), d: V(Math.sin(a), 0, Math.cos(a)) }); }
    c.add('limfa', new THREE.Mesh(loft([V(x0, -0.9, 1.2), V(x0, 0, z - 0.02), V(x0 + 0.02, 0.9, z), V(x0, 1.62, z)], [0.05, 0.07, 0.075, 0.07], 50, 14, { cap: 0.05 }), lm));
    const L = [], Rr = [], n = 9; for (let i = 0; i <= n; i++) { const y = -0.1 + i / n * 1.85, w = 0.21 * Math.sin(0.5 + i / n * 2.3) + 0.02; L.push(V(x0 - w, y, z + 0.07)); Rr.push(V(x0 + w, y, z + 0.07)); }
    c.add('kapillyar', new THREE.Mesh(tubeG([V(x0 - 0.25, -1.0, 1.5), ...L], 0.026, 80, 8), am)); c.add('kapillyar', new THREE.Mesh(tubeG([V(x0 + 0.25, -1.2, 1.46), ...Rr], 0.03, 80, 8), vm));
    c.add('kapillyar', new THREE.Mesh(tubeG([L[n], V(x0, 1.86, z + 0.05), Rr[n]], 0.024, 16, 8), am));
    for (let i = 1; i < n; i++) for (const q of [0.13, -0.11]) c.add('kapillyar', new THREE.Mesh(tubeG([L[i], V(x0, L[i].y + rr(0.02, 0.16), z + q), Rr[Math.min(n, i + (i % 2))]], 0.014, 18, 6), i % 2 ? am : vm));
    for (const s of [-1, 1]) { suv.push([V(x0 + s * 0.9, rr(1.4, 2.6), z + 0.5), V(x0 + s * 0.42, 1.2, z + 0.15), V(x0 + s * 0.22, 1.0, z + 0.07), V(x0 + s * 0.2, 0.2, z + 0.07), V(x0 + 0.24, -0.6, 1.4), V(x0 + 0.25, -1.2, 1.46)]); yogP.push([V(x0 + s * 0.7, rr(1.8, 2.8), z + 0.6), V(x0 + s * 0.4, 1.4, z + 0.2), V(x0 + s * 0.12, 1.2, z + 0.06), V(x0, 0.9, z + 0.08), V(x0, 0, z + 0.06), V(x0, -0.85, 1.25)]); }
  }
  c.add('mikro', many(new THREE.ConeGeometry(0.007, 0.055, 4).translate(0, 0.024, 0), M(0xf6cdbd, { r: 0.5 }), brush));
  c.add('qadah', many(new THREE.SphereGeometry(0.045, 12, 10).scale(0.8, 1.4, 0.8), T(0xbfd6ea, { v: 0.1 }, { r: 0.15, cc: 1 }), gob));
  const cr = []; for (let i = 0; i < 9; i++) cr.push(V(-2.75 + i * 0.68, -0.15, D + 0.005));
  for (const p of cr) if (openX.every(x => Math.abs(x - p.x) > 0.25)) c.add('kripta', new THREE.Mesh(loft([p.clone(), V(p.x + 0.02, -0.4, p.z), V(p.x, -0.6, p.z)], [0.1, 0.09, 0.1], 24, 14, { cap: 0.12 }), T(0xb5626a, { v: 0.35, f: 9 })));
  const a1 = flow(c, 'glyukoza', suv, 54, M(0xffffff, { e: 0xbfe3ff, ei: 0.55, r: 0.3 }), 0.034, 0.11, { on: false, j: 0.03, fade: true, g: new THREE.IcosahedronGeometry(0.036, 0) });
  const a2 = flow(c, 'yogtomchi', yogP, 36, M(0xffc21a, { e: 0x7a4a00, ei: 0.6, r: 0.2, cc: 1 }), 0.046, 0.09, { on: false, j: 0.03, fade: true });
  c.actions.push({ label: "So'rilishni boshlash", label2: "So'rilishni to'xtatish", toggle: true, on: false, fn: a => { a1.on = a2.on = !a.on; } });
  c.parts.get('glyukoza').anchor = V(0.5, 1.5, 1.4); c.parts.get('yogtomchi').anchor = V(-0.5, 1.9, 1.5);
  c.layers = [{ name: 'Vorsinka epiteliysi', parts: ['epiteliy', 'mikro', 'qadah'], mode: 'hide' }];
};

/* ---------- alveolalar ---------- */
B.alveola = c => {
  c.real = {};
  c.cam = { pos: [2.6, 1.6, 9.4], target: [0, -0.35, 0], min: 2, max: 20 };
  const S = [[0, -1.0, 0, 0.72], [0.95, -0.7, 0.25, 0.68], [-0.95, -0.75, 0.2, 0.7], [0.45, -1.75, 0.45, 0.66], [-0.55, -1.75, 0.4, 0.68], [0.1, -1.4, -0.85, 0.7], [0.9, -1.45, -0.5, 0.62], [-0.95, -1.5, -0.5, 0.62], [0.55, -0.2, -0.65, 0.6], [-0.5, -0.15, -0.6, 0.6], [0.0, -2.3, -0.2, 0.62], [1.35, -1.35, 0.35, 0.5], [-1.4, -1.35, 0.35, 0.5], [0, -0.95, 0.85, 0.66]];
  const cl = (x, y, z, k) => { let d = 9; for (const [a, b, e, r] of S) d = smin(d, Math.hypot(x - a, y - b, z - e) - r + k, 0.07); return smin(d, cap(x, y, z, [0, 0.7, 0], [0, -0.5, 0], 0.27 - k, 0.34 - k), 0.12); };
  const each = (x, y, z, k) => { let d = 9; for (const [a, b, e, r] of S) d = Math.min(d, Math.hypot(x - a, y - b, z - e) - r + k); return smin(d, cap(x, y, z, [0, 0.75, 0], [0, -1.0, 0], 0.22, 0.42), 0.08); };
  const g = sdf((x, y, z) => smax(smax(cl(x, y, z, 0), -each(x, y, z, 0.075), 0.02), -Math.max(-(x - 0.1), -(z - 0.35)) , 0.02), [-2.1, -3.1, -1.7], [2.1, 0.72, 1.7], 120);
  c.add('alveola', new THREE.Mesh(cavity(g), T(0xe0a29a, { v: 0.2, f: 4, bf: 12, b: 0.018, cav: 0.45 }, { r: 0.28, cc: 0.85, ds: true })));
  const bm = T(0xd99a8c, { v: 0.2 }, { r: 0.35, cc: 0.7, ds: true });
  c.add('bronxiola', new THREE.Mesh(loft(P(0, 0.62, 0, 0.02, 1.3, 0, 0.2, 2.1, -0.1, 0.3, 2.9, -0.2), [0.27, 0.3, 0.38, 0.45], 50, 26), bm));
  for (let i = 0; i < 9; i++) { const t = i / 8; c.add('muskul', mesh(new THREE.TorusGeometry(0.31 + t * 0.15, 0.045, 8, 30), T(0x9a3d36, { v: 0.3 }), V(0.02 + t * 0.26, 0.85 + t * 1.75, -t * 0.18), [Math.PI / 2 + 0.15 * Math.sin(i), 0.1, 0])); }
  // kapillyar to'ri: shar sirtidagi egri naylar
  const am = T(RED, { v: 0.1 }, { r: 0.2, cc: 1 }), vm = T(BLUE, { v: 0.1 }, { r: 0.2, cc: 1 }), mm = T(0x7d2f6a, { v: 0.1 }, { r: 0.2, cc: 1 });
  const out = p => { const f = 0.02; const d = cl(p.x, p.y, p.z, 0), n = V(cl(p.x + f, p.y, p.z, 0) - d, cl(p.x, p.y + f, p.z, 0) - d, cl(p.x, p.y, p.z + f, 0) - d).normalize(); return p.clone().addScaledVector(n, -d + 0.012); };
  const paths = [];
  for (let i = 0; i < 80; i++) { const [a, b, e, r] = S[i % S.length], ctr = V(a, b, e), n = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), u = V(n.y, -n.x, 0.01).normalize(), v = n.clone().cross(u), t0 = rr(0, 6.28), L = rr(1.6, 2.8), h = rr(-0.45, 0.45), pts = []; let ok = true; for (let k = 0; k <= 11; k++) { const q = t0 + L * k / 11, p = ctr.clone().addScaledVector(n, r * h).addScaledVector(u, Math.cos(q) * r).addScaledVector(v, Math.sin(q) * r), s = out(out(p)); if (s.x > 0.05 && s.z > 0.3) ok = false; pts.push(s); } if (ok) { const m = [vm, mm, am][i % 3]; paths.push(pts); c.add('kapillyar', new THREE.Mesh(tubeG(pts, 0.032, 46, 7), m)); } }
  c.add('arteriya', new THREE.Mesh(loft([V(-0.75, 2.9, 0.1), V(-0.6, 1.8, 0.25), V(-0.62, 0.7, 0.35), out(V(-0.9, 0.0, 0.5)), out(V(-1.35, -0.6, 0.75))], [0.17, 0.15, 0.1, 0.045], 60, 14), vm));
  c.add('vena', new THREE.Mesh(loft([V(1.2, 2.9, -0.1), V(0.95, 1.8, 0.0), V(0.8, 0.7, -0.1), out(V(1.0, 0.0, -0.2)), out(V(1.55, -0.6, -0.1))], [0.18, 0.16, 0.1, 0.045], 60, 14), am));
  // yaqinlashtirilgan devor: alveola - kapillyar
  const z = new THREE.Group(); z.position.set(3.6, -0.9, 0.2);
  z.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.6, 36, 1, true, Math.PI * 0.5, Math.PI), T(0xb8434a, { v: 0.15 }, { ds: true, r: 0.25, cc: 0.9 }), V(0, 0, 0), [0, 0, 0]));
  z.add(mesh(new THREE.BoxGeometry(0.06, 2.6, 1.3), T(0xe7b2a6, { v: 0.2 }, { op: 0.8 }), V(-0.74, 0, 0)));
  c.add('parda', z);
  const rbc = new THREE.LatheGeometry([0, 0.04, 0.1, 0.17, 0.21, 0.19, 0.1, 0.04, 0].map((r, i) => new THREE.Vector2(r, [0.022, 0.026, 0.05, 0.06, 0, -0.06, -0.05, -0.026, -0.022][i])).reverse(), 24);
  flow(c, 'eritrotsit', [P(3.65, -2.3, 0.15, 3.6, -0.9, 0.2, 3.65, 0.5, 0.15), P(3.8, -2.3, 0.35, 3.75, -0.9, 0.05, 3.8, 0.5, 0.3)], 11, T(0xc22a26, { v: 0.1 }, { r: 0.25, cc: 0.9, ds: true }), 0.1, 0.09, { g: rbc, fade: true });
  const ox = flow(c, 'kislorod', [P(1.9, -0.4, 0.3, 2.7, -0.6, 0.3, 3.5, -0.9, 0.25), P(2.0, -1.2, 0.1, 2.8, -1.3, 0.2, 3.5, -1.4, 0.2)], 22, M(0xff5147, { e: 0xaa1408, ei: 0.7, r: 0.3 }), 0.05, 0.22, { on: false, j: 0.1, fade: true });
  const co = flow(c, 'karbonat', [P(3.5, -0.5, 0.25, 2.7, -0.3, 0.3, 1.9, 0.1, 0.4), P(3.5, -1.7, 0.2, 2.8, -1.8, 0.2, 2.0, -1.9, 0.2)], 20, M(0x4f8dff, { e: 0x1238aa, ei: 0.7, r: 0.3 }), 0.05, 0.22, { on: false, j: 0.1, fade: true });
  c.actions.push({ label: 'Gaz almashinuvini boshlash', label2: "Gazlarni to'xtatish", toggle: true, on: false, fn: a => { ox.on = co.on = !a.on; } });
  c.parts.get('kislorod').anchor = V(2.6, -0.8, 0.3); c.parts.get('karbonat').anchor = V(2.5, 0, 0.3); c.parts.get('eritrotsit').anchor = V(3.7, -1.6, 0.4);
  c.cam.target = [0.9, -0.2, 0]; c.cam.pos = [3.0, 1.8, 11.4];
  c.layers = [{ name: 'Kapillyarlar', parts: ['kapillyar'], mode: 'hide' }];
};

/* ---------- nefron ---------- */
B.nefron = c => {
  c.real = {};
  c.cam = { pos: [0.6, 0.4, 13.4], target: [0.1, 0, 0], min: 2.4, max: 24 };
  const G = V(-1.9, 2.2, 0.2), am = T(RED, { v: 0.15 }, { r: 0.25, cc: 0.9 }), vm = T(BLUE, { v: 0.15 }, { r: 0.25, cc: 0.9 });
  const cap1 = sdf((x, y, z) => smax(smax(smin(ell(x, y, z, [G.x, G.y, G.z], [0.86, 0.86, 0.86]), cap(x, y, z, [G.x + 0.5, G.y - 0.55, G.z], [G.x + 0.95, G.y - 0.85, G.z], 0.24, 0.17), 0.2), -ell(x, y, z, [G.x, G.y, G.z], [0.79, 0.79, 0.79]), 0.02), -Math.max(-(z - G.z - 0.12), Math.hypot(x - G.x, y - G.y) - 0.72), 0.02), [G.x - 1, G.y - 1.2, G.z - 1], [G.x + 1.2, G.y + 1, G.z + 1], 84);
  c.add('kapsula', new THREE.Mesh(cavity(cap1), T(0xd9b48c, { v: 0.2, f: 5, b: 0.015 }, { r: 0.3, cc: 0.8, ds: true })));
  const gl = []; for (let i = 0; i <= 150; i++) { const a = i * 0.62, b = i * 0.237, r = 0.47 + 0.12 * Math.sin(i * 1.13); gl.push(V(G.x + Math.cos(a) * Math.sin(b) * r, G.y + Math.cos(b) * r, G.z + Math.sin(a) * Math.sin(b) * r)); }
  gl[0] = V(G.x - 0.25, G.y + 0.78, G.z); gl[150] = V(G.x - 0.02, G.y + 0.8, G.z);
  const glo = new THREE.CatmullRomCurve3(gl); c.add('koptokcha', new THREE.Mesh(new THREE.TubeGeometry(glo, 1100, 0.068, 9), T(0xb5242a, { v: 0.2, f: 6 }, { r: 0.22, cc: 0.95 })));
  c.add('keltiruvchi', new THREE.Mesh(loft([V(-4.1, 3.7, 0), V(-3.0, 3.5, 0.1), V(-2.35, 3.25, 0.2), gl[0]], [0.17, 0.16, 0.15, 0.12], 50, 14), am));
  const eff = [gl[150], V(-1.7, 3.35, 0.2), V(-0.9, 3.45, 0), V(0.0, 2.9, -0.35), V(0.4, 1.5, -0.5), V(1.0, 0.3, -0.5)];
  c.add('olib_ketuvchi', new THREE.Mesh(loft(eff, [0.085, 0.1, 0.09, 0.07], 80, 12), T(0xa83a4a, { v: 0.15 }, { r: 0.25, cc: 0.9 })));
  const prox = P(-1.0, 1.35, 0.2, -0.5, 0.9, 0.3, -0.75, 0.35, 0.1, -1.35, 0.6, 0.35, -1.85, 0.3, 0.1, -1.55, -0.15, 0.3, -0.9, -0.1, -0.05, -0.35, 0.15, 0.3, 0.05, 0.65, 0.05, 0.45, 0.45, 0.25, 0.3, -0.1, 0.05, 0.05, -0.7, 0.05);
  const loop = P(0.05, -0.7, 0.05, 0.02, -1.5, 0.05, 0.0, -2.6, 0.05, 0.05, -3.35, 0.05, 0.28, -3.62, 0.05, 0.52, -3.35, 0.05, 0.6, -2.4, 0.05, 0.62, -1.2, 0.05, 0.72, 0.0, 0.05);
  const dist = P(0.72, 0.0, 0.05, 0.85, 0.75, 0.2, 0.45, 1.3, 0.35, 0.75, 1.85, 0.1, 1.35, 1.6, 0.35, 1.25, 1.05, 0.05, 1.75, 0.85, 0.3, 2.05, 1.35, 0.05, 2.45, 1.3, 0.05);
  const duct = P(2.55, 2.4, 0.0, 2.5, 1.2, 0, 2.52, -1.0, 0, 2.48, -3.0, 0, 2.45, -4.1, 0);
  const tb = (h) => T(h, { v: 0.25, f: 6, spot: 0.3, sc: 0x7a3f4a, s0: 0.56, s1: 0.62, bf: 14, b: 0.02 }, { r: 0.28, cc: 0.8 });
  c.add('proksimal', new THREE.Mesh(cavity(loft(prox, 0.18, 260, 18, { mod: t => 1 + 0.03 * Math.sin(t * 150) })), tb(0xdd9f7c)));
  c.add('genle', new THREE.Mesh(loft(loop, t => 0.075 + 0.075 * Math.max(0, 1 - t * 7) + 0.045 * Math.min(1, Math.max(0, (t - 0.62) * 5)), 200, 16), tb(0xe6c07e)));
  c.add('distal', new THREE.Mesh(cavity(loft(dist, 0.135, 200, 16)), tb(0xcfa36c)));
  c.add('yiguvchi', new THREE.Mesh(loft(duct, [0.17, 0.19, 0.22, 0.27], 90, 20), tb(0xd8b25c)));
  const per = []; for (let i = 0; i < 24; i++) { const k = i / 24, base = i < 14 ? new THREE.CatmullRomCurve3(prox).getPoint(k * 1.7) : new THREE.CatmullRomCurve3(dist).getPoint((i - 14) / 10); const pts = []; for (let q = 0; q < 6; q++) pts.push(base.clone().add(V(Math.cos(q * 1.1 + i) * 0.3 + (q - 3) * 0.09, Math.sin(q * 1.1 + i) * 0.3, Math.cos(q * 0.9 + i * 2) * 0.27))); per.push(pts); c.add('kapillyar', new THREE.Mesh(tubeG(pts, 0.026, 40, 7), i % 2 ? am : vm)); }
  for (const s of [-0.18, 0.8]) for (let i = 0; i < 6; i++) c.add('kapillyar', new THREE.Mesh(tubeG(P(s, 0.1 - i * 0.6, -0.18, s + 0.1 * (i % 2 ? 1 : -1), -0.25 - i * 0.6, 0.2, s, -0.5 - i * 0.6, -0.12), 0.024, 20, 7), i % 2 ? vm : am));
  c.add('vena', new THREE.Mesh(loft(P(1.0, 0.3, -0.5, 0.95, 1.8, -0.6, 0.4, 3.4, -0.5, -1.2, 4.1, -0.3, -4.1, 4.15, -0.1), [0.06, 0.1, 0.15, 0.18, 0.2], 90, 14), vm));
  const all = [...prox, ...loop.slice(1), ...dist.slice(1), ...duct.slice(1)].map(p => p.clone().add(V(0, 0, 0.0)));
  const fr = new THREE.CatmullRomCurve3(all);
  const f1 = flow(c, 'filtrat', [fr], 90, new THREE.MeshPhysicalMaterial({ color: 0xffe27a, emissive: 0xffc400, emissiveIntensity: 0.55, depthTest: false, transparent: true }), 0.06, 0.035, { on: false });
  const f2 = flow(c, 'qon', [[V(-4.1, 3.7, 0), V(-3.0, 3.5, 0.1), V(-2.35, 3.25, 0.2), ...gl.filter((_, i) => i % 3 === 0), ...eff.slice(1)]], 70, new THREE.MeshPhysicalMaterial({ color: 0xff7a70, emissive: 0xff2a1a, emissiveIntensity: 0.5, depthTest: false, transparent: true }), 0.045, 0.045, { on: false });
  c.actions.push({ label: 'Filtrlashni boshlash', label2: "Filtrlashni to'xtatish", toggle: true, on: false, fn: a => { f1.on = f2.on = !a.on; } });
  c.parts.get('olib_ketuvchi').anchor = V(-1.3, 3.42, 0.1); c.parts.get('vena').anchor = V(-1.2, 4.1, -0.3); c.parts.get('keltiruvchi').anchor = V(-3.0, 3.5, 0.1); c.parts.get('kapsula').anchor = V(-2.7, 1.95, 0.2);
  c.parts.get('filtrat').anchor = V(0.02, -2.0, 0.05); c.parts.get('qon').anchor = V(-3.3, 3.55, 0.1);
};

/* ---------- neyron va sinaps ---------- */
B.neyron = c => {
  c.cam = { pos: [1.2, 1.4, 13.6], target: [0.9, -0.3, 0], min: 2, max: 26 };
  const S = V(-3.9, 0.6, 0), dn = [];
  for (let i = 0; i < 8; i++) { const a = 0.7 + i * 0.66, u = V(Math.cos(a), Math.sin(a), rr(-0.6, 0.6)).normalize(); dn.push(u); }
  const som = (x, y, z) => { let d = ell(x, y, z, [S.x, S.y, S.z], [0.62, 0.58, 0.55]); for (const u of dn) d = smin(d, cap(x, y, z, [S.x + u.x * 0.3, S.y + u.y * 0.3, S.z + u.z * 0.3], [S.x + u.x * 1.15, S.y + u.y * 1.15, S.z + u.z * 1.15], 0.25, 0.09), 0.2); return smin(d, cap(x, y, z, [S.x + 0.3, S.y - 0.1, 0], [S.x + 1.25, S.y - 0.22, 0], 0.3, 0.1), 0.2); };
  const nm = { v: 0.2, f: 3, bf: 10, b: 0.02 };
  c.add('tana', new THREE.Mesh(sdf((x, y, z) => smax(som(x, y, z), -Math.max(-(z - 0.05), Math.hypot(x - S.x, y - S.y) - 0.47), 0.03), [S.x - 1.4, S.y - 1.4, -1.1], [S.x + 1.5, S.y + 1.4, 1.1], 110), T(0xc9b7a3, nm, { r: 0.35, cc: 0.6 })));
  c.add('yadro', mesh(blob(0.25, 28, 0.01, 4, 1), T(0x7a5fa8, { v: 0.25, f: 9 }, { r: 0.35, cc: 0.6 }), V(S.x, S.y, 0.08)));
  c.add('yadro', mesh(blob(0.085, 16, 0.004, 6, 1), T(0x3d2670, {}), V(S.x + 0.04, S.y + 0.04, 0.29)));
  const dm = T(0xc4b09a, nm, { r: 0.35, cc: 0.5 });
  const br = (p, u, len, r, k) => { const q = p.clone().addScaledVector(u, len).add(V(rr(-0.15, 0.15), rr(-0.15, 0.15), rr(-0.1, 0.1))), m = p.clone().lerp(q, 0.5).add(V(rr(-0.1, 0.1), rr(-0.1, 0.1), rr(-0.1, 0.1))); c.add('dendrit', new THREE.Mesh(loft([p, m, q], [r, r * 0.8, r * 0.6], 18, 9), dm)); if (k) for (const s of [-1, 1]) br(q, u.clone().add(V(-u.y * s * 0.55 + rr(-0.15, 0.15), u.x * s * 0.55 + rr(-0.15, 0.15), rr(-0.35, 0.35))).normalize(), len * 0.72, r * 0.62, k - 1); };
  for (const u of dn) br(S.clone().addScaledVector(u, 1.1), u, 0.62, 0.095, 3);
  const ax = new THREE.CatmullRomCurve3([V(S.x + 1.2, S.y - 0.22, 0), V(-1.6, 0.1, 0.1), V(-0.4, -0.25, 0), V(0.9, -0.2, 0.1), V(2.0, -0.55, 0)]);
  c.add('akson', new THREE.Mesh(new THREE.TubeGeometry(ax, 120, 0.075, 12), T(0xd8c39a, nm)));
  const my = T(0xf1ead6, { v: 0.12, f: 4, b: 0.012 }, { r: 0.25, cc: 0.85 });
  for (let i = 0; i < 6; i++) { const a = 0.03 + i * 0.155, b = a + 0.138, pts = []; for (let k = 0; k <= 5; k++) pts.push(ax.getPointAt(a + (b - a) * k / 5)); c.add('miyelin', new THREE.Mesh(loft(pts, 0.205, 46, 22, { cap: 0.09 }), my)); const p = ax.getPointAt((a + b) / 2); c.add('shvann', mesh(blob(0.09, 16, 0.005, 5, 1), T(0x7c6aa8, {}), p.clone().add(V(0, 0.2, 0.06)), null, [1.9, 0.6, 1])); if (i < 5) c.add('ranve', mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 22), M(0xf59e0b, { r: 0.3, e: 0x7a4a00, ei: 0.4 }), ax.getPointAt(b + 0.008), [0, Math.PI / 2, 0])); }
  const end = ax.getPointAt(1);
  for (const [y, z, x] of [[1.0, 0.1, 2.9], [0.35, 0.5, 3.1], [-2.0, 0.2, 2.8]]) { c.add('uch', new THREE.Mesh(loft([end, V(2.4, (y - 0.55) / 2, z / 2), V(x, y, z)], [0.06, 0.045, 0.04], 24, 9), dm)); c.add('uch', mesh(blob(0.13, 18, 0.01, 5, 2), dm, V(x + 0.05, y, z))); }
  // kattalashtirilgan sinaps
  const Q = V(4.1, -0.75, 0);
  const bulb = sdf((x, y, z) => { const o = smin(ell(x, y, z, [Q.x, Q.y, 0], [0.82, 0.98, 0.8]), cap(x, y, z, [end.x, end.y, 0], [Q.x - 0.5, Q.y, 0], 0.07, 0.3), 0.3); return smax(smax(o, x - Q.x - 0.52, 0.12), -Math.max(-(z - 0.02), smax(ell(x, y, z, [Q.x, Q.y, 0], [0.72, 0.88, 9]), x - Q.x - 0.42, 0.1)), 0.02); }, [1.9, -1.95, -1], [5.1, 0.45, 1], 110);
  c.add('sinaps', new THREE.Mesh(cavity(bulb), T(0xcdb596, nm, { r: 0.32, cc: 0.7, ds: true })));
  const post = sdf((x, y, z) => smax(smax(ell(x, y, z, [Q.x + 1.7, Q.y, 0], [0.98, 1.35, 0.95]), Q.x + 0.78 - x, 0.12), -Math.max(-(z - 0.02), smax(ell(x, y, z, [Q.x + 1.7, Q.y, 0], [0.88, 1.24, 9]), Q.x + 0.9 - x, 0.1)), 0.02), [4.7, -2.3, -1.1], [6.95, 0.85, 1.1], 90);
  c.add('keyingi', new THREE.Mesh(cavity(post), T(0xa99bbd, nm, { r: 0.32, cc: 0.7, ds: true })));
  const ves = []; for (let i = 0; i < 46; i++) { const a = rr(0, 6.28), r = Math.sqrt(rnd()) * 0.62; ves.push({ p: V(Q.x + Math.cos(a) * r * 0.75 - 0.05, Q.y + Math.sin(a) * r, rr(-0.3, 0.02)) }); }
  c.add('pufakcha', many(new THREE.SphereGeometry(0.068, 16, 12), M(0x57b6c9, { op: 0.82, r: 0.15, cc: 1, rim: 0.4 }), ves));
  for (const [x, y] of [[-0.3, 0.55], [-0.35, -0.5]]) c.add('mito', mesh(new THREE.CapsuleGeometry(0.1, 0.28, 8, 14), T(0xc9743a, { v: 0.35, f: 8 }), V(Q.x + x, Q.y + y, -0.05), [0, 0, 0.9]));
  const rec = []; for (let i = 0; i < 9; i++) for (const z of [-0.45, -0.15]) rec.push({ p: V(Q.x + 0.76, Q.y - 0.75 + i * 0.19, z), r: [0, 0, Math.PI / 2] });
  c.add('retseptor', many(new THREE.CylinderGeometry(0.05, 0.035, 0.18, 10), M(0x3f9a5a, { r: 0.3, cc: 0.7 }), rec));
  // impuls: miyelin bo'ylab sakrab o'tadi, keyin mediator ajraladi
  const sp = mesh(new THREE.SphereGeometry(0.27, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.75, depthWrite: false })); sp.raycast = () => {}; sp.visible = false; c.root.add(sp);
  const med = many(new THREE.SphereGeometry(0.026, 8, 6), M(0xffb020, { e: 0xaa5a00, ei: 0.8 }), Array.from({ length: 60 }, () => ({ p: V(0, 0, 0) }))); c.add('mediator', med); med.frustumCulled = false;
  c.parts.get('mediator').anchor = V(Q.x + 0.65, Q.y - 0.35, 0.05);
  const seedM = Array.from({ length: 60 }, () => [rr(-0.72, 0.72), rr(-0.5, 0.05), rr(0, 0.35)]), ob = new THREE.Object3D(); let T0 = -1;
  const drawM = t => { seedM.forEach(([y, z, d], i) => { const k = Math.min(1, Math.max(0, (t - d) / 0.8)); ob.position.set(Q.x + 0.5 + 0.2 * k, Q.y + y, z); ob.scale.setScalar(t < 0 ? 0.001 : k > 0 && k < 1 ? 1 : k >= 1 && t < 2 ? 0.8 : 0.001); ob.updateMatrix(); med.setMatrixAt(i, ob.matrix); }); med.instanceMatrix.needsUpdate = true; };
  drawM(0.5);
  c.actions.push({ label: 'Nerv impulsini yuborish', fn: () => { T0 = 0; } });
  c.ticks.push((t, dt) => { if (T0 < 0) return; T0 += dt; sp.visible = T0 < 2.6; if (T0 < 0.5) sp.position.copy(S).lerp(ax.getPointAt(0), T0 * 2); else if (T0 < 2.1) { const u = (T0 - 0.5) / 1.6 * 6, i = Math.floor(u); sp.position.copy(ax.getPointAt(Math.min(1, 0.012 + (i + Math.min(1, (u - i) * 3)) * 0.16))); } else sp.position.copy(ax.getPointAt(1)).lerp(Q, (T0 - 2.1) * 2); drawM(T0 - 2.5); if (T0 > 5) { T0 = -1; drawM(0.5); } });
};

export default B;
