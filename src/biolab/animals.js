// Hayvonlar: yorib ko'rish (baqa, baliq, chuvalchang, suvarak) va yuraklar evolyutsiyasi.
// Ranglar, joylashuv va sonlar laboratoriya qo'llanmalari bo'yicha (docs/biologiya-laboratoriya-manbalar.md).
import * as THREE from 'three';
import { V, rr, M, T, mesh, tubeG, blob, rod, shadowDisc, smin, smax, ell, cap, sdf, paint, loft, many, P, tray, pin, cavity } from './kit.js';

const B = {};
const col = (h) => new THREE.Color(h);
const mixc = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const nz = (x, y, z) => Math.sin(x * 2.1 + Math.sin(z * 1.7) * 1.3) * Math.sin(z * 2.6 + Math.sin(x * 1.9 + y)) * 0.5 + 0.5;

/* ---------- baqa ---------- */
B.qurbaqa = c => {
  c.cam = { pos: [0.6, 8.6, 5.6], target: [0, 0, 0.55], min: 2.2, max: 18 };
  const limbs = (x, y, z) => {
    const s = Math.abs(x);
    let d = cap(s, y, z, [0.8, 0, -0.95], [1.62, -0.02, -0.62], 0.25, 0.17);
    d = smin(d, cap(s, y, z, [1.62, -0.02, -0.62], [1.82, -0.05, -1.32], 0.18, 0.1), 0.12);
    for (let i = 0; i < 4; i++) { const a = -0.75 + i * 0.5; d = smin(d, cap(s, y, z, [1.83, -0.07, -1.36], [1.83 + Math.sin(a) * 0.52, -0.13, -1.36 - Math.cos(a) * 0.5], 0.065, 0.04), 0.08); }
    let l = cap(s, y, z, [0.5, -0.02, 1.45], [1.95, 0.02, 1.75], 0.45, 0.27);
    l = smin(l, cap(s, y, z, [1.95, 0.02, 1.75], [1.5, 0, 2.35], 0.27, 0.27), 0.15);
    l = smin(l, cap(s, y, z, [1.5, 0, 2.35], [1.0, -0.02, 3.05], 0.26, 0.12), 0.12);
    l = smin(l, cap(s, y, z, [1.0, -0.02, 3.05], [1.5, -0.08, 3.75], 0.13, 0.11), 0.1);
    for (let i = 0; i < 5; i++) { const a = -0.55 + i * 0.32, q = [0.62, 0.82, 1.0, 1.22, 0.95][i]; l = smin(l, cap(s, y, z, [1.52, -0.1, 3.8], [1.52 + Math.sin(a) * q, -0.15, 3.8 + Math.cos(a) * q], 0.07, 0.04), 0.07); }
    return smin(d, l, 0.05);
  };
  const trunk = (x, y, z) => {
    let d = ell(x, y, z, [0, 0, 0], [1.12, 0.62, 1.8]);
    d = smin(d, ell(x, y, z, [0, -0.04, -1.85], [0.92, 0.4, 0.92]), 0.4);
    d = smin(d, ell(x, y, z, [0, -0.06, -2.45], [0.5, 0.26, 0.42]), 0.3);
    for (const s of [-1, 1]) d = smin(d, ell(x, y, z, [s * 0.52, -0.36, -1.95], [0.27, 0.2, 0.28]), 0.12);
    return d;
  };
  const body = (x, y, z) => smin(trunk(x, y, z), limbs(x, y, z), 0.28);
  const win = (x, z) => Math.hypot(x / 0.8, (z + 0.02) / 1.42);
  const cav = (x, y, z) => ell(x, y, z, [0, 0.1, 0], [0.95, 0.46, 1.52]);
  const open = (x, y, z) => smax(body(x, y, z), -Math.min(cav(x, y, z), Math.max((win(x, z) - 1) * 0.8, 0.02 - y)), 0.03);
  const back = col(0x4f5a22), belly = col(0xd9cfa6), dark = col(0x23280f), flesh = col(0xc99a86), perit = col(0xb98a78);
  const skin = (x, y, z, nx, ny) => {
    const s = body(x, y, z);
    if (s < -0.05) return s < -0.16 ? perit : flesh;
    let k = mixc(back, belly, (ny + 0.15) * 1.6);
    if (ny < 0.35 && nz(x * 2.2, y, z * 2.2) > 0.6) k = mixc(k, dark, 0.75);
    if (Math.abs(x) > 1.25 && Math.sin(Math.abs(x) * 6 + z * 7) > 0.55 && ny < 0.6) k = mixc(k, dark, 0.6);
    return k;
  };
  const skM = T(0xffffff, { v: 0.22, f: 5, bf: 16, b: 0.035, cav: 0.3 }, { vcol: true, r: 0.34, cc: 0.85, ccr: 0.22 });
  c.add('teri', new THREE.Mesh(sdf(open, [-3, -0.75, -3.1], [3, 0.8, 5.2], 150, skin), skM));
  // qorin terisi va muskuli: yuqori sirt bo'ylab yupqa qoplama
  const patch = (depth, scale) => {
    const pos = [], ind = [], R = 16, A = 56;
    const top = (x, z) => { let lo = 0, hi = 0.9; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (body(x, m, z) < -depth) lo = m; else hi = m; } return lo; };
    for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2, r = i / R * scale, x = Math.cos(a) * r * 0.8, z = Math.sin(a) * r * 1.42 - 0.02; pos.push(x, top(x, z), z); if (i < R && j < A) { const q = i * (A + 1) + j; ind.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
  };
  c.opt('qorin_teri', { shell: true }); c.opt('qorin_muskul', { shell: true });
  c.add('qorin_teri', new THREE.Mesh(patch(-0.004, 1.06), T(0xd9cfa6, { v: 0.2, f: 5, bf: 16, b: 0.03 }, { ds: true, r: 0.35, cc: 0.85 })));
  const mg = patch(0.07, 1.0), mp = mg.attributes.position, fa = new Float32Array(mp.count * 3);
  for (let i = 0; i < mp.count; i++) { fa[i * 3] = mp.getX(i); fa[i * 3 + 1] = Math.floor(mp.getZ(i) * 2) * 3; fa[i * 3 + 2] = mp.getZ(i) * 0.4; }
  mg.setAttribute('aF', new THREE.BufferAttribute(fa, 3));
  c.add('qorin_muskul', new THREE.Mesh(mg, T(0xd6a08e, { v: 0.2, fib: 26, t0: 2, ten: 0, b: 0.02 }, { ds: true })));
  c.add('qorin_muskul', new THREE.Mesh(tubeG(P(0, 0.5, -1.2, 0, 0.555, 0, 0, 0.47, 1.2), 0.022, 40, 8), T(0xe9ddcb)));
  // ko'zlar va nog'ora parda (orqa tomonda)
  for (const s of [-1, 1]) {
    c.add('koz', mesh(new THREE.SphereGeometry(0.17, 28, 20), M(0xb8892b, { r: 0.1, cc: 1 }), V(s * 0.6, -0.46, -1.98)));
    c.add('koz', mesh(new THREE.SphereGeometry(0.1, 20, 14), M(0x050505, { r: 0.05, cc: 1 }), V(s * 0.66, -0.55, -2.0), null, [0.9, 0.85, 0.6]));
    c.add('nogora', mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 28), T(0x6b5a2c, { v: 0.2 }), V(s * 0.86, -0.17, -1.6), [0, 0, s * 1.25]));
  }
  /* ichki a'zolar */
  const lung = (s) => sdf((x, y, z) => ell(x, y, z, [s * 0.62, -0.06, -0.42], [0.24, 0.17, 0.52]) + 0.012 * Math.sin(x * 34) * Math.sin(y * 30) * Math.sin(z * 34), [s * 0.62 - 0.3, -0.3, -1], [s * 0.62 + 0.3, 0.2, 0.2], 60);
  for (const s of [-1, 1]) c.add('opka', new THREE.Mesh(cavity(lung(s)), T(0xc98a86, { v: 0.3, vein: 0.6, vf: 7, cav: 0.7, b: 0.03 }, { r: 0.35 })));
  const liver = sdf((x, y, z) => {
    const w = 0.02 * Math.sin(x * 9 + z * 5);
    const a = ell(x, y, z, [-0.42, 0.27, -0.28], [0.4, 0.13, 0.52]), b2 = ell(x, y, z, [0.36, 0.28, -0.46], [0.34, 0.12, 0.38]), d = ell(x, y, z, [0.5, 0.2, -0.08], [0.3, 0.11, 0.36]);
    return Math.min(smin(a, b2, 0.05), d) + w;
  }, [-0.95, 0, -1.0], [0.95, 0.5, 0.4], 110);
  c.add('jigar', new THREE.Mesh(cavity(liver), T(0x54241a, { v: 0.35, f: 6, spot: 0.25, sc: 0x1c0a08, b: 0.02 }, { r: 0.28, cc: 0.9 })));
  c.add('ot', mesh(blob(0.115, 26, 0.008, 5, 2), T(0x2f6b3a, { v: 0.25 }, { r: 0.15, cc: 1 }), V(-0.02, 0.3, -0.06)));
  const heart = new THREE.Group();
  heart.add(mesh(sdf((x, y, z) => smin(ell(x, y, z, [0, 0, 0.02], [0.2, 0.15, 0.17]), ell(x, y, z, [0.02, 0, 0.19], [0.1, 0.09, 0.12]), 0.14), [-0.3, -0.25, -0.25], [0.3, 0.25, 0.4], 44), T(0xa8483c, { v: 0.25, vein: 0.35, vf: 7 }, { r: 0.25, cc: 0.9 })));
  const atr = T(0x4a0d12, { v: 0.3 }, { r: 0.22, cc: 0.95 });
  heart.add(mesh(blob(0.14, 24, 0.012, 6, 1), atr, V(-0.11, -0.03, -0.15), null, [1.1, 0.85, 0.9]), mesh(blob(0.12, 24, 0.012, 6, 5), atr, V(0.12, -0.03, -0.15), null, [1.05, 0.85, 0.9]));
  const art = T(0xc9796c, { v: 0.2 });
  heart.add(mesh(loft(P(-0.06, 0.1, 0.02, -0.02, 0.15, -0.14, 0, 0.12, -0.28), [0.06, 0.055, 0.05], 24, 14), art));
  for (const s of [-1, 1]) heart.add(mesh(loft(P(0, 0.12, -0.26, s * 0.12, 0.12, -0.4, s * 0.34, 0.03, -0.46, s * 0.5, -0.1, -0.32), [0.042, 0.036, 0.03], 30, 10), art));
  heart.position.set(0, 0.27, -0.98); c.add('yurak', heart);
  let beat = 0; c.ticks.push((t, dt) => { beat += dt; const k = Math.max(0, Math.sin(beat * 5)) ** 4; heart.children[0].scale.set(1 - 0.09 * k, 1 - 0.06 * k, 1 - 0.09 * k); heart.children[1].scale.set(0.98 + 0.12 * k, 0.8 + 0.08 * k, 0.85 + 0.08 * k); });
  const gut = T(0xcf9d8c, { v: 0.25, vein: 0.7, vf: 5, vc: 0x8d1d22, cav: 0.7 }, { r: 0.28, cc: 0.85 });
  c.add('oshqozon', new THREE.Mesh(cavity(loft(P(0.12, -0.05, -0.95, 0.34, 0.0, -0.55, 0.62, 0.08, 0.0, 0.6, 0.12, 0.42, 0.32, 0.13, 0.62, 0.12, 0.13, 0.56), [0.07, 0.11, 0.21, 0.2, 0.13, 0.065], 80, 26)), T(0xd9a998, { v: 0.25, vein: 0.6, vf: 4, vc: 0x9a2a2c }, { r: 0.28, cc: 0.85 })));
  const ip = P(0.12, 0.13, 0.56, -0.12, 0.16, 0.3, -0.42, 0.14, 0.42, -0.5, 0.15, 0.72, -0.2, 0.2, 0.66, 0.1, 0.2, 0.76, 0.42, 0.18, 0.8, 0.5, 0.16, 1.0, 0.2, 0.22, 0.98, -0.1, 0.2, 0.9, -0.42, 0.17, 0.95, -0.38, 0.14, 1.18, -0.1, 0.18, 1.14, 0.12, 0.08, 1.15);
  c.add('ingichka', new THREE.Mesh(cavity(loft(ip, 0.072, 260, 14, { mod: (t) => 1 + 0.07 * Math.sin(t * 190) })), gut));
  c.add('yogon', new THREE.Mesh(cavity(loft(P(0.12, 0.08, 1.15, 0.05, 0.02, 1.32, 0, -0.02, 1.6), [0.1, 0.17, 0.1], 40, 20)), T(0x7a5f50, { v: 0.3, vein: 0.5, vf: 5 })));
  c.add('meda_osti', new THREE.Mesh(sdf((x, y, z) => cap(x, y, z, [0.34, 0.1, 0.2], [0.0, 0.1, 0.42], 0.05, 0.035) + 0.022 * Math.sin(x * 40) * Math.sin(z * 37), [-0.15, -0.05, 0.05], [0.5, 0.25, 0.6], 46), T(0xe3c08d, { v: 0.2 })));
  c.add('taloq', mesh(blob(0.09, 22, 0.006, 6, 4), T(0x4b0c16, { v: 0.25 }, { r: 0.2, cc: 0.9 }), V(0.16, 0.05, 0.72)));
  const fat = T(0xe59a1f, { v: 0.2 }, { r: 0.3, cc: 0.7 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.3, L = rr(0.42, 0.66); c.add('yog', new THREE.Mesh(loft([V(s * 0.16, -0.06, 0.3), V(s * (0.2 + Math.cos(a) * L * 0.5), rr(-0.04, 0.05), 0.35 + Math.sin(a) * L * 0.5 + 0.1), V(s * (0.22 + Math.cos(a) * L), rr(-0.02, 0.1), 0.35 + Math.sin(a) * L + 0.16)], [0.025, 0.05, 0.045, 0.03], 26, 10, { cap: 0.08 }), fat)); }
  for (const s of [-1, 1]) {
    c.add('buyrak', new THREE.Mesh(cavity(sdf((x, y, z) => ell(x, y, z, [s * 0.19, -0.2, 0.75], [0.12, 0.07, 0.48]) + 0.008 * Math.sin(z * 30), [s * 0.19 - 0.18, -0.35, 0.2], [s * 0.19 + 0.18, -0.05, 1.3], 56)), T(0x6a1a17, { v: 0.35, vein: 0.3, vf: 8, vc: 0x2a0508 }, { r: 0.25, cc: 0.9 })));
    c.add('buyrak', new THREE.Mesh(tubeG(P(s * 0.19, -0.12, 0.5, s * 0.2, -0.12, 0.8, s * 0.21, -0.12, 1.1), 0.018, 24, 8), T(0xe2a53a)));
  }
  c.add('qovuq', mesh(sdf((x, y, z) => smin(ell(x, y, z, [-0.13, 0, 0], [0.17, 0.09, 0.17]), ell(x, y, z, [0.13, 0, 0], [0.17, 0.09, 0.17]), 0.06), [-0.35, -0.15, -0.22], [0.35, 0.15, 0.22], 40), T(0xe4cdbd, { vein: 0.5, vf: 5 }, { op: 0.62, r: 0.1, cc: 1 }), V(0, 0.2, 1.36)));
  const vx = new THREE.Group(), bone = T(0xddd2b8, { v: 0.2 }, { r: 0.55, cc: 0.2 });
  for (let i = 0; i < 9; i++) { vx.add(mesh(blob(0.085, 14, 0.01, 6, i), bone, V(0, -0.33, -0.95 + i * 0.24), null, [1.1, 0.8, 1.2])); vx.add(rod(V(-0.27, -0.36, -0.95 + i * 0.24), V(0.27, -0.36, -0.95 + i * 0.24), 0.028, bone)); }
  c.add('umurtqa', vx);
  c.root.add(tray(7.4, 9.6, -0.66)); c.root.children.at(-1).position.z = 1.0;
  for (const [x, z] of [[1.83, -1.75], [-1.83, -1.75], [1.7, 4.3], [-1.7, 4.3]]) c.root.add(pin(V(x, -0.55, z), [0, 0, x > 0 ? -0.35 : 0.35]));
  c.layers = [{ name: 'Qorin terisi', parts: ['qorin_teri'], mode: 'hide' }, { name: 'Qorin muskuli', parts: ['qorin_muskul'], mode: 'hide' }, { name: 'Jigar va yurak', parts: ['jigar', 'ot', 'yurak'], mode: 'hide' }, { name: "Hazm a'zolari", parts: ['oshqozon', 'ingichka', 'yogon', 'meda_osti', 'taloq', 'qovuq'], mode: 'hide' }];
};

