// Mikroolam va o'simliklar: barg, gul, bakteriya va bakteriofag, hujayra membranasi, mitoz.
import * as THREE from 'three';
import { V, rnd, rr, M, T, mesh, tubeG, blob, rod, smin, smax, ell, cap, sdf, loft, many, P } from './kit.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const B = {};
const col = (h) => new THREE.Color(h);

/* ---------- barg kesimi ---------- */
B.barg = c => {
  c.cam = { pos: [5.2, 3.6, 9], target: [0, -0.1, 0], min: 2.2, max: 22 };
  const W = 3.1, D = 1.6, clear = { op: 0.42, r: 0.15, cc: 1, rim: 0.35 };
  const surf = mesh(new THREE.BoxGeometry(W * 2, 0.07, D * 2, 60, 1, 30), T(0x6fa03a, { v: 0.25, f: 3, bf: 6, b: 0.02 }, { op: 0.75, r: 0.12, cc: 1 }), V(0, 1.87, 0)); c.opt('kutikula', { shell: true }); c.add('kutikula', surf);
  const cells = (id, y, h, sx, sz, m, o = {}) => { const l = [], nx = Math.round(W * 2 / sx), nz = Math.round(D * 2 / sz); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W + (i + 0.5) * 2 * W / nx, z = -D + (j + 0.5) * 2 * D / nz; if (o.skip && o.skip(x, z)) continue; l.push({ p: V(x + (o.j ? rr(-o.j, o.j) : 0), y, z), s: [W * 2 / nx * 0.97, h * rr(0.93, 1), D * 2 / nz * 0.97] }); } c.add(id, many(new RoundedBoxGeometry(1, 1, 1, 2, 0.16), m, l)); return l; };
  c.opt('ustki', { shell: true });
  cells('ustki', 1.62, 0.42, 0.56, 0.54, M(0xc4e296, clear));
  const pal = cells('ustunsimon', 0.72, 1.32, 0.33, 0.33, M(0x9ccf6a, { ...clear, op: 0.3 }), { skip: () => false });
  const ch = []; for (const q of pal) for (let k = 0; k < 9; k++) { const a = rr(0, 6.28); ch.push({ p: V(q.p.x + Math.cos(a) * 0.115, q.p.y - 0.52 + k * 0.128, q.p.z + Math.sin(a) * 0.115), d: V(Math.cos(a), 0, Math.sin(a)) }); }
  const sp = []; for (let i = 0; i < 230; i++) { const p = V(rr(-W + 0.2, W - 0.2), rr(-1.2, -0.12), rr(-D + 0.2, D - 0.2)); if (Math.hypot(p.x - 0.2, p.y + 0.5) < 0.72 || (Math.abs(p.x + 1.7) < 0.45 && p.y < -0.75 && p.z > 0.7) || (Math.abs(p.x - 2) < 0.45 && p.y < -0.75 && p.z > 0.7) || sp.some(q => q.p.distanceTo(p) < 0.36)) continue; sp.push({ p, s: [rr(0.8, 1.3), rr(0.8, 1.1), rr(0.8, 1.25)], r: [0, rr(0, 3), rr(-0.4, 0.4)] }); }
  c.add('bulut', many(blob(0.225, 14, 0.035, 5, 3), M(0x9bcf72, { ...clear, op: 0.34 }), sp));
  for (const q of sp) for (let k = 0; k < 9; k++) { const u = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(); ch.push({ p: q.p.clone().addScaledVector(u, 0.19), d: u }); }
  c.add('xloroplast', many(new THREE.SphereGeometry(0.058, 7, 5).scale(1, 0.45, 1), T(0x2c7a1f, { v: 0.2, f: 20 }, { r: 0.4, cc: 0.5 }), ch));
  const sto = [[-1.7, 1.15], [2.0, 1.15], [-0.6, -0.4], [1.2, -0.9], [-2.4, -0.9]], near = (x, z) => sto.some(([a, b]) => Math.hypot(x - a, z - b) < 0.42);
  cells('pastki', -1.45, 0.34, 0.52, 0.52, M(0xb9dc86, clear), { skip: near });
  const gm = T(0x7fb84f, { v: 0.25, f: 8 }, { op: 0.88, r: 0.2, cc: 0.9 }), gs = [];
  for (const [x, z] of sto) for (const s of [-1, 1]) { const g = mesh(loft(P(-0.27, 0, 0, -0.14, 0, 0.1, 0.14, 0, 0.1, 0.27, 0, 0), [0.075, 0.1, 0.1, 0.075], 30, 16, { cap: 0.08 }), gm, V(x, -1.45, z)); g.scale.z = s; g.userData.s = s; c.add('ogizcha', g); for (let k = 0; k < 5; k++) c.add('ogizcha', mesh(new THREE.SphereGeometry(0.03, 8, 6), T(0x2c7a1f, {}), V(-0.16 + k * 0.08, 0.05, 0.1), null), g); gs.push(g); }
  let op = 1, want = 1; c.actions.push({ label: "Og'izchalarni yopish", label2: "Og'izchalarni ochish", toggle: true, on: false, fn: a => { want = a.on ? 1 : 0; } });
  // tomir (o'tkazuvchi bog'lam)
  const xy = [], fl = []; for (let i = 0; i < 26; i++) { const a = rr(0, Math.PI), r = Math.sqrt(rnd()) * 0.42; xy.push([0.2 + Math.cos(a) * r, -0.42 + Math.sin(a) * r * 0.85, rr(0.05, 0.09)]); } for (let i = 0; i < 30; i++) { const a = rr(Math.PI, Math.PI * 2), r = Math.sqrt(rnd()) * 0.42; fl.push([0.2 + Math.cos(a) * r, -0.52 + Math.sin(a) * r * 0.75, rr(0.035, 0.06)]); }
  const pipe = (id, list, h) => list.forEach(([x, y, r]) => c.add(id, mesh(new THREE.CylinderGeometry(r, r, D * 2 + 0.06, 14, 1, true), T(h, { v: 0.2, f: 8 }, { r: 0.35, ds: true }), V(x, y, 0), [Math.PI / 2, 0, 0])));
  pipe('ksilema', xy, 0xb85a3a); pipe('floema', fl, 0x5f8fae);
  const bs = []; for (let i = 0; i < 18; i++) for (let j = 0; j < 9; j++) { const a = i / 18 * 6.283; bs.push({ p: V(0.2 + Math.cos(a) * 0.58, -0.47 + Math.sin(a) * 0.52, -D + 0.18 + j * 0.355) }); } c.add('qin', many(new THREE.SphereGeometry(0.11, 12, 8).scale(1, 1, 1.6), M(0xcfe3a8, { ...clear, op: 0.5 }), bs));
  const drops = [], gas = []; const im = (id, h, n, arr) => { const m = many(new THREE.SphereGeometry(0.045, 10, 8), M(h, { e: h, ei: 0.35, r: 0.2 }), Array.from({ length: n }, (_, i) => { arr.push({ k: i % 2, t: rnd(), x: rr(-0.1, 0.1), z: rr(-0.05, 0.05) }); return { p: V(0, 0, 0) }; })); m.frustumCulled = false; c.add(id, m); return m; };
  const m1 = im('co2', 0xd64545, 24, gas), m2 = im('suv', 0x3aa0ff, 24, drops), ob = new THREE.Object3D();
  c.parts.get('co2').anchor = V(-1.75, -2.1, 1.15); c.parts.get('suv').anchor = V(2.05, -2.1, 1.15);
  c.ticks.push((t, dt) => { op += (want - op) * Math.min(1, dt * 2.5); gs.forEach(g => { g.scale.z = g.userData.s * (0.62 + 0.5 * op); });
    for (const [m, arr, dir] of [[m1, gas, 1], [m2, drops, -1]]) { arr.forEach((q, i) => { q.t = (q.t + dt * 0.25 * op) % 1; const u = dir > 0 ? q.t : 1 - q.t, sx = q.k ? 2.0 : -1.7; ob.position.set(sx + q.x * (1 + 3 * Math.abs(u - 0.5)), -2.5 + u * 1.9, 1.15 + q.z); ob.scale.setScalar(op < 0.15 && u > 0.45 ? 0.001 : Math.min(1, u * 8, (1 - u) * 8) + 0.001); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix); }); m.instanceMatrix.needsUpdate = true; } });
  c.layers = [{ name: 'Kutikula va ustki epidermis', parts: ['kutikula', 'ustki'], mode: 'hide' }, { name: 'Ustunsimon to‘qima', parts: ['ustunsimon'], mode: 'hide' }];
};

