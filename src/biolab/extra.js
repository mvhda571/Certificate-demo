// Qo'shimcha mavzular: kaptar va quyon (yorish), quloq, ildiz, qon, oqsil sintezi, mitoxondriya va xloroplast.
import * as THREE from 'three';
import { V, rnd, rr, M, T, mesh, tubeG, blob, rod, smin, smax, ell, cap, sdf, loft, many, P, tray, pin, cavity } from './kit.js';

const B = {};
const col = (h) => new THREE.Color(h);
const mixc = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const nz = (x, y, z) => Math.sin(x * 2.1 + Math.sin(z * 1.7) * 1.3) * Math.sin(z * 2.6 + Math.sin(x * 1.9 + y)) * 0.5 + 0.5;
// Yorilgan tana: qorin tomonda oyna ochiladi; patch — olib qo'yiladigan qavat (teri, muskul).
function opened(body, cav, W) {
  const win = (x, z) => Math.hypot((x - W[0]) / W[2], (z - W[1]) / W[3]);
  return {
    f: (x, y, z) => smax(body(x, y, z), -Math.min(cav(x, y, z), Math.max((win(x, z) - 1) * Math.min(W[2], W[3]), -0.05 - y)), 0.03),
    patch(depth, k) {
      const pos = [], ind = [], R = 18, A = 60, top = (x, z) => { let lo = 0, hi = 1.6; for (let i = 0; i < 17; i++) { const m = (lo + hi) / 2; if (body(x, m, z) < -depth) lo = m; else hi = m; } return lo; };
      for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2, r = i / R * k, x = W[0] + Math.cos(a) * r * W[2], z = W[1] + Math.sin(a) * r * W[3]; pos.push(x, top(x, z), z); if (i < R && j < A) { const q = i * (A + 1) + j; ind.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
    },
  };
}
const wet = { r: 0.28, cc: 0.88 };
const gutM = (h) => T(h, { v: 0.25, vein: 0.6, vf: 5, vc: 0x8d1d22, cav: 0.7 }, wet);
function heartObj(c, s, p, rot = 0) { // to'rt kamerali yurak: qorinchalar konusi, bo'lmachalar, yirik tomirlar
  const g = new THREE.Group();
  g.add(mesh(cavity(sdf((x, y, z) => smin(ell(x, y, z, [0, 0, 0], [0.24, 0.2, 0.24]), ell(x, y, z, [0.05, 0, 0.26], [0.11, 0.1, 0.16]), 0.18), [-0.35, -0.3, -0.35], [0.35, 0.3, 0.5], 46)), T(0x8f2f2a, { v: 0.25, vein: 0.5, vf: 6, vc: 0xd9b25e }, wet)));
  const at = T(0x5a1518, { v: 0.3 }, wet);
  g.add(mesh(blob(0.13, 22, 0.014, 7, 1), at, V(-0.15, 0.02, -0.2)), mesh(blob(0.12, 22, 0.014, 7, 4), at, V(0.17, 0.02, -0.18)));
  g.add(mesh(loft(P(0.02, 0.08, -0.12, 0.0, 0.14, -0.34, -0.12, 0.08, -0.46), [0.07, 0.065, 0.05], 24, 12), T(0xd9a896, { v: 0.15 })), mesh(loft(P(-0.04, 0.14, -0.1, 0.06, 0.18, -0.3, 0.22, 0.06, -0.4), [0.06, 0.05, 0.035], 24, 12), T(0x9c5560, { v: 0.15 })));
  g.position.copy(p); g.rotation.y = rot; g.scale.setScalar(s); c.add('yurak', g);
  let b = 0; c.ticks.push((t, dt) => { b += dt; const k = Math.max(0, Math.sin(b * 7)) ** 4; g.children[0].scale.setScalar(1 - 0.08 * k); });
  return g;
}

/* ---------- kaptar ---------- */
B.kaptar = c => {
  c.cam = { pos: [0.5, 9.2, 5.4], target: [0, 0, 0.35], min: 2.2, max: 20 };
  const body = (x, y, z) => {
    const s = Math.abs(x);
    let d = ell(x, y, z, [0, 0, 0], [1.12, 0.82, 1.62]);
    d = smin(d, ell(x, y, z, [0, 0.18, -0.75], [0.92, 0.72, 0.85]), 0.3);
    d = smin(d, cap(x, y, z, [0, 0.05, -1.35], [0, -0.05, -2.35], 0.5, 0.27), 0.35);
    d = smin(d, ell(x, y, z, [0, -0.02, -2.72], [0.32, 0.3, 0.4]), 0.18);
    d = smin(d, cap(s, y, z, [0.75, -0.1, -0.85], [1.75, -0.2, -0.75], 0.3, 0.17), 0.2);
    d = smin(d, cap(s, y, z, [1.75, -0.2, -0.75], [2.55, -0.25, -1.35], 0.17, 0.1), 0.12);
    d = smin(d, cap(s, y, z, [0.55, 0.05, 1.05], [1.05, 0.05, 1.7], 0.34, 0.14), 0.2);
    return smin(d, ell(x, y, z, [0, -0.15, 1.75], [0.42, 0.24, 0.45]), 0.3);
  };
  const cav = (x, y, z) => smin(ell(x, y, z, [0, 0.12, 0.05], [0.93, 0.66, 1.38]), cap(x, y, z, [0, 0.2, -1.1], [0, 0.08, -2.0], 0.42, 0.16), 0.2);
  const O = opened(body, cav, [0, -0.15, 0.78, 1.5]);
  const g0 = col(0x7f8a96), g1 = col(0x4f5a68), sh = col(0x3f6b5a), sh2 = col(0x6a4a7a), fl = col(0xb97a6a);
  const pf = (x, y, z) => { if (body(x, y, z) < -0.05) return fl; let k = mixc(g0, g1, nz(x * 5, y, z * 5) * 0.8); if (z < -1.25 && z > -2.35) k = mixc(sh, sh2, nz(x * 3, y * 2, z * 4)); if (z < -2.35) k = mixc(g1, g0, 0.3); return k; };
  const fm = { v: 0.3, f: 7, bf: 20, b: 0.07, cav: 0.2 }, fo = { r: 0.72, cc: 0.05 };
  c.add('pat', new THREE.Mesh(sdf(O.f, [-2.8, -0.95, -3.2], [2.8, 1.05, 2.4], 165, pf), T(0xffffff, fm, { ...fo, vcol: true })));
  c.opt('teri', { shell: true }); c.opt('kokrak_m', { shell: true });
  c.add('teri', new THREE.Mesh(O.patch(-0.01, 1.05), T(0x7f8a96, fm, { ...fo, ds: true })));
  // qoqish patlari: qanot va dum
  const fg = new THREE.SphereGeometry(1, 14, 8), dark = T(0x4a535f, { v: 0.35, f: 1.2, bf: 40, b: 0.01 }, { r: 0.6 }), lt = T(0x8d97a3, { v: 0.3, f: 1.2, bf: 40, b: 0.01 }, { r: 0.6 });
  const feather = (p, d, L, w, m) => { const o = mesh(fg, m, p.clone().addScaledVector(d, L * 0.5), null, [w, 0.018, L * 0.55]); o.rotation.set(0, Math.atan2(d.x, d.z), 0); c.add('patlar', o); c.add('patlar', rod(p, p.clone().addScaledVector(d, L * 1.02).add(V(0, 0.016, 0)), 0.011, M(0xd9d2c4, { r: 0.4 }))); };
  for (const s of [1, -1]) {
    for (let i = 0; i < 10; i++) { const a = -0.55 + i * 0.13; feather(V(s * (2.6 - i * 0.075), -0.28 - i * 0.004, -1.3 + i * 0.07), V(s * Math.cos(a), 0, Math.sin(a)).normalize(), 1.75 - i * 0.05, 0.1, i % 3 ? dark : lt); }
    for (let i = 0; i < 9; i++) feather(V(s * (1.85 - i * 0.11), -0.24, -0.72 + i * 0.012), V(s * (0.62 - i * 0.06), 0, 1).normalize(), 1.2, 0.12, i % 2 ? lt : dark);
    c.add('koz', mesh(new THREE.SphereGeometry(0.08, 20, 14), M(0xd9581c, { r: 0.1, cc: 1 }), V(s * 0.27, 0.03, -2.78))); c.add('koz', mesh(new THREE.SphereGeometry(0.045, 14, 10), M(0x050505, { r: 0.05, cc: 1 }), V(s * 0.325, 0.04, -2.79)));
    const lg = T(0xb5483a, { v: 0.2, bf: 22, b: 0.04 }, { r: 0.5 }); c.add('oyoq', new THREE.Mesh(loft([V(s * 1.05, 0.05, 1.7), V(s * 1.2, 0.05, 2.05), V(s * 1.15, 0.02, 2.45)], [0.09, 0.065, 0.075], 30, 12), lg));
    for (const [a, L] of [[-0.45, 0.42], [0, 0.52], [0.45, 0.42], [Math.PI, 0.3]]) { const e = V(s * 1.15 + Math.sin(a) * L, -0.05, 2.45 + Math.cos(a) * L); c.add('oyoq', new THREE.Mesh(loft([V(s * 1.15, 0.02, 2.45), V((s * 1.15 + e.x) / 2, 0.05, (2.45 + e.z) / 2), e], [0.055, 0.045, 0.03], 18, 10, { mod: t => 1 + 0.08 * Math.sin(t * 40) }), lg)); c.add('oyoq', mesh(new THREE.ConeGeometry(0.025, 0.12, 8), M(0x2a2320, { r: 0.4 }), e.clone().add(V(Math.sin(a) * 0.05, -0.01, Math.cos(a) * 0.05)), [Math.PI / 2, 0, -a])); }
  }
  for (let i = 0; i < 12; i++) { const a = (i - 5.5) * 0.085; feather(V(a * 1.6, -0.2, 1.95), V(Math.sin(a), 0, Math.cos(a)), 1.75, 0.13, i % 2 ? lt : dark); }
  c.add('tumshuq', mesh(new THREE.ConeGeometry(0.095, 0.42, 16), T(0x4a4440, { v: 0.15 }, { r: 0.35, cc: 0.5 }), V(0, -0.02, -3.24), [-Math.PI / 2, 0, 0])); c.add('tumshuq', mesh(blob(0.075, 14, 0.008, 6, 1), T(0xe6e2dc, {}), V(0, -0.13, -3.08), null, [1.2, 0.7, 1]));
  // ko'krak muskullari va to'sh suyagi (kil)
  const pm = O.patch(0.06, 0.93), fp = pm.attributes.position, fa = new Float32Array(fp.count * 3); for (let i = 0; i < fp.count; i++) { const x = Math.abs(fp.getX(i)), z = fp.getZ(i); fa[i * 3] = x * 0.5 - z * 0.85; fa[i * 3 + 1] = 0; fa[i * 3 + 2] = (x * 0.85 + z * 0.5) * 0.4; } pm.setAttribute('aF', new THREE.BufferAttribute(fa, 3));
  c.add('kokrak_m', new THREE.Mesh(pm, T(0x7a1f20, { v: 0.2, fib: 26, t0: 3, ten: 0, b: 0.02 }, { ds: true, r: 0.34, cc: 0.7 })));
  const bone = T(0xe2d6bb, { v: 0.15, f: 5 }, { r: 0.5, cc: 0.2, ds: true });
  const kil = []; for (let i = 0; i <= 26; i++) kil.push([-1.35 + i * 0.085, 0.72 + 0.17 * Math.sin(Math.min(1, i / 9) * Math.PI / 2) - 0.022 * Math.max(0, i - 10)]);
  { const pos = [], ind = []; kil.forEach(([z, y], i) => { pos.push(0.015, y + 0.03, z, 0.015, y - 0.26, z, -0.015, y + 0.03, z, -0.015, y - 0.26, z); if (i < 26) { const q = i * 4; ind.push(q, q + 4, q + 1, q + 1, q + 4, q + 5, q + 2, q + 3, q + 6, q + 3, q + 7, q + 6, q, q + 2, q + 4, q + 2, q + 6, q + 4); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); c.add('kil', new THREE.Mesh(g, bone)); }
  c.add('kil', new THREE.Mesh(sdf((x, y, z) => smax(Math.abs(ell(x, y, z, [0, 0.12, -0.2], [0.74, 0.5, 1.15])) - 0.018, Math.max(0.34 - y + 0.25 * Math.abs(x), 0.0 - y), 0.02), [-0.8, 0.2, -1.4], [0.8, 0.7, 1], 80), bone));
  for (const s of [1, -1]) c.add('kil', new THREE.Mesh(tubeG(P(s * 0.62, 0.3, -1.2, s * 0.3, 0.62, -1.42, 0, 0.7, -1.38), 0.035, 26, 8), bone));
  // ichki a'zolar
  const jg = T(0xd8a58f, { v: 0.2, vein: 0.6, vf: 4, spot: 0.4, sc: 0xb98a4a, s0: 0.52, s1: 0.6 }, wet);
  c.add('jigildon', new THREE.Mesh(cavity(sdf((x, y, z) => { const b = 0.015 * Math.sin(x * 26) * Math.sin(z * 24); return smin(ell(x, y, z, [-0.22, 0.26, -1.4], [0.25, 0.19, 0.29]), ell(x, y, z, [0.22, 0.26, -1.4], [0.25, 0.19, 0.29]), 0.12) + b; }, [-0.7, 0.05, -1.9], [0.7, 0.7, -1.05], 66)), jg));
  c.add('kekirdak', new THREE.Mesh(loft(P(0.08, -0.04, -2.4, 0.12, 0.04, -1.9, 0.12, 0.04, -1.2, 0, 0.0, -0.75), 0.055, 200, 14, { mod: t => 1 + 0.09 * Math.sin(t * 330) }), T(0xeadfcd, { v: 0.12 }, wet)));
  c.add('qizilongach', new THREE.Mesh(loft(P(-0.08, -0.06, -2.4, -0.1, 0.02, -1.9, -0.02, 0.18, -1.5, 0.02, 0.0, -0.9, 0.22, -0.05, -0.3, 0.32, -0.02, 0.05), [0.06, 0.07, 0.08, 0.065, 0.06], 80, 14), T(0xcf9486, { v: 0.2 }, wet)));
  heartObj(c, 1.05, V(0.02, 0.22, -0.72), 0);
  for (const s of [1, -1]) c.add('opka', new THREE.Mesh(cavity(sdf((x, y, z) => ell(x, y, z, [s * 0.42, -0.24, -0.45], [0.3, 0.16, 0.48]) + 0.012 * Math.sin(z * 26) + 0.008 * Math.sin(x * 30), [s * 0.42 - 0.36, -0.45, -1], [s * 0.42 + 0.36, 0, 0.1], 50)), T(0xd9605a, { v: 0.35, f: 7, bf: 22, b: 0.03 }, wet)));
  const sac = () => M(0xe8eef0, { op: 0.16, r: 0.05, cc: 1, rim: 0.55, ds: true });
  for (const [x, y, z, a, b2, d] of [[0.2, 0.05, -1.75, 0.13, 0.12, 0.3], [-0.2, 0.05, -1.75, 0.13, 0.12, 0.3], [0, 0.35, -1.05, 0.42, 0.2, 0.2], [0.6, 0.12, -0.55, 0.17, 0.28, 0.32], [-0.6, 0.12, -0.55, 0.17, 0.28, 0.32], [0.64, 0.0, 0.1, 0.17, 0.3, 0.36], [-0.64, 0.0, 0.1, 0.17, 0.3, 0.36], [0.56, -0.12, 0.85, 0.22, 0.28, 0.45], [-0.56, -0.12, 0.85, 0.22, 0.28, 0.45]]) c.add('havo', mesh(blob(1, 26, 0.05, 2, x * 9), sac(), V(x, y, z), null, [a, b2, d]));
  c.add('jigar', new THREE.Mesh(cavity(sdf((x, y, z) => smin(ell(x, y, z, [-0.36, 0.3, -0.02], [0.4, 0.17, 0.52]), ell(x, y, z, [0.34, 0.31, -0.12], [0.33, 0.15, 0.4]), 0.04) + 0.015 * Math.sin(x * 9 + z * 6), [-0.85, 0.05, -0.65], [0.8, 0.55, 0.6], 84)), T(0x6e2a1e, { v: 0.35, f: 6, spot: 0.2, sc: 0x2c0f0a }, { r: 0.26, cc: 0.9 })));
  c.add('bezli', new THREE.Mesh(loft(P(0.32, -0.02, 0.02, 0.36, 0.0, 0.25, 0.36, 0.06, 0.45), [0.06, 0.13, 0.08], 26, 16), T(0xd3978a, { v: 0.2, f: 14 }, wet)));
  c.add('muskulli', new THREE.Mesh(cavity(sdf((x, y, z) => ell(x, y, z, [0.36, 0.12, 0.72], [0.36, 0.22, 0.34]), [-0.05, -0.15, 0.3], [0.8, 0.4, 1.12], 50)), T(0x7a2a28, { v: 0.3, vein: 0.35, vf: 3, vc: 0xe8dccb }, wet)));
  c.add('muskulli', mesh(blob(0.17, 22, 0.006, 5, 2), T(0xe9e2d6, { v: 0.1 }, { r: 0.15, cc: 1 }), V(0.36, 0.28, 0.72), null, [1, 0.35, 1]));
  c.add('ichak', new THREE.Mesh(cavity(loft(P(0.12, 0.08, 0.62, -0.1, 0.2, 0.85, -0.14, 0.24, 1.25, -0.32, 0.22, 1.22, -0.3, 0.2, 0.8, -0.5, 0.16, 0.62, -0.62, 0.1, 0.95, -0.42, 0.05, 1.3, -0.1, 0.06, 1.38, 0.2, 0.08, 1.2, 0.32, 0.05, 1.35, 0.1, -0.02, 1.55, 0, -0.05, 1.75), 0.066, 240, 14, { mod: t => 1 + 0.06 * Math.sin(t * 170) })), gutM(0xc98f80)));
  c.add('meda_osti', new THREE.Mesh(sdf((x, y, z) => cap(x, y, z, [-0.21, 0.24, 0.82], [-0.23, 0.26, 1.2], 0.05, 0.035) + 0.02 * Math.sin(x * 42) * Math.sin(z * 38), [-0.38, 0.1, 0.68], [-0.06, 0.4, 1.32], 44), T(0xe6c294, { v: 0.2 }, wet)));
  for (const s of [1, -1]) c.add('buyrak', new THREE.Mesh(cavity(sdf((x, y, z) => { let d = ell(x, y, z, [s * 0.2, -0.36, 0.35], [0.17, 0.1, 0.22]); d = smin(d, ell(x, y, z, [s * 0.2, -0.36, 0.72], [0.13, 0.09, 0.2]), 0.04); return smin(d, ell(x, y, z, [s * 0.22, -0.36, 1.08], [0.17, 0.1, 0.22]), 0.04); }, [s * 0.2 - 0.25, -0.52, 0.05], [s * 0.2 + 0.25, -0.2, 1.4], 56)), T(0x5e1a18, { v: 0.35 }, wet)));
  for (let i = 0; i < 17; i++) c.add('umurtqa', mesh(blob(0.085, 14, 0.012, 6, i), bone, V(0, -0.45, -0.95 + i * 0.15), null, [1.3, 0.7, 0.85]));
  c.root.add(tray(9.4, 8.2, -0.92)); c.root.children.at(-1).position.z = 0.35;
  for (const [x, z] of [[2.5, -1.35], [-2.5, -1.35]]) c.root.add(pin(V(x, -0.35, z), [0, 0, x > 0 ? -0.35 : 0.35]));
  c.layers = [{ name: 'Teri va patlar', parts: ['teri'], mode: 'hide' }, { name: "Ko'krak muskullari", parts: ['kokrak_m'], mode: 'hide' }, { name: "To'sh suyagi", parts: ['kil'], mode: 'hide' }, { name: 'Jigar, yurak va havo xaltalari', parts: ['jigar', 'yurak', 'havo', 'jigildon'], mode: 'hide' }, { name: "Hazm a'zolari", parts: ['ichak', 'bezli', 'muskulli', 'meda_osti', 'qizilongach'], mode: 'hide' }];
};

/* ---------- quyon ---------- */
B.quyon = c => {
  c.cam = { pos: [0.6, 9.8, 5.2], target: [0, 0, 0.1], min: 2.2, max: 20 };
  const body = (x, y, z) => {
    const s = Math.abs(x);
    let d = ell(x, y, z, [0, 0, 0.45], [1.15, 0.82, 1.55]);
    d = smin(d, ell(x, y, z, [0, 0, -0.95], [0.82, 0.68, 0.95]), 0.45);
    d = smin(d, cap(x, y, z, [0, 0, -1.6], [0, 0, -2.1], 0.5, 0.42), 0.25);
    d = smin(d, ell(x, y, z, [0, -0.02, -2.45], [0.52, 0.45, 0.58]), 0.25);
    d = smin(d, ell(x, y, z, [0, 0.05, -2.95], [0.3, 0.27, 0.32]), 0.22);
    d = smin(d, cap(s, y, z, [0.6, 0, -1.2], [1.3, 0.05, -1.75], 0.26, 0.17), 0.18);
    d = smin(d, cap(s, y, z, [1.3, 0.05, -1.75], [1.45, 0.02, -2.4], 0.16, 0.15), 0.1);
    d = smin(d, cap(s, y, z, [0.65, 0, 1.5], [1.4, 0.05, 2.1], 0.5, 0.3), 0.25);
    d = smin(d, cap(s, y, z, [1.4, 0.05, 2.1], [1.45, 0, 3.4], 0.27, 0.18), 0.15);
    return smin(d, ell(x, y, z, [0, -0.2, 2.1], [0.24, 0.22, 0.26]), 0.15);
  };
  const cav = (x, y, z) => smin(ell(x, y, z, [0, 0.08, 0.5], [0.98, 0.66, 1.35]), ell(x, y, z, [0, 0.06, -0.95], [0.64, 0.5, 0.75]), 0.12);
  const O = opened(body, cav, [0, -0.02, 0.74, 1.72]);
  const gr = col(0x8a7560), wh = col(0xe9e2d6), dk = col(0x4d3f33), fl = col(0xc58a78);
  const pf = (x, y, z, nx, ny) => body(x, y, z) < -0.05 ? fl : mixc(mixc(gr, dk, nz(x * 7, y * 3, z * 7) * 0.7), wh, (ny + 0.1) * 1.5);
  const fm = { v: 0.35, f: 9, bf: 34, b: 0.09, cav: 0.25 }, fo = { r: 0.9, cc: 0 };
  c.add('mo', new THREE.Mesh(sdf(O.f, [-1.95, -0.95, -3.35], [1.95, 0.95, 3.7], 170, pf), T(0xffffff, fm, { ...fo, vcol: true })));
  c.opt('teri', { shell: true }); c.opt('muskul', { shell: true });
  c.add('teri', new THREE.Mesh(O.patch(-0.01, 1.05), T(0xe9e2d6, fm, { ...fo, ds: true })));
  const mg = O.patch(0.07, 0.99), mp = mg.attributes.position, fa = new Float32Array(mp.count * 3); for (let i = 0; i < mp.count; i++) { const z = mp.getZ(i); fa[i * 3] = z < -0.55 ? z : mp.getX(i); fa[i * 3 + 2] = (z < -0.55 ? mp.getX(i) : z) * 0.4; } mg.setAttribute('aF', new THREE.BufferAttribute(fa, 3));
  c.add('muskul', new THREE.Mesh(mg, T(0xc07a6c, { v: 0.2, fib: 26, t0: 3, ten: 0, b: 0.02 }, { ds: true, ...wet })));
  for (const s of [1, -1]) {
    const e = mesh(sdf((x, y, z) => smax(ell(x, y, z, [0, 0, 0], [0.24, 0.1, 0.95]), -ell(x, y, z, [0, 0.1, 0.05], [0.17, 0.1, 0.78]), 0.03), [-0.3, -0.15, -1], [0.3, 0.15, 1], 80, (x, _y, _z, _nx, ny) => ny > 0.35 && Math.abs(x) < 0.18 ? col(0xd9a196) : gr), T(0xffffff, fm, { ...fo, vcol: true }), V(s * 0.52, -0.3, -3.05), [0, -s * 0.35, 0]); c.add('quloq', e);
    c.add('koz', mesh(new THREE.SphereGeometry(0.12, 22, 16), M(0x1c0f0a, { r: 0.05, cc: 1 }), V(s * 0.47, -0.02, -2.58)));
  }
  c.add('mo', mesh(blob(0.07, 16, 0.006, 6, 1), T(0xd9948c, {}), V(0, 0.08, -3.26), null, [1.2, 0.8, 0.7]));
  const rib = T(0xe6d9bf, { v: 0.12 }, { r: 0.45, cc: 0.3 });
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const z = -1.6 + i * 0.14, w = 0.42 + 0.02 * i; c.add('qovurga', new THREE.Mesh(tubeG([V(0.03 * s, 0.53, z - 0.05), V(s * w * 0.7, 0.44, z), V(s * w * 1.25, 0.1, z + 0.12)], 0.026, 22, 7), rib)); }
  c.add('qovurga', new THREE.Mesh(loft(P(0, 0.55, -1.72, 0, 0.56, -1.0, 0, 0.5, -0.35), [0.04, 0.05, 0.03], 26, 10), rib));
  heartObj(c, 0.95, V(0.05, 0.2, -1.1), -0.25);
  const lung = (s, list) => c.add('opka', new THREE.Mesh(cavity(sdf((x, y, z) => { let d = 9; for (const l of list) d = Math.min(d, ell(x, y, z, l.slice(0, 3), l.slice(3))); return d + 0.006 * Math.sin(x * 40) * Math.sin(z * 40); }, [Math.min(0, s * 0.7), -0.4, -1.75], [Math.max(0, s * 0.7), 0.4, -0.35], 64)), T(0xdb9a94, { v: 0.25, f: 6, bf: 24, b: 0.03, cav: 0.9 }, { r: 0.4, cc: 0.5 })));
  lung(-1, [[-0.32, 0.02, -1.4, 0.2, 0.24, 0.24], [-0.38, 0.05, -1.08, 0.2, 0.24, 0.18], [-0.36, -0.05, -0.72, 0.25, 0.28, 0.27]]); lung(1, [[0.36, 0.0, -1.35, 0.17, 0.22, 0.25], [0.38, -0.05, -0.76, 0.24, 0.28, 0.32]]);
  c.add('diafragma', new THREE.Mesh(sdf((x, y, z) => smax(Math.abs(ell(x, y, z, [0, 0.02, 0.1], [0.82, 0.62, 0.55])) - 0.016, z + 0.12, 0.02), [-0.9, -0.65, -0.6], [0.9, 0.7, 0], 80), T(0xa34a40, { v: 0.3, f: 4 }, { ...wet, ds: true })));
  c.add('jigar', new THREE.Mesh(cavity(sdf((x, y, z) => Math.min(smin(ell(x, y, z, [-0.34, 0.3, 0.02], [0.36, 0.17, 0.3]), ell(x, y, z, [0.02, 0.38, -0.02], [0.24, 0.12, 0.24]), 0.03), ell(x, y, z, [0.38, 0.3, 0.02], [0.3, 0.15, 0.28]), ell(x, y, z, [-0.55, 0.08, 0.25], [0.24, 0.2, 0.28])) + 0.012 * Math.sin(x * 12 + z * 9), [-0.9, -0.15, -0.35], [0.75, 0.6, 0.6], 84)), T(0x5e2119, { v: 0.35, f: 6, spot: 0.2, sc: 0x260c08 }, { r: 0.26, cc: 0.9 })));
  c.add('jigar', mesh(blob(0.08, 18, 0.005, 6, 1), T(0x3f6b35, {}, { r: 0.15, cc: 1 }), V(-0.12, 0.42, 0.22)));
  c.add('oshqozon', new THREE.Mesh(cavity(loft(P(0.12, 0.05, 0.02, 0.5, 0.12, 0.2, 0.42, 0.16, 0.52, 0.0, 0.2, 0.56, -0.28, 0.18, 0.42), [0.09, 0.26, 0.27, 0.18, 0.08], 70, 26, { cap: 0.03 })), T(0xd6ab98, { v: 0.2, vein: 0.6, vf: 3.5, vc: 0x9a2a2c }, wet)));
  c.add('taloq', new THREE.Mesh(loft(P(0.78, 0.0, 0.25, 0.82, 0.05, 0.5, 0.74, 0.08, 0.75), [0.04, 0.075, 0.035], 26, 12, { cap: 0.08 }), T(0x4f0d17, { v: 0.25 }, wet)));
  const ip = []; for (let i = 0; i <= 34; i++) { const t = i / 34; ip.push(V(0.42 + 0.3 * Math.sin(i * 1.9), 0.16 + 0.12 * Math.cos(i * 1.3), 0.72 + t * 0.95 + 0.1 * Math.cos(i * 1.9))); } c.add('ingichka', new THREE.Mesh(cavity(loft([V(-0.28, 0.18, 0.42), V(0, 0.1, 0.66), ...ip], 0.062, 380, 13)), gutM(0xd3998a)));
  c.add('kor', new THREE.Mesh(cavity(loft(P(0.3, 0.0, 1.45, -0.1, 0.05, 1.42, -0.5, 0.12, 1.15, -0.58, 0.18, 0.75, -0.25, 0.26, 0.62, -0.02, 0.28, 0.92, -0.18, 0.3, 1.2, -0.34, 0.32, 1.05), [0.15, 0.25, 0.27, 0.25, 0.22, 0.18, 0.12], 230, 26, { cap: 0.02, mod: t => 1 - 0.17 * Math.pow(Math.abs(Math.cos(t * 21 * Math.PI)), 5) })), T(0x6f6a4c, { v: 0.35, vein: 0.5, vf: 4, vc: 0x7a2a2a, spot: 0.35, sc: 0x4a4a30 }, wet)));
  c.add('osimta', new THREE.Mesh(loft(P(-0.34, 0.38, 1.05, -0.28, 0.46, 0.9, -0.12, 0.47, 0.8), [0.07, 0.075, 0.05], 26, 12, { cap: 0.1 }), T(0xd9b39c, { v: 0.2 }, wet)));
  c.add('yogon', new THREE.Mesh(cavity(loft(P(0.25, 0.15, 1.45, 0.5, 0.22, 1.25, 0.3, 0.28, 1.05, 0.42, 0.28, 0.85, 0.14, 0.24, 1.4, 0.0, -0.05, 1.8), [0.12, 0.11, 0.1, 0.085, 0.075], 170, 16, { mod: t => 1 + (t < 0.55 ? 0.17 : 0.24) * Math.sin(t * 150) })), T(0x8a7a52, { v: 0.3 }, wet)));
  for (const s of [1, -1]) { c.add('buyrak', new THREE.Mesh(sdf((x, y, z) => smax(ell(x, y, z, [s * 0.42, -0.38, s > 0 ? 0.95 : 0.7], [0.19, 0.13, 0.28]), -ell(x, y, z, [s * 0.2, -0.38, s > 0 ? 0.95 : 0.7], [0.09, 0.15, 0.09]), 0.05), [s * 0.42 - 0.3, -0.6, 0.3], [s * 0.42 + 0.3, -0.2, 1.4], 54), T(0x7a2720, { v: 0.25 }, { r: 0.22, cc: 0.95 }))); c.add('siydik', new THREE.Mesh(tubeG(P(s * 0.26, -0.38, s > 0 ? 0.95 : 0.7, s * 0.2, -0.34, 1.3, s * 0.06, 0.0, 1.62), 0.017, 30, 7), T(0xe6cdb0, {}))); }
  c.add('siydik', mesh(blob(0.2, 26, 0.01, 4, 1), T(0xe3c8a8, { v: 0.12, vein: 0.5, vf: 5 }, { op: 0.8, r: 0.12, cc: 1 }), V(0, 0.08, 1.62), null, [0.9, 0.7, 0.9]));
  for (let i = 0; i < 20; i++) c.add('umurtqa', mesh(blob(0.1, 14, 0.014, 6, i), rib, V(0, -0.55, -1.6 + i * 0.17), null, [1.4, 0.7, 0.85]));
  c.root.add(tray(6.2, 9.2, -0.92)); c.root.children.at(-1).position.z = 0.0;
  for (const [x, z] of [[1.45, -2.4], [-1.45, -2.4], [1.45, 3.35], [-1.45, 3.35]]) c.root.add(pin(V(x, 0, z), [0, 0, x > 0 ? -0.35 : 0.35]));
  c.layers = [{ name: 'Teri va mo‘yna', parts: ['teri'], mode: 'hide' }, { name: 'Muskullar', parts: ['muskul'], mode: 'hide' }, { name: "Qovurg'alar", parts: ['qovurga'], mode: 'hide' }, { name: "Hazm a'zolari", parts: ['jigar', 'oshqozon', 'taloq', 'ingichka', 'kor', 'osimta', 'yogon'], mode: 'hide' }];
};

/* ---------- quloq ---------- */
B.quloq = async c => {
  c.cam = { pos: [-5.4, 2.0, 7.6], target: [-0.5, -0.1, 0], min: 1.6, max: 20 };
  const d = await c.anat('quloq');
  const s = 0.062, q = d.supra, g = cavity(c.anatGeo(q, { s, c: [q.min[0] + q.size[0], q.min[1] + q.size[1] * 0.42, q.min[2] + q.size[2] * 0.42] }), 4);
  const skin = T(0xd3a083, { v: 0.18, f: 3, bf: 14, b: 0.02, cav: 0.5 }, { r: 0.5, cc: 0.15, ds: true });
  c.add('supra', mesh(g, skin, V(-2.25, 0.1, 0)));
  const half = (r, m, id, a0 = 0.0, a1 = Math.PI) => c.add(id, new THREE.Mesh(loft(P(-2.35, 0.05, 0, -1.7, 0.14, 0, -0.9, 0.05, 0, -0.02, -0.04, 0), r, 60, 30, { up: V(0, 1, 0), a0: -Math.PI + a0, a1: -Math.PI + a1 }), m));
  // yo'lning orqa yarmi: ichini ko'rsatadi (+z — tomoshabin tomoni)
  half([0.46, 0.36, 0.34, 0.4], T(0xcf9a80, { v: 0.2, f: 4 }, { r: 0.5, ds: true }), 'yol'); half([0.62, 0.55, 0.52, 0.55], T(0xe3d2b4, { v: 0.2, f: 5, spot: 0.4, sc: 0xb59a70, bf: 22, b: 0.03 }, { r: 0.6, ds: true }), 'suyak');
  const hair = []; for (let i = 0; i < 60; i++) { const a = rr(-2.6, -0.5), x = rr(-2.2, -1.5); hair.push({ p: V(x, 0.1 + Math.cos(a) * 0.36, Math.sin(a) * 0.36), d: V(-0.3, -Math.cos(a), -Math.sin(a)) }); } c.add('yol', many(new THREE.ConeGeometry(0.006, 0.16, 4).translate(0, 0.07, 0), M(0x3a2a1c), hair));
  const drum = mesh(new THREE.ConeGeometry(0.41, 0.15, 48, 6, true), T(0xe6d3c4, { v: 0.15, vein: 0.5, vf: 5 }, { op: 0.82, r: 0.15, cc: 1, ds: true }), V(0.02, -0.04, 0), [0, 0, -Math.PI / 2 + 0.2]); c.add('nogora', drum); c.add('nogora', mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 48), T(0xd9c4a4, {}), V(-0.05, -0.04, 0), [0, Math.PI / 2 - 0.0, 0]));
  const bone = T(0xeadcbd, { v: 0.15, f: 6, b: 0.01 }, { r: 0.4, cc: 0.4 }), os = new THREE.Group(); c.root.add(os);
  c.add('bolgacha', new THREE.Mesh(sdf((x, y, z) => { let k = cap(x, y, z, [0.1, -0.05, 0], [0.2, 0.36, 0], 0.035, 0.05); k = smin(k, ell(x, y, z, [0.24, 0.5, 0], [0.12, 0.13, 0.11]), 0.08); return smin(k, cap(x, y, z, [0.18, 0.3, 0], [0.12, 0.3, 0.16], 0.03, 0.015), 0.04); }, [0, -0.15, -0.2], [0.42, 0.7, 0.25], 64), bone), os);
  c.add('sandon', new THREE.Mesh(sdf((x, y, z) => { let k = ell(x, y, z, [0.44, 0.47, -0.02], [0.13, 0.12, 0.11]); k = smin(k, cap(x, y, z, [0.48, 0.44, -0.04], [0.68, 0.42, -0.16], 0.055, 0.025), 0.07); k = smin(k, cap(x, y, z, [0.47, 0.42, 0], [0.56, 0.06, 0], 0.05, 0.03), 0.07); return smin(k, cap(x, y, z, [0.56, 0.06, 0], [0.64, 0.04, 0], 0.03, 0.03), 0.03); }, [0.25, -0.05, -0.3], [0.8, 0.68, 0.15], 64), bone), os);
  c.add('uzangi', new THREE.Mesh(sdf((x, y, z) => { let k = ell(x, y, z, [0.7, 0.03, 0], [0.045, 0.04, 0.04]); for (const w of [1, -1]) { k = smin(k, cap(x, y, z, [0.72, 0.03, 0], [0.84, 0.03, w * 0.1], 0.02, 0.018), 0.02); k = smin(k, cap(x, y, z, [0.84, 0.03, w * 0.1], [0.96, 0.03, w * 0.09], 0.018, 0.02), 0.02); } return smin(k, ell(x, y, z, [0.98, 0.03, 0], [0.025, 0.075, 0.13]), 0.02); }, [0.6, -0.1, -0.2], [1.06, 0.15, 0.2], 74), bone), os);
  const lab = T(0xd9c3a0, { v: 0.2, f: 3, b: 0.012 }, { r: 0.35, cc: 0.5 });
  c.add('dahliz', new THREE.Mesh(sdf((x, y, z) => smin(ell(x, y, z, [1.36, 0.08, 0], [0.36, 0.3, 0.27]), ell(x, y, z, [1.45, -0.2, 0.1], [0.2, 0.2, 0.2]), 0.12), [0.9, -0.5, -0.4], [1.85, 0.5, 0.4], 56), lab));
  const canal = (pts) => { c.add('yarim', new THREE.Mesh(tubeG(pts, 0.075, 90, 14), lab)); c.add('yarim', mesh(blob(0.125, 18, 0.004, 5, 1), lab, pts[0])); };
  const arc = (o, u, v, r, a0, a1) => Array.from({ length: 13 }, (_, i) => { const a = a0 + (a1 - a0) * i / 12; return o.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r); });
  canal(arc(V(1.35, 0.62, 0.12), V(0.75, 0, 0.66).normalize(), V(0, 1, 0), 0.44, -0.9, Math.PI + 0.75)); canal(arc(V(1.35, 0.5, -0.3), V(0.66, 0, -0.75).normalize(), V(0, 1, 0), 0.42, -0.7, Math.PI + 0.6)); canal(arc(V(1.2, 0.2, -0.32), V(1, 0, 0), V(0, 0.15, -1).normalize(), 0.38, -0.5, Math.PI + 0.4));
  // chig'anoq: 2,5 aylana, ustki yarmi ochiq — ichida tuk hujayralari
  const spiral = (k) => Array.from({ length: 61 }, (_, i) => { const t = i / 60, a = t * Math.PI * 5 + Math.PI * 0.85, r = 0.62 * (1 - t * 0.82); return V(1.95 + Math.cos(a) * r, -0.62 + Math.sin(a) * r, 0.18 + t * 0.55 + k); });
  const cr = t => 0.215 * (1 - 0.62 * t);
  c.add('chiganoq', new THREE.Mesh(cavity(loft(spiral(0), cr, 320, 22, { up: V(0, 0, 1), a0: 0.85, a1: Math.PI * 2 - 0.85, cap: 0.01 })), T(0xd9c3a0, { v: 0.2, f: 3, b: 0.012 }, { r: 0.35, cc: 0.5, ds: true })));
  c.add('korti', new THREE.Mesh(loft(spiral(0.0), t => cr(t) * 0.8, 320, 4, { up: V(0, 0, 1), flat: 1, mod: (t, a) => Math.abs(Math.sin(a)) > 0.7 ? 1 : 0.16 }), T(0xb5566a, { v: 0.25, f: 9 }, { r: 0.35, ds: true })));
  const hc = [], cc = new THREE.CatmullRomCurve3(spiral(0.03)); for (let i = 0; i < 260; i++) { const p = cc.getPointAt(i / 262); hc.push({ p, d: V(0, 0, 1) }); } c.add('korti', many(new THREE.ConeGeometry(0.012, 0.07, 5).translate(0, 0.03, 0), M(0xf6d36a, { r: 0.4, e: 0x5a3a00, ei: 0.3 }), hc));
  const nm = T(0xeed98f, { v: 0.15, f: 4 }, { r: 0.4 }); c.add('nerv', new THREE.Mesh(loft(P(2.0, -0.6, 0.0, 2.5, -0.5, -0.3, 3.3, -0.35, -0.5), [0.1, 0.15, 0.17], 40, 16), nm)); c.add('nerv', new THREE.Mesh(loft(P(1.6, 0.1, -0.1, 2.2, 0.05, -0.35, 3.3, -0.12, -0.5), [0.06, 0.1, 0.12], 40, 14), nm));
  c.add('yevstaxiy', new THREE.Mesh(loft(P(0.55, -0.4, 0.15, 1.0, -0.95, 0.4, 1.5, -1.7, 0.75, 1.75, -2.2, 0.9), [0.2, 0.12, 0.14, 0.24], 60, 22), T(0xd99a8a, { v: 0.25, f: 4 }, { r: 0.35, cc: 0.6, ds: true })));
  const rings = Array.from({ length: 6 }, () => { const m = mesh(new THREE.TorusGeometry(0.26, 0.016, 8, 40), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.8 }), V(-3, 0, 0), [0, Math.PI / 2, 0]); m.raycast = () => {}; m.visible = false; c.root.add(m); return m; });
  const dot = Array.from({ length: 14 }, () => { const m = mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7fd8ff })); m.raycast = () => {}; m.visible = false; c.root.add(m); return m; });
  let on = false; c.actions.push({ label: 'Tovush yuborish', label2: "Tovushni to'xtatish", toggle: true, on: false, fn: a => { on = !a.on; } });
  c.ticks.push(t => { rings.forEach((m, i) => { const u = (t * 0.45 + i / 6) % 1; m.visible = on; m.position.set(-3.6 + u * 3.5, 0.06, 0); m.scale.setScalar(1.5 - 0.5 * u); m.material.opacity = 0.85 * Math.min(1, (1 - u) * 6, u * 6); }); dot.forEach((m, i) => { const u = (t * 0.16 + i / 14) % 1; m.visible = on; cc.getPointAt(u, m.position); m.position.z += 0.08; }); const k = on ? 0.022 * Math.sin(t * 38) : 0; os.position.x = k; drum.scale.y = 1 + k * 9; });
  c.credit = c.BP3D.replace('Haqiqiy odam MRI', "Quloq suprasi haqiqiy odam MRI") + " Quloqning qolgan qismlari sxematik."; c.layers = [{ name: 'Quloq suprasi', parts: ['supra'], mode: 'hide' }];
};