/* ---------- suyakli baliq (olabug'a) ---------- */
B.baliq = c => {
  c.cam = { pos: [0.9, 0.9, 7.6], target: [0.25, 0, 0], min: 2, max: 20 };
  const H = x => { const t = (x + 3) / 5.4; return t <= 0 ? 0 : t >= 1.02 ? 0.2 : 0.2 * t + 2.0 * Math.pow(t, 0.62) * Math.pow(Math.max(0, 1.03 - t), 0.85); };
  const W = x => { const t = (x + 3) / 5.4; return t <= 0 ? 0 : 0.05 + 1.02 * Math.pow(Math.max(t, 0), 0.6) * Math.pow(Math.max(0, 1.06 - t), 1.05); };
  const arch = x => 0.1 * Math.sin((x + 3) / 5.4 * Math.PI);
  const body = (x, y, z) => { if (x < -2.99) return Math.hypot(x + 2.97, y + 0.02, z); if (x > 2.62) return x - 2.6; const h = Math.max(H(x), 0.02), w = Math.max(W(x), 0.02); const yy = (y - arch(x)) / h, zz = z / w, k = Math.hypot(yy, zz); return (k - 1) * Math.min(h, w) * 0.85; };
  const cavB = (x, y, z) => smin(ell(x, y, z, [0.1, -0.05, 0], [1.28, 0.56, 0.36]), ell(x, y, z, [-1.35, -0.12, 0.1], [0.5, 0.5, 0.36]), 0.1);
  const win = (x, y) => smin(Math.hypot((x - 0.1) / 1.3, (y + 0.06) / 0.52) - 1, Math.hypot((x + 1.36) / 0.48, (y + 0.1) / 0.52) - 1, 0.1);
  const cut = (x, y, z) => smax(body(x, y, z), -Math.min(cavB(x, y, z), Math.max(win(x, y) * 0.5, 0.02 - z)), 0.025);
  const side = col(0x9a8a3c), top = col(0x3c4420), bel = col(0xe6dcc0), bar = col(0x23280f), flesh = col(0xe3b9a6), silver = col(0xcfc7c2);
  const paintF = (x, y, z) => {
    const s = body(x, y, z);
    if (s < -0.06) return cavB(x, y, z) < 0.04 ? silver : flesh;
    const v = (y - arch(x)) / Math.max(0.1, H(x));
    let k = v > 0 ? mixc(side, top, v * 1.35) : mixc(side, bel, -v * 1.7);
    const bars = Math.max(0, Math.sin((x + 0.55) * 4.4)) ** 3 * (v > -0.45 ? 1 : 0) * Math.min(1, 1.2 - Math.abs(v)) * (x > -1.5 && x < 2.3 ? 1 : 0);
    return mixc(k, bar, bars * 0.75);
  };
  const skM = T(0xffffff, { v: 0.12, f: 6, bf: 14, b: 0.03, scale: 8.5, cav: 0.2 }, { vcol: true, r: 0.3, cc: 0.9, ccr: 0.18 });
  c.add('teri', new THREE.Mesh(sdf(cut, [-3.1, -1.1, -0.66], [2.75, 1.25, 0.66], 170, paintF), skM));
  // olib qo'yiladigan yon devor va jabra qopqog'i
  const lid = (inR, seg, off) => {
    const pos = [], ind = [], R = 22, A = 64;
    for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2, [cx, cy, rx, ry] = inR, r = i / R, x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r, h = H(x), w = W(x), q = 1 - ((y - arch(x)) / h) ** 2; pos.push(x, y, w * Math.sqrt(Math.max(0, q)) + off * (1 - r * 0.6)); if (i < R && j < A) { const k = i * (A + 1) + j; ind.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return paint(g, (x, y) => paintF(x, y, W(x) * Math.sqrt(Math.max(0, 1 - ((y - arch(x)) / H(x)) ** 2))));
  };
  c.opt('yon', { shell: true }); c.opt('qopqoq', { shell: true });
  c.add('yon', new THREE.Mesh(lid([0.1, -0.06, 1.38, 0.58], 0, 0.012), T(0xffffff, { v: 0.12, f: 6, bf: 14, b: 0.03, scale: 8.5 }, { vcol: true, ds: true, r: 0.3, cc: 0.9 })));
  c.add('qopqoq', new THREE.Mesh(lid([-1.36, -0.08, 0.53, 0.6], 0, 0.05), T(0xffffff, { v: 0.3, f: 5, b: 0.02 }, { vcol: true, ds: true, r: 0.25, cc: 0.9 })));
  // suzgichlar: nurli parda
  const yT = x => arch(x) + H(x) * 0.95, yB = x => arch(x) - H(x) * 0.94;
  const fin = (id, base, tip, colr, rays) => {
    const pos = [], ind = [], n = 40, g = new THREE.Group(), m = T(colr, { v: 0.25, f: 4 }, { op: 0.72, ds: true, r: 0.4 }), rm = T(mixc(col(colr), col(0x2a1a08), 0.45).getHex(), {}, { r: 0.4 });
    const C1 = new THREE.CatmullRomCurve3(base), C2 = new THREE.CatmullRomCurve3(tip);
    for (let i = 0; i <= n; i++) { const a = C1.getPoint(i / n), b = C2.getPoint(i / n); b.lerp(a, 0.05 * (i % 2)); for (let j = 0; j <= 6; j++) { const p = a.clone().lerp(b, j / 6); p.z += 0.015 * Math.sin(i * 1.6) * j / 6; pos.push(p.x, p.y, p.z); if (i < n && j < 6) { const q = i * 7 + j; ind.push(q, q + 1, q + 7, q + 1, q + 8, q + 7); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ind); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, m));
    for (let i = 0; i <= rays; i++) g.add(rod(C1.getPoint(i / rays), C2.getPoint(i / rays), 0.011, rm));
    c.add(id, g); return g;
  };
  fin('orqa_suzgich', P(-1.05, yT(-1.05), 0, -0.6, yT(-0.6), 0, -0.1, yT(-0.1), 0, 0.5, yT(0.5), 0), P(-0.95, yT(-1.05) + 0.42, 0, -0.45, yT(-0.6) + 0.62, 0, 0.1, yT(-0.1) + 0.48, 0, 0.66, yT(0.5) + 0.12, 0), 0x5b5a30, 13);
  fin('orqa_suzgich', P(0.65, yT(0.65), 0, 1.1, yT(1.1), 0, 1.65, yT(1.65), 0), P(0.85, yT(0.65) + 0.5, 0, 1.4, yT(1.1) + 0.42, 0, 1.95, yT(1.65) + 0.14, 0), 0x6a6636, 12);
  const tail = fin('dum', P(2.55, 0.2, 0, 2.62, 0.02, 0, 2.55, -0.17, 0), P(3.6, 0.95, 0, 3.22, 0.02, 0, 3.6, -0.9, 0), 0xb4502a, 18);
  fin('anal', P(0.95, yB(0.95), 0, 1.3, yB(1.3), 0, 1.6, yB(1.6), 0), P(1.25, yB(0.95) - 0.5, 0, 1.55, yB(1.3) - 0.4, 0, 1.85, yB(1.6) - 0.2, 0), 0xc9501f, 9);
  for (const s of [1, -1]) { fin('juft', P(-0.72, yB(-0.72) + 0.05, s * 0.18, -0.62, yB(-0.62) + 0.03, s * 0.15, -0.5, yB(-0.5) + 0.02, s * 0.12), P(-0.2, yB(-0.6) - 0.42, s * 0.3, -0.05, yB(-0.6) - 0.36, s * 0.22, 0.1, yB(-0.5) - 0.2, s * 0.14), 0xcf5320, 6); fin('juft', P(-0.86, -0.2, s * 0.52, -0.86, -0.32, s * 0.52, -0.84, -0.44, s * 0.5), P(-0.05, -0.05, s * 0.78, 0.02, -0.36, s * 0.8, -0.1, -0.6, s * 0.74), 0xc77a3a, 9); }
  for (const s of [1, -1]) {
    c.add('koz', mesh(new THREE.SphereGeometry(0.15, 28, 20), M(0xc9a23a, { r: 0.1, cc: 1 }), V(-2.2, 0.24, s * 0.3), null, [1, 1, 0.55]));
    c.add('koz', mesh(new THREE.SphereGeometry(0.09, 20, 16), M(0x040404, { r: 0.04, cc: 1 }), V(-2.2, 0.24, s * 0.345), null, [1, 1, 0.6]));
    c.add('yonchiziq', many(new THREE.SphereGeometry(0.018, 8, 6), M(0x2b2a14, { r: 0.4 }), Array.from({ length: 44 }, (_, i) => i).filter(i => s < 0 || win(-0.95 + i * 0.077, arch(-0.95 + i * 0.077) + 0.2) > 0.04).map(i => { const x = -0.95 + i * 0.077, y = arch(x) + 0.22 * Math.max(0.15, H(x)) * 1.6 * (1 - i / 60), q = 1 - ((y - arch(x)) / H(x)) ** 2; return { p: V(x, y, s * (W(x) * Math.sqrt(Math.max(0, q)) + 0.012)) }; })));
  }
  c.add('ogiz', new THREE.Mesh(tubeG(P(-2.93, -0.05, 0, -2.82, -0.13, 0.12, -2.58, -0.2, 0.2), 0.022, 20, 8), M(0x3a2a18, { r: 0.4 })));
  /* ichki a'zolar (chap yon ochilgan) */
  const gm = T(0x7d0f14, { v: 0.5, f: 9, b: 0.03 }, { r: 0.35, cc: 0.7 }), bony = T(0xe9dcc4, {}, { r: 0.5 });
  for (let k = 0; k < 4; k++) {
    const x0 = -1.62 + k * 0.17, z = 0.3 - k * 0.055, arc = new THREE.CatmullRomCurve3(P(x0 + 0.1, 0.32, z, x0 - 0.05, 0.02, z + 0.02, x0 + 0.06, -0.34, z)), l = [];
    c.add('jabra', new THREE.Mesh(new THREE.TubeGeometry(arc, 30, 0.024, 8), bony));
    for (let i = 0; i < 46; i++) { const p = arc.getPoint(i / 45), L = 0.3 * Math.sin(0.35 + i / 45 * 2.5); l.push({ p: p.clone().add(V(L / 2, -0.02, 0)), r: [0, 0, 0.06 * Math.sin(i)], s: [L, 1, 1] }); }
    c.add('jabra', many(new THREE.BoxGeometry(1, 0.011, 0.045), gm, l));
  }
  const hrt = new THREE.Group();
  hrt.add(mesh(blob(0.12, 24, 0.01, 6, 2), T(0x7a1418, { v: 0.3 }, { r: 0.22, cc: 0.9 }), V(0, 0, 0), null, [1, 0.9, 0.9]), mesh(blob(0.115, 24, 0.014, 6, 8), T(0x3d0a10, { v: 0.3 }, { r: 0.22, cc: 0.9 }), V(0.15, 0.06, 0)), mesh(loft(P(-0.08, 0.03, 0, -0.18, 0.06, 0, -0.32, 0.12, 0), [0.075, 0.06, 0.025], 20, 12), T(0xe6cfc0, {})));
  hrt.position.set(-1.05, -0.36, 0.12); c.add('yurak', hrt);
  let bt = 0; c.ticks.push((t, dt) => { bt += dt; const k = Math.max(0, Math.sin(bt * 5)) ** 4; hrt.children[0].scale.set(1 - 0.12 * k, 0.9 - 0.09 * k, 0.9 - 0.09 * k); hrt.children[1].scale.setScalar(0.95 + 0.12 * k); tail.position.z = 0; });
  c.add('jigar', new THREE.Mesh(cavity(sdf((x, y, z) => smin(ell(x, y, z, [-0.55, -0.22, 0.16], [0.36, 0.27, 0.15]), ell(x, y, z, [-0.2, -0.38, 0.17], [0.38, 0.13, 0.12]), 0.1) + 0.015 * Math.sin(x * 13 + y * 9), [-1, -0.6, -0.1], [0.3, 0.2, 0.4], 70)), T(0x8c3a24, { v: 0.35, f: 6, spot: 0.2, sc: 0x4a130c }, { r: 0.28, cc: 0.85 })));
  c.add('ot', mesh(blob(0.085, 22, 0.006, 6, 1), T(0x3f7a35, {}, { r: 0.15, cc: 1 }), V(-0.3, -0.24, 0.3), null, [1.5, 0.85, 0.8]));
  c.add('oshqozon', new THREE.Mesh(cavity(loft(P(-1.05, -0.02, 0.05, -0.6, 0.02, 0.12, -0.05, -0.04, 0.18, 0.42, -0.12, 0.18), [0.09, 0.12, 0.16, 0.05], 60, 22, { cap: 0.05 })), T(0xdaaa98, { v: 0.25, vein: 0.6, vf: 4 })));
  const cg = T(0xe3b9a2, { v: 0.2, vein: 0.3, vf: 6 });
  for (let i = 0; i < 3; i++) c.add('ortiq', new THREE.Mesh(loft(P(0.02, -0.18, 0.24, -0.02 + i * 0.12, -0.26, 0.28, 0.02 + i * 0.17, -0.42 + i * 0.04, 0.22), [0.05, 0.058, 0.045], 26, 12, { cap: 0.12 }), cg));
  c.add('ichak', new THREE.Mesh(cavity(loft(P(0.0, -0.16, 0.2, 0.32, -0.24, 0.2, 0.72, -0.24, 0.17, 0.92, -0.31, 0.13, 0.6, -0.37, 0.15, 0.3, -0.35, 0.16, 0.2, -0.43, 0.1, 0.6, -0.47, 0.06, 1.12, -0.44, 0.0), [0.06, 0.055, 0.055, 0.05, 0.05], 170, 14, { mod: t => 1 + 0.06 * Math.sin(t * 120) })), T(0xc98d78, { v: 0.25, vein: 0.6, vf: 6 })));
  c.add('taloq', mesh(blob(0.09, 20, 0.008, 6, 3), T(0x46070f, {}, { r: 0.2, cc: 0.9 }), V(0.5, -0.16, 0.24), null, [1.9, 0.6, 0.7]));
  c.add('pufak', new THREE.Mesh(sdf((x, y, z) => cap(x, y, z, [-0.62, 0.23, 0.02], [0.98, 0.14, 0], 0.17, 0.1) - 0.02 * Math.sin((x + 0.6) * 2), [-0.95, -0.05, -0.3], [1.25, 0.5, 0.3], 90), T(0xdfe3e4, { v: 0.08, vein: 0.45, vf: 3.5, vc: 0xa03a3a, b: 0.006 }, { r: 0.08, m: 0.25, cc: 1, op: 0.9 })));
  c.add('buyrak', new THREE.Mesh(cavity(loft(P(-0.95, 0.42, 0.02, -0.4, 0.45, 0.03, 0.4, 0.4, 0.02, 1.15, 0.27, 0), [0.075, 0.055, 0.05, 0.035], 70, 14, { mod: (t) => 1 + 0.12 * Math.sin(t * 60) })), T(0x4d0b12, { v: 0.35 }, { r: 0.25, cc: 0.85 })));
  c.add('uvildiriq', many(new THREE.SphereGeometry(0.034, 10, 8), T(0xe3b04b, { v: 0.15 }, { r: 0.18, cc: 1 }), Array.from({ length: 380 }, () => { const u = Math.random(), a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.14 * Math.sin(0.3 + u * 2.5); return { p: V(0.42 + u * 0.75, -0.08 - u * 0.12 + Math.sin(a) * r, 0.06 + Math.cos(a) * r) }; })));
  const sp = new THREE.Group();
  for (let i = 0; i < 26; i++) { const x = -1.35 + i * 0.15; sp.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 10), bony, V(x, 0.56 - 0.0225 * i * (i > 8 ? 1 : 0.55), 0), [0, 0, Math.PI / 2])); }
  c.add('umurtqa', sp);
  c.root.add(shadowDisc(3.2, -1.7));
  c.layers = [{ name: "Jabra qopqog'i", parts: ['qopqoq'], mode: 'hide' }, { name: 'Yon devor (teri va muskul)', parts: ['yon', 'juft'], mode: 'hide' }, { name: 'Jigar va ichaklar', parts: ['jigar', 'ot', 'oshqozon', 'ortiq', 'ichak', 'taloq'], mode: 'hide' }];
};