/* ---------- gul ---------- */
B.gul = c => {
  c.cam = { pos: [2.4, 4.0, 7.6], target: [0, 0.35, 0], min: 1.6, max: 18 };
  const petal = (L, Wd, cup) => { const pos = [], ind = [], n = 34, k = 26, cl = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const t = i / n, v = j / k * 2 - 1, w = Wd * Math.pow(Math.sin(Math.min(1, t * 0.97 + 0.03) * Math.PI * 0.86), 0.75) * (1 - 0.12 * Math.max(0, t - 0.85) / 0.15 * (1 - Math.abs(v))), x = v * w, y = cup * (t * t * 0.55 + v * v * 0.28 * (1 - t * 0.4)) + 0.035 * Math.sin(v * 5 + t * 6) * t, z = 0.18 + t * L; pos.push(x, y, z); const q = col(0xf6e3ea).lerp(col(0xd98aa8), Math.max(0, 0.55 - t) * 1.2 + 0.18 * Math.pow(Math.abs(Math.sin(v * 9)), 8)); cl.push(q.r, q.g, q.b); if (i < n && j < k) { const a = i * (k + 1) + j; ind.push(a, a + 1, a + k + 1, a + 1, a + k + 2, a + k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ind); g.computeVertexNormals(); return g; };
  const pm = T(0xffffff, { v: 0.07, f: 3, bf: 12, b: 0.012 }, { vcol: true, ds: true, r: 0.55, cc: 0.08, sh: 0.5, shc: 0xffffff });
  c.opt('gultoj', { shell: true });
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(petal(2.1, 0.92, 1.0 + rr(-0.1, 0.1)), pm)); g.rotation.y = i / 5 * Math.PI * 2; g.position.y = 0.1 + (i % 2) * 0.03; c.add('gultoj', g); }
  const gm = T(0x5f8f35, { v: 0.25, f: 5, b: 0.012 }, { r: 0.45, ds: true });
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.add(mesh(petal(1.0, 0.36, 0.15), gm)); g.rotation.y = (i + 0.5) / 5 * Math.PI * 2; g.position.y = -0.05; g.children[0].rotation.x = 0.35; c.add('gulkosa', g); }
  c.add('gulorni', new THREE.Mesh(loft(P(0, -0.75, 0, 0, -0.45, 0, 0, -0.1, 0, 0, 0.12, 0), [0.1, 0.17, 0.4, 0.34], 40, 28), gm));
  c.add('gulband', new THREE.Mesh(loft(P(0, -0.7, 0, 0.05, -1.6, 0.05, 0.3, -2.8, 0.1), [0.1, 0.085, 0.09], 40, 14), gm));
  const fm = T(0xf3e6d2, { v: 0.1 }, { r: 0.4 }), an = T(0xd9a21f, { v: 0.25, f: 14, bf: 30, b: 0.02 }, { r: 0.6 }), pol = [];
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + rr(-0.1, 0.1), L = rr(0.85, 1.25), r = rr(0.62, 0.95), p = V(Math.cos(a) * r, 0.12 + L, Math.sin(a) * r); c.add('chang_ip', new THREE.Mesh(loft([V(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3), V(Math.cos(a) * r * 0.7, 0.12 + L * 0.55, Math.sin(a) * r * 0.7), p], [0.024, 0.018, 0.014], 22, 7), fm)); const g = new THREE.Group(); for (const s of [-1, 1]) g.add(mesh(new THREE.CapsuleGeometry(0.05, 0.11, 6, 12), an, V(s * 0.045, 0, 0))); g.position.copy(p); g.rotation.set(rr(-0.5, 0.5), -a, rr(-0.3, 0.3)); c.add('changdon', g); for (let k = 0; k < 9; k++) pol.push({ p: p.clone().add(V(rr(-0.11, 0.11), rr(-0.12, 0.12), rr(-0.11, 0.11))) }); }
  c.add('chang', many(new THREE.SphereGeometry(0.014, 8, 6), M(0xf6cf4a, { r: 0.6 }), pol));
  const ov = (x, y, z) => ell(x, y, z, [0, 0.35, 0], [0.3, 0.38, 0.3]);
  c.add('tuguncha', new THREE.Mesh(sdf((x, y, z) => smax(smax(ov(x, y, z), -ell(x, y, z, [0, 0.33, 0], [0.2, 0.26, 0.2]), 0.02), -Math.max(-(z - 0.04), Math.hypot(x, (y - 0.33) * 0.8) - 0.235), 0.02), [-0.4, -0.1, -0.4], [0.4, 0.85, 0.4], 60), T(0x7fa844, { v: 0.2, f: 6 }, { r: 0.35, cc: 0.4, ds: true })));
  c.add('urugkurtak', mesh(blob(0.115, 22, 0.006, 6, 1), T(0xf3efdc, { v: 0.12 }, { r: 0.25, cc: 0.8 }), V(0, 0.31, 0.02), null, [0.85, 1.25, 0.85])); c.add('urugkurtak', rod(V(0, 0.44, 0), V(0, 0.58, 0), 0.02, T(0xdfe6b8, {})));
  c.add('ustuncha', new THREE.Mesh(loft(P(0, 0.68, 0, 0.01, 1.1, 0, 0, 1.62, 0), [0.075, 0.045, 0.055], 34, 12), T(0xa9c46a, { v: 0.1 })));
  c.add('tumshuqcha', new THREE.Mesh(sdf((x, y, z) => ell(x, y, z, [0, 1.68, 0], [0.13, 0.075, 0.13]) + 0.012 * Math.sin(x * 70) * Math.sin(z * 70), [-0.2, 1.55, -0.2], [0.2, 1.82, 0.2], 40), T(0xc9cf5a, { v: 0.2 }, { r: 0.15, cc: 1 })));
  // changlanish: chang donasi tumshuqchaga tushadi, chang nayi o'sadi
  const tube = new THREE.Mesh(tubeG(P(0.03, 1.74, 0.02, 0.02, 1.3, 0.02, 0.01, 0.8, 0.04, 0, 0.5, 0.05, 0, 0.42, 0.04), 0.014, 120, 7), M(0xff8a1f, { e: 0xff5a00, ei: 0.6 })); tube.material.depthTest = false; tube.renderOrder = 5; c.add('chang_nayi', tube); tube.geometry.setDrawRange(0, 0);
  const gr = mesh(new THREE.SphereGeometry(0.035, 14, 10), M(0xf6cf4a, { r: 0.5 })); c.add('chang', gr); gr.visible = false; let T0 = -1; const from = V(0.9, 1.35, 0.3);
  c.parts.get('chang_nayi').anchor = V(0, 1.15, 0.03);
  c.actions.push({ label: 'Changlanishni ko‘rish', fn: () => { T0 = 0; } });
  c.ticks.push((t, dt) => { if (T0 < 0) return; T0 += dt; gr.visible = true; const k = Math.min(1, T0 / 1.8); gr.position.copy(from).lerp(V(0.03, 1.77, 0.02), k).add(V(0, Math.sin(k * Math.PI) * 0.7, 0)); const n = tube.geometry.index.count; tube.geometry.setDrawRange(0, Math.floor(n * Math.min(1, Math.max(0, (T0 - 1.9) / 3)) / 6) * 6); });
  c.layers = [{ name: 'Gultojbarglar', parts: ['gultoj'], mode: 'hide' }, { name: 'Changchilar', parts: ['chang_ip', 'changdon', 'chang'], mode: 'hide' }];
};