/* ---------- ildiz ---------- */
B.ildiz = c => {
  c.cam = { pos: [4.4, 1.9, 8.6], target: [0.2, 0, 0], min: 1.8, max: 22 };
  // o'q y bo'ylab: pastda qin, tepada o'tkazuvchi zona; old chorak kesilgan
  const R = y => (y < -2.4 ? 0.95 * Math.sqrt(Math.max(0, 1 - ((-2.4 - y) / 0.95) ** 2)) : 0.95 + 0.04 * (y + 2.4)), cutA = (a) => a > -0.15 && a < Math.PI / 2 + 0.15;
  const ringCells = (id, r0, r1, y0, y1, h, m, o = {}) => { const l = [], rm = (r0 + r1) / 2, n = Math.max(6, Math.round(2 * Math.PI * rm / (o.w || 0.2))), ny = Math.round((y1 - y0) / h); for (let j = 0; j < ny; j++) for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * Math.PI * 2, aa = Math.atan2(Math.sin(a), Math.cos(a)); if (cutA(aa)) continue; const y = y0 + (j + 0.5) * h, k = Math.min(1, R(y) / 1.02), rr0 = rm * k; if (rr0 < 0.03) continue; l.push({ p: V(Math.cos(a) * rr0, y, Math.sin(a) * rr0), r: [0, -a, 0], s: [(r1 - r0) * k * 0.95, h * 0.95, 2 * Math.PI * rm * k / n * 0.95] }); } c.add(id, many(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), m, l)); return l; };
  const cm = (h, op) => op ? M(h, { op, r: 0.25, cc: 0.8, rim: 0.3 }) : T(h, { v: 0.2, f: 6 }, { r: 0.35, cc: 0.5 });
  // hujayralar kattaligi zonaga qarab: bo'linish — mayda, o'sish — cho'zilgan
  const Z = [[-3.05, -1.7, 0.13], [-1.7, 0.1, 0.4], [0.1, 3.0, 0.55]];
  const nuc = [];
  Z.forEach(([a, b, h], zi) => {
    const id = ['bolinish', 'osish', 'soruvchi'][zi];
    for (const [r0, r1] of [[0.42, 0.56], [0.56, 0.7], [0.7, 0.85]]) { const l = ringCells(zi === 0 ? id : 'postloq', r0, r1, a, b, h, cm(zi === 0 ? 0xe9d9a0 : 0xe6dcb8, zi === 0 ? 0 : 0.72)); if (zi === 0) nuc.push(...l); }
    ringCells(zi === 0 ? id : 'epidermis', 0.85, 0.98, a, b, h, cm(zi === 0 ? 0xdfcf94 : 0xd3c48e));
    if (zi) ringCells('endoderma', 0.33, 0.42, a, b, h * 0.8, cm(0xc98f4a), { w: 0.16 }); else ringCells(id, 0.12, 0.42, a, b, h, cm(0xefe0ac), { w: 0.18 });
  });
  c.add('yadro', many(new THREE.SphereGeometry(0.042, 10, 8), T(0x6a4aa0, { v: 0.2 }), nuc.map(q => ({ p: q.p.clone().multiply(V(1.0, 1, 1.0)).add(V(0, 0, 0.01)) })).concat(nuc.filter((_, i) => i % 2).map(q => ({ p: q.p.clone().add(V(0, 0.0, 0.05)) })))));
  // o'sish va so'rish zonalarini tanlash uchun yengil g'ilof
  for (const [id, a, b, h] of [['osish', -1.68, 0.08, 0xf2c14e], ['soruvchi', 0.12, 1.95, 0x5fb4e6], ['otkazuvchi', 1.98, 3.0, 0xc47f4a]]) { c.add(id, mesh(new THREE.CylinderGeometry(R(b) * 1.02, R(a) * 1.02, b - a, 40, 1, true, Math.PI / 2 + 0.2, Math.PI * 1.45), M(h, { op: 0.16, ds: true, r: 0.4, rim: 0.2 }), V(0, (a + b) / 2, 0))); }
  const capC = []; for (let i = 0; i < 420; i++) { const a = rr(Math.PI / 2 + 0.1, Math.PI * 2 - 0.1), u = Math.pow(rnd(), 0.6), y = -3.62 + u * 1.55, r = (0.98 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (-2.5 - y) / 1.15), 2))) + 0.12) * rr(0.93, 1.06); capC.push({ p: V(Math.cos(a) * r, y, Math.sin(a) * r), s: [rr(0.8, 1.2), rr(0.8, 1.3), rr(0.8, 1.2)] }); } c.add('qin', many(blob(0.115, 10, 0.012, 7, 1), T(0xb99a5a, { v: 0.35, f: 6 }, { r: 0.45, cc: 0.4 }), capC));
  c.add('qin', new THREE.Mesh(sdf((x, y, z) => smax(smax(ell(x, y, z, [0, -2.55, 0], [1.0, 1.08, 1.0]), -ell(x, y, z, [0, -2.2, 0], [0.96, 0.92, 0.96]), 0.03), Math.min(x + 0.03, z + 0.03), 0.02), [-1.1, -3.7, -1.1], [1.1, -2.2, 1.1], 56), T(0xc9ad6c, { v: 0.3 }, { r: 0.45, ds: true })));
  // markaziy silindr
  const xm = T(0xb5553a, { v: 0.2, bf: 26, b: 0.03 }, { r: 0.4 }), fm = T(0x4f86ad, { v: 0.2 }, { r: 0.35 });
  const pipe = (id, x, z, r, m, y0) => c.add(id, new THREE.Mesh(loft([V(x, y0, z), V(x, (y0 + 3.2) / 2, z), V(x, 3.2, z)], r, 90, 12, { mod: t => 1 + (id === 'ksilema' ? 0.07 * Math.sin(t * 150) : 0) }), m));
  pipe('ksilema', 0, 0, 0.085, xm, -0.7); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; pipe('ksilema', Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.06, xm, -0.4); pipe('ksilema', Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.038, xm, -0.1); const b = a + Math.PI / 4; pipe('floema', Math.cos(b) * 0.22, Math.sin(b) * 0.22, 0.045, fm, -0.9); }
  const hm = T(0xe9e2c4, { v: 0.12 }, { op: 0.88, r: 0.25, cc: 0.7 }), HP = [];
  for (let i = 0; i < 74; i++) { const a = rr(Math.PI / 2 + 0.05, Math.PI * 2 - 0.05), y = rr(0.2, 1.9), L = Math.min(1.25, (y - 0.05) * 1.7) * rr(0.8, 1.1), n = V(Math.cos(a), 0, Math.sin(a)), p = n.clone().multiplyScalar(R(y) * 0.98).setY(y), e = p.clone().addScaledVector(n, L).add(V(rr(-0.15, 0.15), rr(-0.25, 0.15), rr(-0.15, 0.15))); const pts = [e, p.clone().lerp(e, 0.5).add(V(rr(-0.06, 0.06), rr(-0.08, 0.08), rr(-0.06, 0.06))), p]; c.add('tukcha', new THREE.Mesh(loft(pts, 0.032, 20, 8, { cap: 0.06 }), hm)); if (i < 26) HP.push(new THREE.CatmullRomCurve3([...pts, n.clone().multiplyScalar(0.4).setY(y + 0.1), V(n.x * 0.06, y + 0.35, n.z * 0.06), V(n.x * 0.04, 3.2, n.z * 0.04)])); }
  const N = 78, wm = many(new THREE.SphereGeometry(0.036, 9, 7), new THREE.MeshPhysicalMaterial({ color: 0x4db8ff, emissive: 0x1a86ff, emissiveIntensity: 0.6, transparent: true, depthTest: false }), Array.from({ length: N }, () => ({ p: V(0, 0, 0) }))); wm.frustumCulled = false; c.add('suv', wm); c.parts.get('suv').anchor = V(0.02, 2.4, 0.1);
  const ob = new THREE.Object3D(); let on = true; const drops = Array.from({ length: N }, (_, i) => ({ k: i % HP.length, t: rnd() })); const step = dt => { drops.forEach((q, i) => { q.t = (q.t + dt * 0.12) % 1; HP[q.k].getPointAt(q.t, ob.position); ob.scale.setScalar(Math.min(1, q.t * 9, (1 - q.t) * 9) + 0.001); ob.updateMatrix(); wm.setMatrixAt(i, ob.matrix); }); wm.instanceMatrix.needsUpdate = true; }; step(0);
  c.actions.push({ label: "Suv so'rilishini to'xtatish", label2: "Suv so'rilishini boshlash", toggle: true, on: false, fn: a => { on = !!a.on; } }); c.ticks.push((t, dt) => { if (on) step(dt); });
  for (const [k, p] of [['bolinish', V(0.2, -2.2, 0.0)], ['osish', V(-0.9, -0.8, 0.2)], ['soruvchi', V(-0.9, 1.0, 0.3)], ['otkazuvchi', V(-0.95, 2.6, 0.3)], ['ksilema', V(0.0, 1.6, 0.1)], ['floema', V(0.1, 0.6, 0.2)], ['yadro', V(0.1, -2.6, 0.1)], ['qin', V(0, -3.55, 0)]]) c.parts.get(k).anchor = p;
};