/* ---------- yomg'ir chuvalchangi ---------- */
B.chuvalchang = c => {
  c.cam = { pos: [0.1, 9.2, 6.6], target: [0.1, 0, 0.9], min: 1.6, max: 18 };
  const SEG = 0.19, X = n => -4.2 + n * SEG, up = V(0, 1, 0);
  const front = P(X(0), 0, 0, X(10), 0, 0, X(20), 0, 0, X(30), 0, 0, X(41), 0, 0);
  const R = n => (n < 3 ? 0.2 + 0.08 * n : 0.47) * (n >= 32 && n < 37.2 ? 1.13 : 1);
  const mod = L => (t) => { const n = t * L; return 1 - 0.07 * Math.pow(Math.abs(Math.cos(n * Math.PI)), 6); };
  const sk = { v: 0.2, f: 5, b: 0.025, bf: 14, cav: 0.55 }, so = { r: 0.24, cc: 0.95, ccr: 0.18, ds: true };
  const dorsal = col(0x7c3b38), ventr = col(0xc58878), clit = col(0xc47a56);
  const colF = (x, y, z) => { let k = mixc(ventr, dorsal, y * 1.6 + 0.55); const n = (x + 4.2) / SEG; if (n > 32 && n < 37.2 && Math.abs(z) < 0.7) k = mixc(k, clit, 0.8); return k; };
  const wall = (a0, a1) => paint(loft(front, t => R(t * 41), 410, 36, { up, a0, a1, mod: mod(41), cap: 0.018 }), colF);
  c.opt('teri', { shell: true });
  c.add('teri', new THREE.Mesh(cavity(wall(-1.32, 1.32), 4), T(0xffffff, sk, { ...so, vcol: true })));
  c.add('devor', new THREE.Mesh(cavity(wall(1.32, Math.PI * 2 - 1.32), 4), T(0xffffff, sk, { ...so, vcol: true })));
  const back = [V(X(41), 0, 0), V(4.55, 0, 0.35), V(4.7, 0, 1.5), V(3.6, 0, 2.3), V(1.6, 0, 1.75), V(-0.4, 0, 2.1), V(-2.2, 0, 2.7), V(-3.8, 0, 2.2)];
  c.add('devor', new THREE.Mesh(cavity(paint(loft(back, t => 0.47 - 0.13 * t ** 3, 900, 26, { up, mod: mod(76), cap: 0.03 }), colF), 4), T(0xffffff, sk, { ...so, vcol: true })));
  c.add('belbog', new THREE.Mesh(loft(P(X(32), 0, 0, X(34.6), 0, 0, X(37.2), 0, 0), t => 0.555 * (1 - 0.1 * Math.abs(2 * t - 1) ** 6), 50, 36, { up, a0: 1.32, a1: Math.PI * 2 - 1.32 }), T(0xc98563, { v: 0.15, b: 0.01 }, so)));
  c.add('ogiz', mesh(blob(0.16, 20, 0.01, 5, 2), T(0xb87062, sk, so), V(X(0) - 0.02, 0.05, 0), null, [1.1, 0.8, 0.9]));
  const setae = []; for (let n = 2; n < 41; n++) for (const [a, s] of [[2.0, 1], [2.15, 1], [2.75, 1], [2.9, 1], [2.0, -1], [2.15, -1], [2.75, -1], [2.9, -1]]) setae.push({ p: V(X(n + 0.5), Math.cos(a) * R(n) * 1.02, s * Math.sin(a) * R(n) * 1.02), d: V(0.25, Math.cos(a), s * Math.sin(a)) });
  c.add('tukcha', many(new THREE.ConeGeometry(0.008, 0.09, 5), M(0x2b1a10, { r: 0.4 }), setae));
  const septa = new THREE.Group(), sm = T(0xe6c9b8, { v: 0.1 }, { op: 0.4, ds: true });
  for (let n = 4; n < 41; n++) septa.add(mesh(new THREE.RingGeometry(0.2, 0.42, 26, 1, Math.PI + 0.12, Math.PI - 0.24), sm, V(X(n), 0, 0), [0, Math.PI / 2, 0]));
  c.add('tosiq', septa);
  const tubeN = (a, b, r, o) => loft([V(X(a), 0.02, 0), V(X((a + b) / 2), 0.03, 0), V(X(b), 0.02, 0)], r, Math.round((b - a) * 14), 24, o);
  c.add('halqum', new THREE.Mesh(cavity(tubeN(1, 6, [0.08, 0.17, 0.25, 0.24, 0.1])), T(0xd3a08c, { v: 0.35, fib: 0, vein: 0.3, vf: 6, b: 0.03 })));
  c.add('qizilongach', new THREE.Mesh(tubeN(5.6, 14.4, [0.09, 0.075, 0.08, 0.1]), T(0xd9b197, { v: 0.2 })));
  c.add('jigildon', new THREE.Mesh(tubeN(14, 16.6, [0.09, 0.27, 0.27, 0.12]), T(0xc3a083, { v: 0.3, vein: 0.5, vf: 5 }, { r: 0.25, cc: 0.9 })));
  c.add('oshqozon', new THREE.Mesh(cavity(tubeN(16.4, 19.2, [0.13, 0.27, 0.28, 0.13], { mod: (t, a) => 1 + 0.02 * Math.sin(a * 16) })), T(0xe2c4a4, { v: 0.2, b: 0.02 }, { r: 0.35 })));
  c.add('ichak', new THREE.Mesh(cavity(tubeN(19, 41, [0.14, 0.27, 0.28, 0.28, 0.27], { mod: t => 1 - 0.16 * Math.abs(Math.cos(t * 22 * Math.PI)) ** 3 })), T(0x8a7040, { v: 0.4, spot: 0.5, sc: 0x4a3a1c, vein: 0.4, vf: 6 })));
  const bl = T(0x7d0c14, { v: 0.2 }, { r: 0.18, cc: 1 });
  const hearts = [];
  for (let n = 7; n <= 11; n++) for (const s of [1, -1]) { const h = new THREE.Mesh(loft(P(X(n + 0.3), 0.27, 0.02 * s, X(n + 0.3), 0.18, s * 0.22, X(n + 0.3), -0.05, s * 0.25, X(n + 0.3), -0.2, s * 0.04), [0.03, 0.055, 0.06, 0.03], 30, 12, { mod: t => 1 + 0.14 * Math.sin(t * 24) }), bl); c.add('yuraklar', h); hearts.push(h); }
  c.add('orqa_tomir', new THREE.Mesh(loft(P(X(3), 0.26, 0, X(12), 0.28, 0.01, X(17), 0.34, 0, X(28), 0.33, 0.01, X(41), 0.33, 0), 0.028, 160, 10), bl));
  c.add('qorin_tomir', new THREE.Mesh(loft(P(X(5), -0.22, 0, X(17), -0.27, 0, X(41), -0.3, 0), 0.022, 120, 8), bl));
  let bt = 0; c.ticks.push((t, dt) => { bt += dt; hearts.forEach((h, i) => { const k = 1 + 0.12 * Math.sin(bt * 3 - (i >> 1) * 0.7); h.scale.set(1, 1, k); }); });
  const cream = T(0xeee3cc, { v: 0.12, b: 0.015 }, { r: 0.35 });
  for (const s of [1, -1]) for (const [n, r] of [[9.4, 0.13], [10.9, 0.15], [12.3, 0.19]]) c.add('urug', mesh(blob(r, 22, r * 0.12, 5, n), cream, V(X(n + 0.3), 0.06, s * 0.31), null, [1.15, 1, 0.75]));
  c.add('nerv', new THREE.Mesh(loft(P(X(3.4), -0.3, 0, X(20), -0.36, 0, X(41), -0.37, 0), t => 0.022 * (1 + 0.7 * Math.abs(Math.sin(t * 38 * Math.PI / 2))), 420, 8), T(0xf1ead9, {})));
  for (const s of [1, -1]) { c.add('nerv', mesh(blob(0.06, 14, 0.004, 6, 1), T(0xf4ecdb, {}), V(X(3.2), 0.2, s * 0.055))); c.add('nerv', new THREE.Mesh(tubeG(P(X(3.2), 0.18, s * 0.1, X(3.3), 0, s * 0.25, X(3.5), -0.3, s * 0.02), 0.014, 20, 6), T(0xf4ecdb, {}))); }
  const nef = T(0xe8d2bb, {}, { r: 0.3 });
  for (let n = 20; n < 41; n++) for (const s of [1, -1]) c.add('nefridiy', new THREE.Mesh(tubeG(P(X(n + 0.15), -0.2, s * 0.3, X(n + 0.4), -0.05, s * 0.36, X(n + 0.6), -0.16, s * 0.33, X(n + 0.4), -0.25, s * 0.31, X(n + 0.7), -0.28, s * 0.27), 0.015, 26, 6), nef));
  c.root.add(tray(11.4, 5.6, -0.5)); c.root.children.at(-1).position.z = 1.1;
  c.layers = [{ name: 'Orqa teri-muskul devori', parts: ['teri'], mode: 'hide' }, { name: 'Ichak va orqa tomir', parts: ['ichak', 'jigildon', 'oshqozon', 'orqa_tomir'], mode: 'hide' }];
};