/* ---------- bakteriya va bakteriofag ---------- */
B.bakteriya = c => {
  c.cam = { pos: [2.6, 3.0, 9.2], target: [0.2, 0.1, 0], min: 1.8, max: 22 };
  const rodF = (r, L) => (x, y, z) => cap(x, y, z, [-L, 0, 0], [L, 0, 0], r, r);
  const cutF = (f, k, zc) => (x, y, z) => smax(Math.abs(f(x, y, z)) - k, -Math.max(-(z - zc), Math.abs(x) - 1.75, Math.abs(y) - 0.86), 0.02);
  const lay = (id, r, k, h, o = {}, zc = 0) => c.add(id, new THREE.Mesh(sdf(cutF(rodF(r, 1.55), k, zc), [-3, -1.5, -1.5], [3, 1.5, 1.5], 130), T(h, { v: 0.2, f: 4, bf: 18, b: 0.02 }, { r: 0.35, cc: 0.6, ds: true, ...o })));
  lay('kapsula', 1.24, 0.05, 0xb9d3c4, { op: 0.32, cc: 1, r: 0.12 }); lay('devor', 1.12, 0.055, 0x6f9a58); lay('membrana', 1.0, 0.04, 0xd9a34a);
  c.opt('kapsula', { shell: true }); c.opt('devor', { shell: true });
  c.add('sitoplazma', new THREE.Mesh(sdf((x, y, z) => smax(rodF(0.95, 1.55)(x, y, z), z + 0.25, 0.02), [-2.7, -1.1, -1.1], [2.7, 1.1, 0], 80), T(0xd8cda6, { v: 0.25, f: 6, bf: 26, b: 0.03 }, { r: 0.5 })));
  const nu = []; for (let i = 0; i < 170; i++) { const a = i / 170 * Math.PI * 2; nu.push(V(1.15 * Math.cos(a) + 0.28 * Math.sin(a * 17), 0.36 * Math.sin(a) + 0.2 * Math.cos(a * 23), 0.0 + 0.13 * Math.sin(a * 29))); }
  c.add('nukleoid', new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nu, true), 1500, 0.028, 6, true), T(0x4a63b8, { v: 0.15 }, { r: 0.3, cc: 0.7 })));
  for (const [x, y] of [[1.75, 0.38], [-1.75, -0.35], [1.6, -0.5]]) c.add('plazmida', mesh(new THREE.TorusGeometry(0.17, 0.024, 8, 40), T(0xc23a6a, {}, { r: 0.3, cc: 0.7 }), V(x, y, 0.02), [0.35, 0.3, 0]));
  const rb = []; while (rb.length < 420) { const p = V(rr(-2.4, 2.4), rr(-0.88, 0.88), rr(-0.2, 0.05)); if (rodF(0.9, 1.55)(p.x, p.y, 0) < 0 && Math.hypot(p.x / 1.5, p.y / 0.55) > 1) rb.push({ p }); } c.add('ribosoma', many(new THREE.SphereGeometry(0.036, 8, 6), T(0x7a4a2e, {}), rb));
  const pl = []; for (let i = 0; i < 260; i++) { const x = rr(-2.2, 2.2), a = rr(0.6, Math.PI * 2 - 0.6), n = V(Math.abs(x) > 1.55 ? Math.sign(x) * (Math.abs(x) - 1.55) * 1.2 : 0, Math.sin(a), Math.cos(a)).normalize(); pl.push({ p: V(Math.max(-1.55, Math.min(1.55, x)), 0, 0).addScaledVector(n, 1.2), d: n, s: [1, rr(0.7, 1.25), 1] }); } c.add('pili', many(new THREE.CylinderGeometry(0.009, 0.011, 0.55, 5).translate(0, 0.27, 0), M(0xc9d3b0, { r: 0.4 }), pl));
  const fg = new THREE.Group(); [[0, 0.1, 0], [0.12, -0.35, 0.3], [0.1, 0.35, -0.35]].forEach(([, y, z], q) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(V(-i * 0.115, y + Math.sin(i * 0.5 + q) * 0.2 * Math.min(1, i / 5), z + Math.cos(i * 0.5 + q) * 0.2 * Math.min(1, i / 5))); const f = mesh(tubeG(pts, 0.032, 200, 8), T(0xb7a56a, {}, { r: 0.35, cc: 0.5 }), V(-2.72, 0, 0)); fg.add(f); }); c.add('xivchin', fg);
  c.ticks.push(t => { fg.children.forEach((f, i) => { f.rotation.x = Math.sin(t * 2 + i) * 0.35; }); });
  // T4 bakteriofaglar
  const phage = (p, d, s) => { const g = new THREE.Group(), cm = T(0x4f8fb0, { v: 0.15, b: 0.01 }, { r: 0.25, cc: 0.9 }), tm = T(0xc9b36a, { v: 0.1 }), lm = M(0xa9b6c4, { r: 0.35 }); cm.flatShading = true;
    g.add(mesh(new THREE.IcosahedronGeometry(0.3, 0), cm, V(0, 1.12, 0), [0, 0.3, 0.55], [1, 1.25, 1]), mesh(loft(P(0, 0.18, 0, 0, 0.5, 0, 0, 0.82, 0), 0.085, 60, 16, { mod: t => 1 + 0.1 * Math.sin(t * 80) }), tm), mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 6), tm, V(0, 0.16, 0)), mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), tm, V(0, 0.84, 0)));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, k = V(Math.cos(a) * 0.42, 0.5, Math.sin(a) * 0.42), e = V(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); g.add(rod(V(Math.cos(a) * 0.14, 0.16, Math.sin(a) * 0.14), k, 0.012, lm), rod(k, e, 0.012, lm)); }
    g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); g.scale.setScalar(s); c.add('fag', g); return g; };
  phage(V(0.4, 1.2, 0.1), V(0.05, 1, 0.1), 0.8); phage(V(-1.2, 1.16, -0.25), V(-0.15, 1, -0.2), 0.8); phage(V(2.55, 0.65, 0.25), V(0.85, 0.7, 0.2), 0.8);
  const dna = mesh(tubeG(P(0.4, 1.95, 0.1, 0.4, 1.2, 0.05, 0.35, 0.8, 0.12, 0.6, 0.55, 0.12, 0.3, 0.35, 0.14, 0.75, 0.2, 0.14, 0.4, 0.05, 0.16), 0.026, 160, 7), M(0xff5a3c, { e: 0xc22a08, ei: 0.6 })); c.add('fag_dnk', dna); dna.material.depthTest = false; dna.renderOrder = 4; dna.geometry.setDrawRange(0, 0); let T0 = -1;
  c.parts.get('fag_dnk').anchor = V(0.42, 0.8, 0.15);
  c.actions.push({ label: 'Fag DNK kiritadi', fn: () => { T0 = 0; } }); c.ticks.push((t, dt) => { if (T0 < 0) return; T0 = Math.min(3, T0 + dt); dna.geometry.setDrawRange(0, Math.floor(dna.geometry.index.count * T0 / 3 / 6) * 6); });
  c.layers = [{ name: 'Kapsula', parts: ['kapsula', 'pili'], mode: 'hide' }, { name: 'Hujayra devori', parts: ['devor'], mode: 'hide' }];
};