/* ---------- qon ---------- */
B.qon = c => {
  c.cam = { pos: [0.6, 1.4, 9.4], target: [0, 0, 0], min: 1.6, max: 20 };
  const vw = (r, h, id, tis, o) => c.add(id, new THREE.Mesh(cavity(loft([V(-5, 0, 0), V(0, 0.15, 0), V(5, 0, 0)], r, 160, 44, { up: V(0, 0, 1), a0: 1.15, a1: Math.PI * 2 - 1.15 })), T(h, tis, { ds: true, ...o })));
  vw(2.32, 0xa8453d, 'devor', { v: 0.3, f: 2, bf: 6, b: 0.05 }, { r: 0.4, cc: 0.6 }); vw(2.12, 0xc9665a, 'endoteliy', { v: 0.2, f: 1.6, spot: 0.55, sc: 0x8a3a44, s0: 0.6, s1: 0.66, bf: 3, b: 0.05 }, { r: 0.28, cc: 0.85 });
  c.opt('plazma', { shell: true }); c.add('plazma', new THREE.Mesh(loft([V(-5, 0, 0), V(0, 0.15, 0), V(5, 0, 0)], 2.05, 60, 40, { up: V(0, 0, 1) }), M(0xf0d58a, { op: 0.07, r: 0.05, cc: 1, ds: true, rim: 0.12 })));
  const prof = [[0.001, 0.045], [0.12, 0.055], [0.26, 0.1], [0.38, 0.12], [0.46, 0.075], [0.48, 0], [0.46, -0.075], [0.38, -0.12], [0.26, -0.1], [0.12, -0.055], [0.001, -0.045]];
  const rg = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(p => new THREE.Vector2(...p))).getPoints(26).reverse(), 34); rg.computeVertexNormals();
  const items = [], put = (r) => { for (let k = 0; k < 400; k++) { const a = rr(0, 6.283), q = Math.sqrt(rnd()) * (1.95 - r), p = V(rr(-5, 5), Math.cos(a) * q, Math.sin(a) * q); if (!items.some(o => o.p.distanceTo(p) < (o.r + r) * 0.86)) { const it = { p, r, e: new THREE.Euler(rr(0, 6), rr(0, 6), rr(0, 6)), w: V(rr(-0.3, 0.3), rr(-0.3, 0.3), rr(-0.3, 0.3)), v: 1 - 0.55 * (q / 2) ** 2 }; items.push(it); return it; } } return null; };
  // oq qon hujayralari oldin joylashadi
  const cyt = (h, o = 0.55) => M(h, { op: o, r: 0.3, cc: 0.7, rim: 0.6, tis: { v: 0.2, f: 6, bf: 12, b: 0.04 } }), nuc = () => T(0x5a3aa0, { v: 0.35, f: 9, bf: 16, b: 0.03 }, { r: 0.45 });
  const W = [], wbc = (id, r, x, y, z, fill) => { const g = new THREE.Group(); fill(g); g.position.set(x, y, z); c.add(id, g); const it = { p: V(x, y, z), r, g, w: V(rr(-0.1, 0.1), rr(-0.15, 0.15), rr(-0.1, 0.1)), v: 0.5 }; items.push(it); W.push(it); };
  const lobes = (g, list) => { list.forEach(([x, y, z, r]) => g.add(mesh(blob(r, 20, 0.02, 6, x * 9), nuc(), V(x, y, z)))); for (let i = 1; i < list.length; i++) g.add(rod(V(...list[i - 1]), V(...list[i]), 0.045, nuc())); };
  const gran = (g, n, h, R, s) => g.add(many(new THREE.SphereGeometry(s, 8, 6), T(h, {}, { r: 0.3 }), Array.from({ length: n }, () => ({ p: V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(R * Math.cbrt(rr(0.35, 1))) }))));
  wbc('neytrofil', 0.72, -2.2, 0.55, 1.0, g => { g.add(new THREE.Mesh(blob(0.7, 40, 0.035, 5, 1), cyt(0xe9c9d6))); lobes(g, [[-0.28, 0.14, 0.12, 0.2], [0.0, 0.26, 0.2, 0.17], [0.26, 0.05, 0.18, 0.2], [0.12, -0.27, 0.14, 0.17]]); gran(g, 130, 0xc993b5, 0.6, 0.018); });
  wbc('limfotsit', 0.55, 0.35, -0.85, 1.1, g => { g.add(new THREE.Mesh(blob(0.52, 36, 0.02, 5, 3), cyt(0xaecdf0))); g.add(new THREE.Mesh(blob(0.42, 30, 0.02, 5, 2), nuc())); });
  wbc('monotsit', 0.95, 2.6, 0.45, 0.75, g => { g.add(new THREE.Mesh(blob(0.92, 44, 0.06, 3, 4), cyt(0xc3cbe0, 0.5))); g.add(new THREE.Mesh(sdf((x, y, z) => smax(ell(x, y, z, [0, 0, 0.1], [0.55, 0.42, 0.36]), -ell(x, y, z, [0, -0.42, 0.2], [0.24, 0.32, 0.5]), 0.12), [-0.65, -0.55, -0.35], [0.65, 0.55, 0.55], 50), nuc())); });
  wbc('eozinofil', 0.7, -0.35, 1.0, 0.9, g => { g.add(new THREE.Mesh(blob(0.66, 40, 0.03, 5, 6), cyt(0xf2d2c4, 0.4))); lobes(g, [[-0.2, 0.08, 0.05, 0.23], [0.22, 0.05, 0.08, 0.23]]); gran(g, 150, 0xe8562a, 0.58, 0.045); });
  wbc('bazofil', 0.66, 1.25, 1.2, 0.35, g => { g.add(new THREE.Mesh(blob(0.62, 40, 0.03, 5, 8), cyt(0xd3c3ea, 0.4))); lobes(g, [[-0.14, 0, 0.0, 0.25], [0.2, 0.06, 0.02, 0.22]]); gran(g, 95, 0x35207a, 0.55, 0.062); });
  const E = []; for (let i = 0; i < 170; i++) { const it = put(0.44); if (it) E.push(it); } const er = many(rg, T(0xb3261f, { v: 0.12, f: 3, b: 0.01, cav: 0 }, { r: 0.28, cc: 0.85, ds: true }), E.map(o => ({ p: o.p }))); er.frustumCulled = false; c.add('eritrotsit', er);
  const Tm = []; for (let i = 0; i < 70; i++) { const it = put(0.13); if (it) Tm.push(it); } const tr = many(blob(0.12, 14, 0.03, 12, 3).scale(1.2, 0.55, 1), T(0xb79ad0, { v: 0.35, f: 16, spot: 0.5, sc: 0x5a3080 }, { r: 0.4 }), Tm.map(o => ({ p: o.p }))); tr.frustumCulled = false; c.add('trombotsit', tr);
  c.parts.get('eritrotsit').anchor = V(-0.9, -0.3, 1.2); c.parts.get('trombotsit').anchor = Tm[0].p.clone(); c.parts.get('plazma').anchor = V(0.9, 0.1, 1.5); c.parts.get('devor').anchor = V(-3, 2.3, 0); c.parts.get('endoteliy').anchor = V(2.6, -1.9, -0.6);
  let on = true; const ob = new THREE.Object3D(); const step = dt => { for (const [im, L] of [[er, E], [tr, Tm]]) { L.forEach((o, i) => { o.p.x += dt * o.v * 0.75; if (o.p.x > 5) o.p.x -= 10; o.e.x += o.w.x * dt; o.e.y += o.w.y * dt; o.e.z += o.w.z * dt; ob.position.copy(o.p); ob.position.y += 0.15 * (1 - (o.p.x / 5) ** 2); ob.rotation.copy(o.e); ob.scale.setScalar(1); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.instanceMatrix.needsUpdate = true; } };
  step(0.001); c.actions.push({ label: "Qon oqimini to'xtatish", label2: 'Qon oqimini boshlash', toggle: true, on: false, fn: a => { on = !!a.on; } });
  c.ticks.push((t, dt) => { if (on) step(dt); W.forEach((o, i) => { o.g.rotation.y = 0.25 * Math.sin(t * 0.4 + i); o.g.position.y = o.p.y + 0.05 * Math.sin(t * 0.8 + i * 2); }); });
  c.layers = [{ name: 'Eritrotsitlar', parts: ['eritrotsit'], mode: 'hide' }];
};

/* ---------- oqsil sintezi ---------- */
B.oqsil = c => {
  c.cam = { pos: [0.4, 1.2, 11.4], target: [0, 0.35, 0], min: 2.4, max: 22 };
  const seq = 'AUGGCUAAAGGUUCUUAA', hx = { A: 0xe2483d, U: 0xf0a52e, G: 0x35a853, C: 0x8a5bd1 }, pr = { A: 'U', U: 'A', G: 'C', C: 'G' }, bw = 0.42, cod = bw * 3; // joylar: E = -1, P = 0, A = 1
  const bm = {}; for (const k in hx) bm[k] = T(hx[k], { v: 0.12 }, { r: 0.35, cc: 0.6 });
  const lump = (x, y, z) => 0.05 * Math.sin(x * 6.5 + 1) * Math.sin(y * 7) * Math.sin(z * 6) + 0.025 * Math.sin(x * 14) * Math.sin(y * 13 + 2) * Math.sin(z * 15);
  const opn = (d, x, y, z) => smax(d, z - 0.02, 0.05);
  c.add('katta', new THREE.Mesh(cavity(sdf((x, y, z) => opn(smax(smin(ell(x, y, z, [0, 1.35, 0], [2.25, 1.65, 1.5]), ell(x, y, z, [0.2, 2.75, -0.1], [0.7, 0.5, 0.6]), 0.4), -smin(ell(x, y, z, [0, 0.55, 0.1], [1.92, 0.95, 0.85]), cap(x, y, z, [0, 1.0, 0], [-0.2, 3.6, 0], 0.26, 0.24), 0.2), 0.08) + lump(x, y, z), x, y, z), [-2.5, -0.35, -1.7], [2.5, 3.4, 0.2], 110)), T(0x8fa3c4, { v: 0.3, f: 2.5, bf: 6, b: 0.05, spot: 0.35, sc: 0xb98a5a }, { r: 0.45, cc: 0.35 })));
  c.add('kichik', new THREE.Mesh(cavity(sdf((x, y, z) => opn(smax(ell(x, y, z, [0, -1.05, 0], [2.1, 0.85, 1.35]), -cap(x, y, z, [-3, -0.42, 0], [3, -0.42, 0], 0.27, 0.27), 0.08) + lump(x, y + 3, z), x, y, z), [-2.4, -2.1, -1.6], [2.4, 0, 0.2], 96)), T(0xc9a76a, { v: 0.3, f: 2.5, bf: 6, b: 0.05, spot: 0.35, sc: 0x7f93b5 }, { r: 0.45, cc: 0.35 })));
  const rna = new THREE.Group(); c.root.add(rna); const full = 'GACU' + seq + 'GCAUCG', off = 4, bx = i => (i - off - 1) * bw;
  c.add('irnk', new THREE.Mesh(tubeG(Array.from({ length: full.length + 2 }, (_, i) => V(bx(i - 1), -0.62 + 0.03 * Math.sin(i * 1.3), 0.1)), 0.06, 200, 9), T(0xd9dde3, {}, { r: 0.35 })), rna);
  [...full].forEach((b, i) => { const st = i >= off && i < off + 3, sp = i >= off + 15 && i < off + 18; c.add(st ? 'start' : sp ? 'stop' : 'irnk', mesh(new THREE.CapsuleGeometry(0.085, 0.2, 5, 10), bm[b], V(bx(i), -0.42, 0.1)), rna); if (st || sp) c.add(st ? 'start' : 'stop', mesh(new THREE.TorusGeometry(0.125, 0.018, 6, 20), M(st ? 0x7dffb0 : 0xff6a6a, { e: st ? 0x18a558 : 0xc22a2a, ei: 0.7 }), V(bx(i), -0.42, 0.1), [Math.PI / 2, 0, 0]), rna); });
  const aaC = [0xf2c230, 0x3fa7d6, 0xd6457a, 0x7ac74f, 0xe8833a], tm = T(0x55a59a, { v: 0.2, f: 4 }, { r: 0.35, cc: 0.6 });
  const trna = []; for (let k = 0; k < 5; k++) { const g = new THREE.Group(); // L shakli: pastda antikodon, tepada aminokislota
    g.add(new THREE.Mesh(loft(P(-0.12, 0.02, 0, -0.2, 0.35, 0.05, -0.05, 0.75, -0.05, 0.05, 1.1, 0.02), 0.075, 40, 9, { mod: t => 1 + 0.16 * Math.sin(t * 26) }), tm), new THREE.Mesh(loft(P(0.14, 0.02, 0, 0.2, 0.35, -0.05, 0.12, 0.72, 0.06, -0.02, 1.0, -0.02), 0.075, 40, 9, { mod: t => 1 + 0.16 * Math.sin(t * 26) }), tm), new THREE.Mesh(loft(P(-0.42, 1.0, -0.02, -0.2, 1.16, 0.05, 0.05, 1.12, 0, 0.12, 1.32, 0), [0.08, 0.1, 0.08, 0.05], 36, 9), tm));
    c.add('trnk', g); for (let q = 0; q < 3; q++) c.add('antikodon', mesh(new THREE.CapsuleGeometry(0.08, 0.13, 5, 10), bm[pr[seq[k * 3 + q]]], V((q - 1) * bw * 0.92, -0.1, 0)), g); c.root.add(g); trna.push(g); }
  const aa = aaC.map((h, i) => { const m = mesh(blob(0.2, 22, 0.02, 6, i), T(h, { v: 0.2 }, { r: 0.28, cc: 0.8 })); c.add('aminokislota', m); return m; });
  const links = aaC.slice(1).map(() => { const r = rod(V(0, 0, 0), V(0, 0.1, 0), 0.05, M(0xf5f5f0, { r: 0.3, e: 0x8a8a80, ei: 0.25 })); c.add('peptid', r); return r; });
  // holat: s — nechta aminokislota ulangan (0..5); u — oqib boruvchi qiymat
  let s = 1, u = 1, auto = false, wait = 0; const names = ['Met', 'Ala', 'Lys', 'Gly', 'Ser'];
  const ease = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, tip = V(0.12, 1.5, 0);
  const pose = x => { // x = n + f: n-kodon P joyida; f 0..0.45 yangi tRNK A ga keladi, 0.45..0.6 bog', 0.6..1 siljish
    const n = Math.floor(x + 1e-6), f = x - n, sh = ease((f - 0.6) / 0.4); rna.position.x = -(n - 1 + sh) * cod; c.parts.get('start').anchor?.setX(rna.position.x); c.parts.get('stop').anchor?.setX(rna.position.x + 5 * cod);
    trna.forEach((g, k) => { const slot = k - (n - 1) - sh; let y = -0.1, X = slot * cod, z = 0.12, vis = true; if (slot > 1.001 || (slot > 0.4 && f < 0.001 && k >= n)) { vis = false; } if (k === n && f < 0.45) { const a = ease(f / 0.45); X = cod + (1 - a) * 2.2; y = -0.1 + (1 - a) * 1.3; z = 0.12 + (1 - a) * 1.4; vis = f > 0.01; } if (slot < -1) { const a = Math.min(1, -slot - 1); X = -cod - a * 2.0; y = -0.1 + a * 1.0; z = 0.12 + a * 1.2; vis = a < 0.98; } g.visible = vis; g.position.set(X, y, z); g.scale.setScalar(vis ? 1 : 0.001); });
    const joined = n + (f > 0.45 ? 1 : 0), hold = Math.min(4, joined - 1), base = trna[hold].position.clone().add(tip);
    aa.forEach((m, k) => { m.visible = k < joined || (k === n && f > 0.01 && f <= 0.45); m.scale.setScalar(m.visible ? 1 : 0.001); if (!m.visible) return; if (k >= joined) { m.position.copy(trna[k].position).add(tip); return; } const j = hold - k, g = f > 0.45 && f < 0.6 && k < hold ? ease((f - 0.45) / 0.15) : 1, tgt = base.clone().lerp(V(-0.1 - 0.03 * j, 1.55, 0.1), Math.min(1, j * 0.5)).add(V(0.12 * Math.sin(j * 1.8), 0.38 * j, 0.1 * Math.cos(j * 1.8))); if (g < 1) { const pj = j - 1, pb = trna[hold - 1].position.clone().add(tip), pt = pb.lerp(V(-0.1 - 0.03 * pj, 1.55, 0.1), Math.min(1, pj * 0.5)).add(V(0.12 * Math.sin(pj * 1.8), 0.38 * pj, 0.1 * Math.cos(pj * 1.8))); m.position.lerpVectors(pt, tgt, g); } else m.position.copy(tgt); });
    links.forEach((r, k) => { const v = k + 1 < joined; r.visible = v; if (!v) return; const a = aa[k].position, b = aa[k + 1].position, q = b.clone().sub(a), L = q.length() || 0.01; r.position.copy(a).addScaledVector(q, 0.5); r.quaternion.setFromUnitVectors(V(0, 1, 0), q.normalize()); r.scale.set(0.05, L, 0.05); });
  };
  const nm = () => { c.actions[0].label = s >= 5 ? 'Stop-kodon: qaytadan boshlash' : `Keyingi aminokislota (${names[s]})`; if (c.relabel) c.relabel(); };
  c.actions.push({ label: 'Keyingi aminokislota (Ala)', fn: () => { auto = false; if (s >= 5) { s = 1; u = 1; } else s++; nm(); } }); c.actions.push({ label: "To'liq ko'rsatish", fn: () => { s = 1; u = 1; auto = true; wait = 0; nm(); } });
  let last = -1; c.ticks.push((t, dt) => { if (auto && u === s) { wait += dt; if (wait > 0.6) { wait = 0; if (s < 5) { s++; nm(); } else auto = false; } } if (u < s) u = Math.min(s, u + dt * 0.45); if (u !== last) { pose(u >= 5 ? 4.9999 : u); last = u; } });
  pose(1); for (const [k, p] of [['peptid', V(-0.1, 2.0, 0.1)], ['aminokislota', V(0.12, 1.45, 0.1)], ['antikodon', V(0, -0.2, 0.2)], ['trnk', V(0, 0.6, 0.15)], ['start', V(0, -0.42, 0.1)], ['stop', V(5 * cod, -0.42, 0.1)], ['irnk', V(-2.6, -0.5, 0.1)], ['katta', V(1.7, 1.9, 0)], ['kichik', V(1.4, -1.3, 0)]]) c.parts.get(k).anchor = p;
};

/* ---------- mitoxondriya va xloroplast ---------- */
B.organoid = c => {
  c.cam = { pos: [0.6, 3.2, 10.6], target: [0, 0, 0], min: 1.8, max: 22 };
  const shell = (cx, r, k) => (x, y, z) => smax(Math.abs(ell(x, y, z, [cx, 0, 0], r)) - k, z - 0.1, 0.02);
  // mitoxondriya (chapda)
  const mx = -2.55, mr = [2.0, 1.12, 1.05];
  c.add('m_tashqi', new THREE.Mesh(sdf(shell(mx, mr, 0.035), [mx - 2.15, -1.25, -1.2], [mx + 2.15, 1.25, 0.25], 110), T(0xc9743a, { v: 0.2, f: 3, bf: 9, b: 0.02 }, { r: 0.32, cc: 0.7, ds: true })));
  const inner = (x, y, z) => ell(x, y, z, [mx, 0, 0], [1.84, 0.97, 0.9]);
  const crista = (x, y) => { let d = 9; for (let i = 0; i < 9; i++) { const X = mx - 1.42 + i * 0.355, s = i % 2 ? 1 : -1, w = 0.06 * Math.sin(y * 4 + i * 2); d = Math.min(d, smax(Math.abs(x - X - w) - 0.07, -s * y - 0.42, 0.04)); } return d; };
  c.add('krista', new THREE.Mesh(cavity(sdf((x, y, z) => { const o = inner(x, y, z), body = Math.min(Math.abs(o) - 0.035, smax(Math.abs(crista(x, y)) - 0.024, o, 0.03)); return smax(smax(body, z - 0.08, 0.02), o - 0.04, 0.01); }, [mx - 1.95, -1.05, -1], [mx + 1.95, 1.05, 0.2], 150)), T(0xe39a5c, { v: 0.2, f: 4, bf: 14, b: 0.02 }, { r: 0.35, cc: 0.6, ds: true })));
  c.add('matriks', new THREE.Mesh(sdf((x, y, z) => smax(smax(inner(x, y, z) + 0.06, z + 0.5, 0.02), -crista(x, y) + 0.03, 0.02), [mx - 1.9, -1, -1], [mx + 1.9, 1, -0.3], 90), T(0xf0d3a4, { v: 0.3, f: 7, bf: 20, b: 0.04 }, { r: 0.55 })));
  // xloroplast (o'ngda)
  const cx = 2.6, cr = [2.15, 1.18, 1.1];
  c.add('x_tashqi', new THREE.Mesh(sdf((x, y, z) => { const o = ell(x, y, z, [cx, 0, 0], cr); return smax(Math.min(Math.abs(o) - 0.028, Math.abs(o + 0.13) - 0.028), z - 0.1, 0.02); }, [cx - 2.3, -1.3, -1.25], [cx + 2.3, 1.3, 0.25], 130), T(0x5a9a3a, { v: 0.2, f: 3, bf: 9, b: 0.02 }, { r: 0.3, cc: 0.75, ds: true })));
  c.add('stroma', new THREE.Mesh(sdf((x, y, z) => smax(ell(x, y, z, [cx, 0, 0], [1.98, 1.02, 0.94]), z + 0.45, 0.02), [cx - 2.05, -1.1, -1], [cx + 2.05, 1.1, -0.3], 80), T(0xb5d68a, { v: 0.25, f: 6, bf: 20, b: 0.04 }, { r: 0.55 })));
  const gm = T(0x2c7a2a, { v: 0.2, f: 9, bf: 24, b: 0.012 }, { r: 0.38, cc: 0.5 }), st = [], GX = [[-1.35, -0.12, 5], [-0.75, 0.2, 7], [-0.12, -0.15, 9], [0.52, 0.18, 8], [1.15, -0.1, 6]], lam = T(0x4f9a44, { v: 0.2 }, { r: 0.4, ds: true });
  for (const [x, y, n] of GX) for (let i = 0; i < n; i++) st.push({ p: V(cx + x, y + (i - (n - 1) / 2) * 0.115, -0.12), s: [1, 1, 1] }); c.add('grana', many(new THREE.CylinderGeometry(0.255, 0.255, 0.085, 30), gm, st));
  for (let i = 0; i < GX.length - 1; i++) for (const q of [-0.17, 0.06, 0.26]) { const a = GX[i], b = GX[i + 1]; c.add('lamella', new THREE.Mesh(loft([V(cx + a[0] + 0.22, a[1] + q, -0.12), V(cx + (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + q + 0.03, -0.12), V(cx + b[0] - 0.22, b[1] + q, -0.12)], 0.17, 16, 12, { up: V(0, 0, 1), flat: 0.15 }), lam)); }
  for (const [x, y] of [[-1.55, 0.35], [0.2, 0.72], [1.55, 0.25]]) c.add('kraxmal', mesh(blob(0.15, 22, 0.012, 5, x), T(0xf4efe0, { v: 0.1 }, { r: 0.3, cc: 0.5 }), V(cx + x, y, -0.15), null, [1.4, 0.9, 0.9]));
  const ring = (x, y, r, z = -0.2) => { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; pts.push(V(x + Math.cos(a) * r * (1 + 0.25 * Math.sin(a * 5)), y + Math.sin(a) * r * (0.7 + 0.2 * Math.sin(a * 7)), z + 0.03 * Math.sin(a * 6))); } c.add('dnk', new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 180, 0.02, 7, true), T(0x4a63c8, {}, { r: 0.3, cc: 0.6 }))); };
  ring(mx + 0.18, 0.1, 0.13, -0.1); ring(mx - 1.05, -0.12, 0.12, -0.1); ring(cx - 0.42, -0.72, 0.17); ring(cx + 0.85, 0.72, 0.15);
  const rb = []; for (let i = 0; i < 90; i++) { const x = mx + rr(-1.5, 1.5), y = rr(-0.7, 0.7); if (inner(x, y, -0.1) < -0.12 && crista(x, y) > 0.06) rb.push({ p: V(x, y, rr(-0.35, 0.02)) }); } for (let i = 0; i < 80; i++) { const x = cx + rr(-1.7, 1.7), y = rr(-0.9, 0.9); if (ell(x, y, 0, [cx, 0, 0], [1.9, 0.95, 1]) < 0) rb.push({ p: V(x, y, -0.4) }); } c.add('ribosoma', many(new THREE.SphereGeometry(0.03, 8, 6), T(0x6b4226, {}), rb));
  const syn = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { const s = i % 2 ? 1 : -1, y = s * (0.75 - k * 0.2), X = mx - 1.42 + i * 0.355 + 0.06 * Math.sin(y * 4 + i * 2); if (inner(X, y, 0.05) < -0.08) for (const q of [-1, 1]) syn.push({ p: V(X + q * 0.095, y, 0.06), d: V(q, 0, 0) }); }
  c.add('atf_sintaza', many(new THREE.SphereGeometry(0.034, 9, 7).translate(0, 0.045, 0), T(0x3f7fc4, {}, { r: 0.3, cc: 0.6 }), syn)); c.add('atf_sintaza', many(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 6), T(0x3f7fc4, {}), syn));
  // kirim-chiqim: xloroplast CO2 + H2O → glyukoza + O2; mitoxondriya glyukoza + O2 → CO2 + H2O + ATF
  const mk = (id, h, path, n, r, g) => { const cv = new THREE.CatmullRomCurve3(path), it = Array.from({ length: n }, (_, i) => i / n), m = many(g || new THREE.SphereGeometry(r, 12, 9), M(h, { e: h, ei: 0.35, r: 0.25 }), it.map(() => ({ p: V(0, 0, 0) }))), o = new THREE.Object3D(); m.frustumCulled = false; c.add(id, m); return dt => { it.forEach((t, i) => { it[i] = t = (t + dt * 0.12) % 1; cv.getPointAt(t, o.position); o.position.y += 0.06 * Math.sin(i * 2.3); o.scale.setScalar(Math.min(1, t * 8, (1 - t) * 8) + 0.001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; };
  const S = [mk('kislorod', 0xff5a4a, P(cx - 0.6, 0.3, 0.3, 1.2, 1.7, 0.6, -0.4, 1.8, 0.6, mx + 0.6, 0.4, 0.3), 9, 0.062), mk('glyukoza', 0xffffff, P(cx - 0.9, -0.4, 0.3, 0.9, -1.5, 0.6, -0.6, -1.6, 0.6, mx + 0.7, -0.4, 0.3), 7, 0.1, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6)),
    mk('co2', 0x7a8bb5, P(mx - 0.2, 0.5, 0.3, -2.2, 2.4, 0.5, 1.5, 2.6, 0.5, cx + 0.5, 0.5, 0.3), 9, 0.066), mk('atf', 0xffd23f, P(mx - 0.4, 0, 0.35, mx - 1.4, -0.9, 0.9, mx - 2.2, -1.9, 1.1), 8, 0.075, new THREE.OctahedronGeometry(0.085)), mk('nur', 0xfff07a, P(cx + 2.4, 3.0, 1.2, cx + 1.3, 1.6, 0.7, cx + 0.2, 0.2, 0.2), 8, 0.05)];
  let on = true; S.forEach(f => f(0.001)); c.actions.push({ label: "Jarayonni to'xtatish", label2: 'Jarayonni boshlash', toggle: true, on: false, fn: a => { on = !!a.on; } }); c.ticks.push((t, dt) => { if (on) S.forEach(f => f(dt)); });
  for (const [k, p] of [['kislorod', V(0.3, 1.8, 0.6)], ['glyukoza', V(0.1, -1.6, 0.6)], ['co2', V(-0.3, 2.6, 0.5)], ['atf', V(mx - 1.5, -1.0, 0.9)], ['nur', V(cx + 1.4, 1.7, 0.7)], ['m_tashqi', V(mx - 1.9, 0.3, 0)], ['x_tashqi', V(cx + 2.0, 0.4, 0)], ['krista', V(mx + 0.9, 0.3, 0.05)], ['matriks', V(mx + 0.5, -0.4, -0.3)], ['stroma', V(cx + 1.2, -0.65, -0.3)], ['atf_sintaza', V(mx - 0.6, 0.2, 0.08)], ['ribosoma', V(cx + 0.3, -0.75, -0.3)], ['dnk', V(cx - 0.42, -0.72, -0.2)], ['grana', V(cx - 0.12, -0.15, 0.1)], ['lamella', V(cx + 0.2, 0.05, 0)]]) c.parts.get(k).anchor = p;
  c.real = { m_tashqi: 0xd3cdbf, krista: 0xddd8cb, matriks: 0xe6e2d8, x_tashqi: 0x7fae5c, stroma: 0xdfe8cf, dnk: 0xcfcabc, ribosoma: 0xb5b0a2, atf_sintaza: 0xc4bfb2 };
};

export default B;