/* ---------- suvarak (hasharot) ---------- */
B.suvarak = c => {
  c.cam = { pos: [-2.4, 7.2, 5.6], target: [0, 0, 0], min: 2, max: 20 };
  const chit = (h, o = {}) => T(h, { v: 0.3, f: 4, b: 0.012, bf: 20, ...o }, { r: 0.22, cc: 1, ccr: 0.14, ds: true });
  // tana: x bo'ylab (bosh -x tomonda)
  const sternum = sdf((x, y, z) => smax(smin(ell(x, y, z, [0.95, 0, 0], [1.95, 0.42, 0.86]), ell(x, y, z, [-1.05, 0, 0], [0.75, 0.4, 0.72]), 0.25), -smin(ell(x, y, z, [0.95, 0.12, 0], [1.86, 0.44, 0.78]), ell(x, y, z, [-1.05, 0.12, 0], [0.66, 0.42, 0.64]), 0.25), 0.02) + (Math.abs(x) < 9 ? 0.012 * Math.cos(x * 16) : 0), [-1.95, -0.6, -1], [3.05, 0.6, 1], 120);
  const lower = (g) => { const p = g.attributes.position, ix = [...g.index.array], k = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) < 0.1) k.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(k); return g; };
  c.add('qorin', new THREE.Mesh(cavity(lower(sternum)), chit(0x7a3d1a)));
  for (let i = 0; i < 10; i++) { // orqa tergitlar
    const x = -0.75 + i * 0.36, u = (x - 0.95) / 1.98, w = 0.88 * Math.sqrt(Math.max(0.06, 1 - u * u));
    c.add('tergit', mesh(new THREE.CylinderGeometry(1, 0.95, 0.42, 40, 1, true, 0.1, Math.PI - 0.2), chit(i % 2 ? 0x6b3114 : 0x74381a), V(x, 0.06, 0), [0, 0, -Math.PI / 2], [w * 0.44, 1, w]));
  }
  const wing = (s, over) => { const pos = [], ind = [], n = 44, k = 18; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const t = i / n, v = j / k, x = -1.0 + t * 4.35, w = 0.86 * Math.sin(Math.min(1, t * 1.5 + 0.28) * Math.PI / 2) * Math.sqrt(1 - Math.pow(Math.max(0, t - 0.55) / 0.46, 2.6) * 0.95), z = s * (w * v * 1.12 - 0.22 * (1 - v)); pos.push(x, 0.52 + over - 0.4 * v * v - 0.04 * t + 0.012 * Math.sin(j * 2.6), z); if (i < n && j < k) { const q = i * (k + 1) + j; s > 0 ? ind.push(q, q + 1, q + k + 1, q + 1, q + k + 2, q + k + 1) : ind.push(q, q + k + 1, q + 1, q + 1, q + k + 1, q + k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g; };
  const wm = T(0x8a4418, { v: 0.25, vein: 0.75, vf: 3.4, vc: 0x3a1808, b: 0.02 }, { op: 0.94, r: 0.2, cc: 1, ds: true });
  c.opt('qanot', { shell: true });
  c.add('qanot', new THREE.Mesh(wing(1, 0.03), wm)); c.add('qanot', new THREE.Mesh(wing(-1, 0), wm));
  const pro = sdf((x, y, z) => smax(ell(x, y, z, [-1.45, 0.1, 0], [0.68, 0.46, 0.92]), -ell(x, y, z, [-1.42, -0.02, 0], [0.7, 0.44, 0.9]), 0.02), [-2.25, 0.0, -1], [-0.7, 0.65, 1], 80, (x, y, z) => { const e = Math.hypot((x + 1.45) / 0.68, z / 0.92); return e > 0.72 && e < 0.97 ? col(0xc99a55) : col(0x54240e); });
  c.add('kokrak', new THREE.Mesh(pro, T(0xffffff, { v: 0.25, b: 0.01 }, { vcol: true, r: 0.2, cc: 1 })));
  c.add('bosh', mesh(sdf((x, y, z) => smin(ell(x, y, z, [0, 0, 0], [0.26, 0.42, 0.36]), ell(x, y, z, [-0.06, -0.38, 0], [0.16, 0.22, 0.2]), 0.12), [-0.4, -0.7, -0.45], [0.35, 0.5, 0.45], 50), chit(0x5a260e), V(-2.08, -0.06, 0), [0, 0, -0.25]));
  for (const s of [1, -1]) {
    c.add('koz', mesh(new THREE.SphereGeometry(0.17, 28, 20), T(0x0c0808, { v: 0.1, bf: 60, b: 0.03 }, { r: 0.12, cc: 1 }), V(-2.12, 0.12, s * 0.27), null, [0.75, 1.15, 0.7]));
    c.add('moylov', new THREE.Mesh(loft(P(-2.28, 0.02, s * 0.2, -2.9, 0.5, s * 0.7, -3.7, 0.55, s * 1.4, -4.7, 0.2, s * 1.7), [0.035, 0.022, 0.014, 0.008], 260, 8, { mod: t => 1 + 0.22 * Math.sin(t * 520) }), chit(0x6b3215)));
    c.add('serka', new THREE.Mesh(loft(P(2.75, 0.02, s * 0.25, 3.05, 0.06, s * 0.45, 3.35, 0.1, s * 0.62), [0.07, 0.06, 0.02], 60, 10, { mod: t => 1 + 0.12 * Math.sin(t * 90) }), chit(0x4c1f0c)));
    [[-1.35, -1.9, 1.5], [-0.75, -0.2, 1.95], [-0.15, 1.9, 2.05]].forEach(([x, tx, tz], i) => { // yuradigan oyoqlar
      const k = 1 + i * 0.18, a = V(x, -0.22, s * 0.42), kn = V(x + (tx - x) * 0.45, 0.28, s * (0.42 + 0.72 * k)), f = V(tx, -0.62, s * tz), e = f.clone().add(V((tx - x) * 0.28 + (i === 0 ? -0.1 : 0.12), -0.05, s * 0.28)), lm = chit(0x743715);
      c.add('oyoq', new THREE.Mesh(loft([a, a.clone().lerp(kn, 0.5).add(V(0, 0.04, 0)), kn], [0.1, 0.13, 0.05], 26, 12), lm)); c.add('oyoq', new THREE.Mesh(loft([kn, kn.clone().lerp(f, 0.5), f], [0.055, 0.05, 0.03], 26, 10), lm)); c.add('oyoq', new THREE.Mesh(loft([f, f.clone().lerp(e, 0.5), e], [0.028, 0.026, 0.018], 40, 8, { mod: t => 1 + 0.25 * Math.sin(t * 32) }), lm));
      const sp = []; for (let q = 0; q < 12; q++) { const p = kn.clone().lerp(f, 0.12 + q * 0.075); sp.push({ p, d: V(q % 2 ? 0.6 : -0.6, 0.15, s * 0.5) }); } c.add('oyoq', many(new THREE.ConeGeometry(0.012, 0.2, 5).translate(0, 0.09, 0), lm, sp));
    });
  }
  /* ichki a'zolar */
  c.opt('yog', {});
  const fat = []; for (let i = 0; i < 260; i++) { const x = rr(-0.8, 2.6), u = (x - 0.95) / 1.9, w = 0.72 * Math.sqrt(Math.max(0.05, 1 - u * u)), a = rr(0, 6.28); fat.push({ p: V(x, 0.14 + rr(-0.03, 0.08), Math.cos(a) * w * Math.sqrt(rr(0.25, 1))), s: [rr(0.7, 1.7), rr(0.5, 0.9), rr(0.7, 1.4)], r: [0, rr(0, 3), 0] }); }
  c.add('yog', many(blob(0.075, 10, 0.012, 9, 2), T(0xf2ead6, { v: 0.1 }, { r: 0.4 }), fat));
  const g1 = { r: 0.28, cc: 0.85 };
  c.add('sulak', many(new THREE.SphereGeometry(0.036, 8, 6), T(0xf0e3cf, {}, g1), Array.from({ length: 120 }, (_, i) => ({ p: V(rr(-1.5, -0.6), rr(-0.12, 0.05), (i % 2 ? 1 : -1) * rr(0.3, 0.5)) }))));
  c.add('jigildon', new THREE.Mesh(cavity(loft(P(-1.95, 0.0, 0, -1.4, 0.0, 0, -0.6, 0.02, 0, 0.15, 0.02, 0, 0.42, 0.02, 0), [0.06, 0.1, 0.27, 0.32, 0.1], 100, 26, { mod: (t, a) => 1 + 0.02 * Math.sin(a * 11 + t * 20) })), T(0xb98a5c, { v: 0.35, vein: 0.35, vf: 4, vc: 0xe8e2d4 }, g1)));
  c.add('chaynov', mesh(sdf((x, y, z) => ell(x, y, z, [0, 0, 0], [0.17, 0.16, 0.16]) + 0.012 * Math.cos(Math.atan2(y, z) * 6), [-0.25, -0.22, -0.22], [0.25, 0.22, 0.22], 40), T(0xd8a679, { v: 0.2 }, g1), V(0.52, 0.02, 0)));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; c.add('osimta', new THREE.Mesh(loft([V(0.7, 0.02, 0), V(0.66, 0.02 + Math.sin(a) * 0.17, Math.cos(a) * 0.2), V(0.42, 0.02 + Math.sin(a) * 0.23, Math.cos(a) * 0.3)], [0.035, 0.045, 0.035], 22, 10, { cap: 0.1 }), T(0xe6cfa8, {}, g1))); }
  c.add('orta_ichak', new THREE.Mesh(cavity(loft(P(0.66, 0.02, 0, 0.95, 0.04, 0.2, 1.3, 0.05, 0.3, 1.45, 0.03, 0.02, 1.2, 0.0, -0.25, 1.4, 0.0, -0.42, 1.68, 0.0, -0.2), 0.095, 120, 16)), T(0xd9b58c, { v: 0.25, vein: 0.3, vf: 5 }, g1)));
  const mal = T(0xe0b62a, { v: 0.1 }, { r: 0.3, cc: 0.7 });
  for (let i = 0; i < 46; i++) { const a = rr(0, 6.28), p0 = V(1.7, 0, -0.18), pts = [p0]; for (let k = 1; k < 6; k++) pts.push(V(1.7 + Math.cos(a) * k * 0.13 + rr(-0.09, 0.09), 0.04 + rr(-0.06, 0.16), -0.12 + Math.sin(a) * k * 0.105 + rr(-0.09, 0.09))); c.add('malpigi', new THREE.Mesh(tubeG(pts, 0.0085, 26, 5), mal)); }
  c.add('keyingi_ichak', new THREE.Mesh(cavity(loft(P(1.7, 0, -0.18, 1.95, 0.02, 0.1, 2.2, 0.02, 0.22, 2.38, 0.02, 0.02, 2.55, 0, 0, 2.82, 0, 0), [0.08, 0.11, 0.13, 0.1, 0.13, 0.06], 90, 18, { mod: (t, a) => 1 + (t > 0.72 ? 0.07 * Math.sin(a * 6) : 0) })), T(0x8b6238, { v: 0.35 }, g1)));
  const hm = T(0xeadfcb, { v: 0.12 }, { op: 0.88, r: 0.2, cc: 1 });
  const hrt = new THREE.Mesh(loft(P(-1.3, 0.31, 0, 0.4, 0.33, 0, 2.6, 0.25, 0), 0.05, 260, 14, { mod: t => 0.7 + 0.5 * Math.abs(Math.sin(t * 13 * Math.PI)) }), hm);
  c.add('yurak', hrt); let bt = 0; c.ticks.push((t, dt) => { bt += dt; hrt.scale.z = 1 + 0.18 * Math.sin(bt * 6); });
  const tr = M(0xe5edf2, { r: 0.15, m: 0.75 });
  for (const s of [1, -1]) { c.add('traxeya', new THREE.Mesh(tubeG(P(-1.4, -0.1, s * 0.42, 0, -0.12, s * 0.6, 1.2, -0.12, s * 0.62, 2.5, -0.08, s * 0.3), 0.022, 80, 7), tr)); for (let i = 0; i < 10; i++) { const x = -0.6 + i * 0.32, w = 0.6 * Math.sqrt(Math.max(0.1, 1 - ((x - 0.95) / 2) ** 2)); c.add('traxeya', new THREE.Mesh(tubeG(P(x, -0.12, s * w, x + 0.06, 0.05, s * w * 0.7, x + 0.14, 0.12, s * w * 0.3), 0.011, 18, 5), tr)); } }
  const nm = T(0xf5efdf, {}); c.add('nerv', new THREE.Mesh(tubeG(P(-1.9, -0.2, 0, -0.5, -0.3, 0, 2.3, -0.3, 0), 0.02, 60, 7), nm)); for (const x of [-1.5, -0.95, -0.4, 0.2, 0.6, 1.0, 1.4, 1.8, 2.25]) c.add('nerv', mesh(blob(0.055, 12, 0, 1, 1), nm, V(x, x < -1.2 ? -0.24 : -0.3, 0), null, [1.2, 0.7, 1]));
  c.root.add(shadowDisc(4, -0.7));
  c.layers = [{ name: 'Qanotlar', parts: ['qanot'], mode: 'hide' }, { name: 'Orqa xitin (tergitlar)', parts: ['tergit', 'kokrak'], mode: 'hide' }, { name: 'Yurak va yog‘ tanasi', parts: ['yog', 'yurak'], mode: 'hide' }, { name: 'Hazm yo‘li', parts: ['jigildon', 'chaynov', 'osimta', 'orta_ichak', 'malpigi', 'keyingi_ichak', 'sulak'], mode: 'hide' }];
};