/* ---------- hujayra membranasi ---------- */
B.membrana = c => {
  c.cam = { pos: [3.6, 3.6, 9.4], target: [0, 0, 0], min: 1.8, max: 20 };
  const prot = [[-2.2, 0.3, 0.55], [0.1, 0.45, 0.62], [2.1, 0.1, 0.55], [-0.95, -1.0, 0.42], [1.2, -1.05, 0.42]], hd = [], tl = [], cho = [];
  const wob = (x, z) => 0.1 * Math.sin(x * 1.2) * Math.cos(z * 1.4);
  for (let i = 0; i < 27; i++) for (let j = 0; j < 14; j++) for (const s of [1, -1]) { const x = -3.4 + i * 0.262 + (j % 2) * 0.13 + rr(-0.03, 0.03), z = -1.75 + j * 0.262 + rr(-0.03, 0.03), y = wob(x, z); if (prot.some(p => Math.hypot(x - p[0], z - p[1]) < p[2])) continue; hd.push({ p: V(x, y + s * 0.72, z) }); for (const k of [-1, 1]) tl.push({ p: V(x + k * 0.05, y + s * 0.36, z), d: V(k * rr(0.0, 0.16), s, rr(-0.12, 0.12)) }); if (rnd() < 0.09) cho.push({ p: V(x + 0.13, y + s * 0.4, z), d: V(rr(-0.2, 0.2), s, 0) }); }
  c.add('bosh', many(new THREE.SphereGeometry(0.128, 11, 8), T(0xd9774a, { v: 0.12 }, { r: 0.3, cc: 0.7 }), hd));
  c.add('dum', many(tubeG(P(0, 0.3, 0, 0.02, 0.1, 0.01, -0.02, -0.1, 0, 0.01, -0.33, 0.01), 0.026, 7, 5), T(0xe9d9a8, {}, { r: 0.4 }), tl));
  c.add('xolesterin', many(new THREE.CapsuleGeometry(0.052, 0.28, 6, 10), T(0xf2c230, {}, { r: 0.3 }), cho));
  const pt = (h) => T(h, { v: 0.25, f: 3, bf: 5, b: 0.05 }, { r: 0.35, cc: 0.6 });
  const lump = (x, y, z) => 0.06 * Math.sin(x * 7) * Math.sin(y * 6 + 1) * Math.sin(z * 7);
  const pr = (id, [px, pz, r], fn, h) => c.add(id, mesh(sdf((x, y, z) => fn(x, y, z, r) + lump(x + px, y, z), [-r - 0.25, -1.35, -r - 0.25], [r + 0.25, 1.35, r + 0.25], 64), pt(h), V(px, wob(px, pz), pz)));
  pr('kanal', prot[0], (x, y, z, r) => smax(smax(Math.hypot(x, z) - r * (0.86 + 0.12 * y * y), Math.abs(y) - 1.02, 0.2), -(Math.hypot(x, z) - 0.17 - 0.12 * y * y), 0.05), 0x4d8fc4);
  pr('tashuvchi', prot[1], (x, y, z) => smax(smin(ell(x, y, z, [-0.27, 0, 0], [0.34, 1.02, 0.5]), ell(x, y, z, [0.27, 0, 0], [0.34, 1.02, 0.5]), 0.1), -ell(x, y, z, [0, 0.85, 0], [0.2, 0.75, 0.3]), 0.06), 0x7a5fb0);
  pr('nasos', prot[2], (x, y, z) => smin(ell(x, y, z, [0, 0, 0], [0.44, 0.95, 0.44]), ell(x, y, z, [0.05, -0.92, 0], [0.5, 0.36, 0.46]), 0.15), 0x3f9a72);
  pr('gliko', prot[3], (x, y, z) => smin(ell(x, y, z, [0, 0, 0], [0.27, 0.95, 0.27]), ell(x, y, z, [0, 0.85, 0], [0.36, 0.28, 0.36]), 0.15), 0x9aa84a);
  pr('gliko', prot[4], (x, y, z) => ell(x, y, z, [0, 0.62, 0], [0.4, 0.42, 0.4]), 0xb0874a);
  const sg = []; for (const [bx, bz, by] of [[prot[3][0], prot[3][1], 1.05], [prot[4][0], prot[4][1], 0.95], [-3.0, 0.9, 0.8], [2.9, -0.8, 0.8], [0.9, 1.4, 0.8]]) for (let k = 0; k < 3; k++) { const a = k * 2.1; for (let i = 0; i < 6; i++) sg.push({ p: V(bx + Math.cos(a) * i * 0.075, by + i * 0.115, bz + Math.sin(a) * i * 0.075), r: [Math.PI / 2, 0, i] }); } c.add('uglevod', many(new THREE.CylinderGeometry(0.066, 0.066, 0.04, 6), T(0x6fc06a, {}, { r: 0.35 }), sg));
  for (let k = 0; k < 7; k++) { const z = -1.5 + k * 0.5; c.add('sitoskelet', new THREE.Mesh(tubeG(P(-3.4, -1.15 + rr(-0.1, 0.1), z, -1, -1.25 + rr(-0.12, 0.12), z + rr(-0.4, 0.4), 1.2, -1.15, z + rr(-0.4, 0.4), 3.4, -1.25, z), 0.035, 60, 7), T(0xb7566a, {}, { r: 0.4 }))); }
  // harakatlanuvchi zarralar: O2 (oddiy diffuziya), ionlar (kanal), glyukoza (tashuvchi), Na/K nasosi (faol)
  const mk = (id, n, h, r, path, sp, g) => { const it = Array.from({ length: n }, (_, i) => ({ t: i / n, x: rr(-1, 1), z: rr(-1, 1) })), m = many(g || new THREE.SphereGeometry(r, 12, 10), M(h, { e: h, ei: 0.3, r: 0.25 }), it.map(() => ({ p: V(0, 0, 0) }))); m.frustumCulled = false; c.add(id, m); const o = new THREE.Object3D(); const st = dt => { it.forEach((q, i) => { q.t = (q.t + dt * sp) % 1; path(q, o); o.scale.setScalar(Math.min(1, q.t * 8, (1 - q.t) * 8) + 0.001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; st(0); return st; };
  const lin = (t) => 2.3 - 4.6 * t, S = [
    mk('kislorod', 16, 0xff5a4a, 0.06, (q, o) => { o.position.set(-0.4 + q.x * 2.6 > 0 ? 0.95 + q.x * 0.16 : -1.35 + q.x * 0.12, lin(q.t), 1.1 + q.z * 0.5); }, 0.13),
    mk('ion', 14, 0xffd23f, 0.062, (q, o) => { const y = lin(q.t), k = Math.min(1, Math.abs(y) / 1.4); o.position.set(prot[0][0] + q.x * (0.06 + 0.7 * k * k), y, prot[0][1] + q.z * (0.06 + 0.5 * k * k)); }, 0.2),
    mk('glyukoza', 7, 0xffffff, 0.1, (q, o) => { const y = lin(q.t), k = Math.min(1, Math.abs(y) / 1.4); o.position.set(prot[1][0] + q.x * 0.6 * k * k, y, prot[1][1] + q.z * 0.4 * k * k); }, 0.09, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6)),
    mk('natriy', 9, 0x4fc3ff, 0.06, (q, o) => { const y = -lin(q.t), k = Math.min(1, Math.abs(y) / 1.4); o.position.set(prot[2][0] + (q.x * 0.6) * k * k, y, prot[2][1] + 0.05 + q.z * 0.5 * k * k); }, 0.1)];
  let on = true; c.actions.push({ label: "Tashilishni to'xtatish", label2: 'Tashilishni davom ettirish', toggle: true, on: false, fn: a => { on = !!a.on; } }); c.ticks.push((t, dt) => { if (on) S.forEach(f => f(dt)); });
  for (const [k, p] of [['kislorod', V(1.0, 1.5, 1.3)], ['ion', V(-2.2, 1.6, 0.4)], ['glyukoza', V(0.1, 1.8, 0.5)], ['natriy', V(2.2, 1.7, 0.2)]]) c.parts.get(k).anchor = p;
};

/* ---------- mitoz ---------- */
B.mitoz = c => {
  c.cam = { pos: [0, 1.6, 11.6], target: [0, 0, 0], min: 2.4, max: 22 };
  const R = 2.35, cg = new THREE.SphereGeometry(R, 96, 64), base = cg.attributes.position.array.slice();
  c.opt('membrana', { shell: true });
  c.add('membrana', new THREE.Mesh(cg, M(0xe9c3b8, { op: 0.13, r: 0.2, cc: 0.9, ds: true, rim: 0.75, tis: { v: 0.2, f: 1.5, bf: 4, b: 0.03 } })));
  const pinch = s => { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] / R, k = 1 - s * 0.94 * Math.exp(-((x * 3.2) ** 2)), e = 1 - 0.12 * s; p.setXYZ(i, base[i * 3] * (1 + 0.42 * s), base[i * 3 + 1] * k * e, base[i * 3 + 2] * k * e); } p.needsUpdate = true; cg.computeVertexNormals(); };
  const nucG = new THREE.Group(); nucG.add(new THREE.Mesh(blob(1.25, 44, 0.03, 3, 2), M(0x9a86cf, { op: 0.3, r: 0.25, cc: 0.7, ds: true, rim: 0.55 })));
  c.add('qobiq', nucG); const nuc2 = [-1, 1].map(s => { const m = mesh(blob(0.85, 36, 0.02, 3, 2 + s), M(0x9a86cf, { op: 0.3, r: 0.25, cc: 0.7, ds: true, rim: 0.55 }), V(s * 2.05, 0, 0)); c.add('qobiq', m); return m; });
  const nl = mesh(blob(0.3, 20, 0.02, 5, 1), T(0x5a3a96, { v: 0.2 }), V(0.35, 0.3, 0.3)); c.add('yadrocha', nl);
  const chrG = new THREE.Group(); for (let k = 0; k < 14; k++) { const pts = []; let p = V(rr(-0.8, 0.8), rr(-0.8, 0.8), rr(-0.8, 0.8)); for (let i = 0; i < 9; i++) { pts.push(p.clone()); p.add(V(rr(-0.5, 0.5), rr(-0.5, 0.5), rr(-0.5, 0.5))); p.clampLength(0, 1.05); } chrG.add(new THREE.Mesh(tubeG(pts, 0.026, 70, 6), T(k % 2 ? 0x3b62b5 : 0xb5383a, {}))); } c.add('xromatin', chrG);
  // 4 ta xromosoma (2n = 4), har biri ikki xromatidali
  const CH = [[0xb5383a, 0.62], [0x3b62b5, 0.62], [0xb5383a, 0.4], [0x3b62b5, 0.4]].map(([h, L], i) => { const m = T(h, { v: 0.2, f: 9, bf: 22, b: 0.02 }, { r: 0.35, cc: 0.6 }); const two = [-1, 1].map(s => { const g = new THREE.Group(); const arm = new THREE.Mesh(loft([V(0.06 + 0.13, L, 0), V(0.045, L * 0.45, 0), V(0.0, 0, 0), V(0.045, -L * 0.45, 0), V(0.06 + 0.13, -L, 0)], t => 0.1 - 0.035 * Math.exp(-(((t - 0.5) * 14) ** 2)), 70, 14, { cap: 0.09, mod: t => 1 + 0.07 * Math.sin(t * 85) }), m); arm.scale.x = s; g.add(arm); c.add('xromosoma', g); const cen = mesh(new THREE.SphereGeometry(0.066, 14, 10), M(0xffd45a, { r: 0.3, e: 0x7a5200, ei: 0.4 })); g.add(cen); c.add('sentromera', cen, g); return g; }); return { two, y: [1.05, -0.95, 0.35, -0.3][i], r0: V(rr(-0.5, 0.5), rr(-0.6, 0.6), rr(-0.4, 0.4)), a0: rr(-1.4, 1.4) }; });
  const cent = [-1, 1].map(s => { const g = new THREE.Group(), m = T(0x3f86b8, {}, { r: 0.3 }); for (let q = 0; q < 2; q++) { const o = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; o.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 7), m, V(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08))); } if (q) { o.rotation.z = Math.PI / 2; o.position.set(s * 0.18, 0.02, 0); } g.add(o); } c.add('sentriola', g); return g; });
  const sm = M(0xcfe6c4, { op: 0.75, r: 0.3 }), fib = []; for (let i = 0; i < 44; i++) for (const s of [-1, 1]) { const o = rod(V(0, 0, 0), V(0, 1, 0), 0.011, sm); c.add('urchuq', o); fib.push({ o, s, i, a: rr(0, 6.283), r: Math.sqrt(rnd()) * 1.35 }); }
  const ST = ['Interfaza', 'Profaza', 'Metafaza', 'Anafaza', 'Telofaza'];
  let cur = 0, u = 0, auto = false, wait = 0;
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, d = V(0, 0, 0), Y = V(0, 1, 0);
  const fade = (g, k) => g.traverse(o => { if (o.isMesh) { o.material.opacity = 0.3 * k; o.visible = k > 0.02; } });
  const pose = x => { // x: 0..4
    const cond = sst(0.05, 0.9, x), met = sst(1.1, 2, x), ana = sst(2.05, 3, x), tel = sst(3.05, 4, x);
    const env = 1 - sst(0.6, 1.4, x); fade(nucG, env); nl.visible = x < 0.7; nl.scale.setScalar(Math.max(0.01, 1 - sst(0.2, 0.7, x)));
    chrG.visible = x < 0.85; chrG.scale.setScalar(1 - 0.25 * cond); chrG.children.forEach(m => { m.material.transparent = true; m.material.opacity = 1 - sst(0.3, 0.85, x); });
    nuc2.forEach(m => fade(m, sst(3.5, 4, x)));
    CH.forEach(q => q.two.forEach((g, j) => { const s = j ? 1 : -1, k = Math.max(0.001, cond); g.visible = x > 0.12; g.scale.setScalar(k * (1 - 0.15 * tel)); const px = q.r0.x * (1 - met), py = q.r0.y * (1 - met) + q.y * met; const far = 1.12 * ana + 0.85 * tel; g.position.set(px + s * (0.075 + far), py * (1 - 0.55 * ana * 0.6 - 0.25 * tel), q.r0.z * (1 - met)); g.rotation.set(0, 0, q.a0 * (1 - met)); g.children[0].scale.set(s * (1 - 2.9 * ana) || 0.01, 1 - 0.12 * ana, 1); }));
    const pole = 0.35 + 1.4 * sst(0.2, 1.6, x) + 0.75 * sst(2.3, 4, x);
    cent.forEach((g, i) => { const s = i ? 1 : -1, w = sst(0.2, 1.6, x); g.position.set(s * pole * w + (1 - w) * (0.15 + s * 0.16), (1 - w) * 1.55, 0.2 * (1 - w)); });
    const sv = sst(0.7, 1.6, x) * (1 - sst(3.5, 3.95, x)); fib[0].o.material.opacity = 0.75 * sv;
    for (const f of fib) { const i = f.i; f.o.visible = sv > 0.03; if (!f.o.visible) continue; const from = cent[f.s > 0 ? 1 : 0].position; if (i < 12) { const g = CH[i % 4].two[f.s > 0 ? 1 : 0]; d.copy(g.position).add(V(0, ((i / 4 | 0) - 1) * 0.025, 0)); } else if (i < 30) d.set(f.s * -0.25 * (1 + ana), Math.cos(f.a) * f.r * (1 - 0.85 * tel), Math.sin(f.a) * f.r * (1 - 0.85 * tel)); else d.copy(from).add(V(f.s * 0.3 * Math.abs(Math.cos(f.a * 3)), Math.cos(f.a) * 0.62, Math.sin(f.a) * 0.62)); const v = d.clone().sub(from), L = v.length() || 0.01; f.o.position.copy(from).addScaledVector(v, 0.5); f.o.quaternion.setFromUnitVectors(Y, v.normalize()); f.o.scale.set(0.011, L, 0.011); }
    pinch(sst(3.0, 4, x));
  };
  c.after = () => { fade(nucG, 1); pose(0); };
  c.actions.push({ label: 'Bosqich: ' + ST[0] + ' → keyingisi', fn: a => { cur = (cur + 1) % 5; if (cur === 0) u = 0; auto = false; name(a); } });
  const name = a => { a.label = 'Bosqich: ' + ST[cur] + ' → keyingisi'; if (c.relabel) c.relabel(); };
  c.actions.push({ label: "Hammasini ko'rsatish", fn: () => { cur = 0; u = 0; auto = true; wait = 0; name(c.actions[0]); } });
  let last = -1; c.ticks.push((t, dt) => { if (auto && Math.abs(u - cur) < 1e-3) { wait += dt; if (wait > 1.1) { wait = 0; if (cur < 4) { cur++; name(c.actions[0]); } else auto = false; } } if (Math.abs(u - cur) > 1e-3) u += Math.sign(cur - u) * Math.min(Math.abs(cur - u), dt * 0.55); if (u !== last) { pose(u); last = u; } });
  c.stage = () => cur;
};

export default B;