/* ---------- yuraklar evolyutsiyasi ---------- */
B.yuraklar = c => {
  c.cam = { pos: [0, 0.3, 12.2], target: [0, 0, 0], min: 3, max: 46, halfW: 6.9 };
  const OX = 0xc21f1f, DE = 0x4b2f86, MX = 0x8a2a5c, wallC = 0x8f3a34;
  const slice = z => z - 0.02;
  const build = (id, x0, s, outer, chambers, extra, sep) => {
    const g = new THREE.Group(), all = (x, y, z) => { let d = 9; for (const h of chambers) d = Math.min(d, h.f(x, y, z)); return d; };
    const wall = sdf((x, y, z) => { let d = smax(smax(outer(x, y, z), -all(x, y, z), 0.03), slice(z), 0.02); if (sep) d = Math.min(d, smax(sep(x, y, z), slice(z), 0.02)); return d; }, [-1.25, -1.5, -0.8], [1.25, 1.35, 0.1], 78);
    g.add(new THREE.Mesh(cavity(wall), T(wallC, { v: 0.3, f: 4, vein: 0.35, vf: 3, b: 0.03 }, { r: 0.35, cc: 0.8 })));
    for (const h of chambers) g.add(new THREE.Mesh(sdf((x, y, z) => { let d = smax(h.f(x, y, z) + 0.035, z + 0.13, 0.02); if (sep) d = smax(d, -(sep(x, y, z) - 0.03), 0.02); return d; }, [-1.25, -1.5, -0.8], [1.25, 1.35, 0.1], 64, h.mix ? (x) => mixc(col(h.mix[0]), col(h.mix[1]), x * 1.5 + 0.5) : null), T(h.mix ? 0xffffff : h.c, { v: 0.12, b: 0.01 }, { r: 0.12, cc: 1, vcol: !!h.mix })));
    for (const [pts, r, cc] of extra) g.add(new THREE.Mesh(loft(pts, r, 40, 16), T(cc, { v: 0.2 }, { r: 0.3, cc: 0.8 })));
    g.position.set(x0, 0, 0); g.scale.setScalar(s); g.userData.s = s; c.add(id, g); return g;
  };
  const E = (cc, r) => (x, y, z) => ell(x, y, z, cc, r);
  const hs = [];
  hs.push(build('baliq', -5.6, 0.95, (x, y, z) => smin(E([0, -0.62, 0], [0.62, 0.62, 0.5])(x, y, z), E([0.05, 0.52, 0], [0.62, 0.48, 0.45])(x, y, z), 0.25), [{ f: E([0, -0.6, 0], [0.33, 0.36, 0.3]), c: DE }, { f: E([0.05, 0.52, 0], [0.5, 0.36, 0.35]), c: DE }], [[P(0.1, 0.9, 0, 0.15, 1.3, 0, 0.1, 1.7, 0), 0.17, DE], [P(-0.45, -0.75, 0, -0.85, -0.4, 0, -0.85, 0.5, 0, -0.8, 1.6, 0), [0.22, 0.24, 0.14, 0.13], DE]]));
  const two = [{ f: E([-0.5, 0.52, 0], [0.42, 0.36, 0.34]), c: DE }, { f: E([0.5, 0.52, 0], [0.38, 0.34, 0.34]), c: OX }];
  const out3 = (x, y, z) => smin(E([0, -0.45, 0], [0.92, 0.85, 0.62])(x, y, z), smin(E([-0.5, 0.55, 0], [0.56, 0.5, 0.45])(x, y, z), E([0.5, 0.55, 0], [0.52, 0.48, 0.45])(x, y, z), 0.05), 0.2);
  hs.push(build('amfibiya', -2.8, 1, out3, [{ f: E([0, -0.4, 0], [0.62, 0.5, 0.4]), mix: [DE, OX], c: MX }, ...two], [[P(-0.05, 0.1, 0.28, 0, 0.8, 0.3, 0, 1.25, 0.2), [0.16, 0.15, 0.14], MX], [P(0, 1.2, 0.2, -0.3, 1.5, 0.1, -0.7, 1.55, 0), 0.1, MX], [P(0, 1.2, 0.2, 0.3, 1.5, 0.1, 0.7, 1.55, 0), 0.1, MX]]));
  hs.push(build('reptiliya', 0, 1, out3, [{ f: E([0, -0.4, 0], [0.66, 0.54, 0.4]), mix: [DE, OX], c: MX }, ...two], [[P(-0.2, 0.15, 0.25, -0.25, 0.9, 0.3, -0.6, 1.55, 0.1), 0.12, DE], [P(0.15, 0.15, 0.25, 0.1, 0.9, 0.3, 0.55, 1.55, 0.1), 0.12, OX]], (x, y, z) => ell(x, y, z, [0, -0.85, 0], [0.085, 0.52, 0.55])));
  const out4 = (x, y, z) => smin(smin(E([0.22, -0.5, 0], [0.72, 0.9, 0.62])(x, y, z), E([-0.42, -0.38, 0], [0.52, 0.7, 0.55])(x, y, z), 0.15), smin(E([-0.52, 0.6, 0], [0.54, 0.46, 0.45])(x, y, z), E([0.5, 0.6, 0], [0.5, 0.44, 0.45])(x, y, z), 0.05), 0.18);
  const four = [{ f: E([-0.5, -0.32, 0], [0.32, 0.5, 0.35]), c: DE }, { f: E([0.34, -0.42, 0], [0.33, 0.56, 0.36]), c: OX }, { f: E([-0.52, 0.6, 0], [0.4, 0.31, 0.33]), c: DE }, { f: E([0.5, 0.6, 0], [0.36, 0.3, 0.33]), c: OX }];
  const pulm = [P(-0.35, 0.1, 0.3, -0.1, 0.95, 0.35, 0.45, 1.45, 0.1), 0.13, DE];
  hs.push(build('qush', 2.8, 1, out4, four, [pulm, [P(0.2, 0.1, 0.2, 0.0, 1.0, 0.15, -0.4, 1.45, 0.05, -0.8, 1.2, -0.15, -0.85, 0.5, -0.45), 0.15, OX]]));
  hs.push(build('sutemizuvchi', 5.6, 1.08, out4, four, [pulm, [P(0.2, 0.1, 0.2, 0.0, 1.0, 0.15, 0.25, 1.5, 0, 0.75, 1.3, -0.2, 0.8, 0.5, -0.45), 0.16, OX]]));
  let bt = 0; c.ticks.push((t, dt) => { bt += dt; hs.forEach((h, i) => { const k = Math.max(0, Math.sin(bt * [3.2, 3.6, 3.6, 9, 6][i])) ** 4; h.scale.setScalar(h.userData.s * (1 - 0.04 * k)); }); });
};

export default B;
