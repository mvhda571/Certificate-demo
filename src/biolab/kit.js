// Biologiya laboratoriyasi uchun umumiy 3D yordamchilar: materiallar, to'qima shaderi, organik shakllar.
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
let seed = 7;
export const setSeed = (n) => { seed = n; };
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const rr = (a, b) => a + (b - a) * rnd();
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
export function tex(kind) {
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
// Haqiqiy to'qima ko'rinishi: notekis rang, mayda tomirchalar, burmalar soyasi, muskul tolalari va paylar, baliq tangachalari.
// Hammasi shaderda hisoblanadi (tekstura fayli va UV kerak emas), o'lchamlar model koordinatasida.
const f3 = (n) => Number(n).toFixed(4);
const v3 = (hex) => { const c = new THREE.Color(hex); return `vec3(${f3(c.r)},${f3(c.g)},${f3(c.b)})`; };
const TIS_NOISE = `
varying vec3 vTP; varying float vC; varying vec3 vF;
float th(vec3 p){ p=fract(p*.3183099+vec3(.1,.17,.13)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float tn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z); }
float tf(vec3 p){ return .55*tn(p)+.28*tn(p*2.1+3.1)+.17*tn(p*4.3+7.7); }`;
export function applyRim(mat) {
  const k = mat.userData.rim, t = mat.userData.tis; if (!k && !t) return mat;
  mat.onBeforeCompile = sh => {
    if (t) {
      const F = f3(t.f ?? 3), B = f3(t.bf ?? 9);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aC; attribute vec3 aF; varying vec3 vTP; varying float vC; varying vec3 vF;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTP = position; vC = aC; vF = aF;');
      let c = `vec3 tq = vTP*${F}; float t1 = tf(tq); float tH = tf(vTP*${B});
        diffuseColor.rgb *= 1. + ${f3(t.v ?? 0.35)}*(t1-.5)*2.;`;
      if (t.spot) c += `diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(t.sc ?? 0x000000)}, ${f3(t.spot)}*smoothstep(${f3(t.s0 ?? 0.52)},${f3(t.s1 ?? 0.66)},tf(tq*1.7+11.)));`;
      if (t.vein) c += `{ vec3 w = vTP*${f3(t.vf ?? 2)}; w += .55*vec3(tn(w*1.7),tn(w*1.7+5.),tn(w*1.7+9.)); float r1 = 1.-abs(2.*tn(w)-1.), r2 = 1.-abs(2.*tn(w*2.6+4.)-1.);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(t.vc ?? 0x7a1018)}, ${f3(t.vein)}*max(smoothstep(.93,.985,r1), .6*smoothstep(.94,.99,r2))); }`;
      if (t.fib) c += `float fb = .6*tn(vec3(vF.xy*${f3(t.fib)}, vF.z*2.))+.4*tn(vec3(vF.xy*${f3(t.fib * 2.7)}+5., vF.z*3.)); tH = fb*1.6; diffuseColor.rgb *= .62+.76*fb;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.62,.5)*(.8+.4*fb), ${f3(t.ten ?? 0.9)}*smoothstep(${f3(t.t0 ?? 0.74)},.97,abs(vF.z)+.12*(fb-.5)));`;
      if (t.scale) c += `{ vec2 s = vTP.xy*${f3(t.scale)}; float e = 0.; for (int i=0;i<2;i++){ vec2 q = s; float r = floor(q.y)-float(i); q.x += .5*mod(r,2.); vec2 g = vec2(q.x-floor(q.x)-.5, q.y-r-.35); e = max(e, smoothstep(.1,.0,abs(length(g*vec2(1.,.72))-.5))); if (length(g*vec2(1.,.72))<.5) break; }
        diffuseColor.rgb *= 1.-.45*e; tH += .5*e; }`;
      if (t.fat) c += `diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(t.fat)}*(.75+.5*tn(vTP*14.)), smoothstep(.25,.6,vF.x+.35*(t1-.5)));`;
      if (t.clipR) c = `if (length(vTP) > ${f3(t.clipR)}) discard;` + c;
      c += `diffuseColor.rgb *= 1.-${f3(t.cav ?? 0.6)}*clamp(vC,0.,1.); diffuseColor.rgb *= 1.+.18*clamp(-vC,0.,1.);`;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + TIS_NOISE)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + c)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
          vec3 gr = sign(dt)*(dFdx(tH)*r1 + dFdy(tH)*r2); normal = normalize(abs(dt)*normal - ${f3(t.b ?? 0.03)}*gr); }`);
    }
    if (k) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float frr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
      gl_FragColor.rgb += frr * ${k.toFixed(2)} * 0.45 * diffuseColor.rgb;
      gl_FragColor.a = clamp(gl_FragColor.a + frr * ${k.toFixed(2)}, 0.0, 1.0);`);
  };
  mat.customProgramCacheKey = () => 'rim' + k + JSON.stringify(t || 0);
  return mat;
}
export function M(color, o = {}) {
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
  if (o.vcol) m.vertexColors = true;
  if (o.tis) m.userData.tis = o.tis;
  if (o.rim) m.userData.rim = o.rim;
  if (o.rim || o.tis) applyRim(m);
  return m;
}
export function shadowDisc(r, y) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d'), g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.raycast = () => {};
  return o;
}
export function noise3(x, y, z) {
  return Math.sin(x * 1.7 + Math.sin(y * 2.3)) * Math.sin(y * 1.9 + Math.sin(z * 2.1)) * Math.sin(z * 1.3 + Math.sin(x * 2.7))
    + 0.5 * Math.sin(x * 3.1 + y * 2.2) * Math.sin(z * 2.9 - y * 1.4);
}
export function organic(g, amp, freq, sd = 0) {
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
export const blob = (r, seg, amp, freq, sd) => organic(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), amp, freq, sd);
export const tubeG = (pts, r, seg = 64, rs = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs, false);
export function mesh(g, m, pos, rot, scl) {
  const o = new THREE.Mesh(g, m);
  if (pos) o.position.copy(pos);
  if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
  if (scl != null) typeof scl === 'number' ? o.scale.setScalar(scl) : o.scale.set(scl[0], scl[1], scl[2]);
  return o;
}
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
export function between(o, a, b) {
  const d = b.clone().sub(a), len = d.length() || 1e-4;
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
  o.scale.y = len;
  return o;
}
export function rod(a, b, r, m) { const o = new THREE.Mesh(CYL, m); o.scale.set(r, 1, r); return between(o, a, b); }



// Nam to'qima materiali: rang + to'qima parametrlari (tis).
export const T = (color, tis = {}, o = {}) => M(color, { r: 0.42, cc: 0.55, ccr: 0.28, ...o, tis });

// Botiq joylarni topadi (burmalar orasi to'qroq chiqadi): aC > 0 — botiq, aC < 0 — bo'rtiq.
export function cavity(g, gain = 5) {
  if (g.attributes.aC || !g.index) return g;
  const p = g.attributes.position.array, nr = g.attributes.normal.array, ix = g.index.array, n = p.length / 3;
  let c = new Float32Array(n), w = new Float32Array(n);
  const edge = (a, b) => {
    const dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1], dz = p[b * 3 + 2] - p[a * 3 + 2], l = Math.hypot(dx, dy, dz) || 1;
    c[a] += (dx * nr[a * 3] + dy * nr[a * 3 + 1] + dz * nr[a * 3 + 2]) / l; w[a]++;
    c[b] -= (dx * nr[b * 3] + dy * nr[b * 3 + 1] + dz * nr[b * 3 + 2]) / l; w[b]++;
  };
  for (let i = 0; i < ix.length; i += 3) { edge(ix[i], ix[i + 1]); edge(ix[i + 1], ix[i + 2]); edge(ix[i + 2], ix[i]); }
  for (let i = 0; i < n; i++) c[i] = w[i] ? c[i] / w[i] * gain : 0;
  for (let pass = 0; pass < 2; pass++) {
    const s = new Float32Array(n), k = new Float32Array(n);
    for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) { const a = ix[i + e], b = ix[i + (e + 1) % 3]; s[a] += c[b]; s[b] += c[a]; k[a]++; k[b]++; }
    for (let i = 0; i < n; i++) s[i] = k[i] ? (c[i] + s[i] / k[i]) / 2 : c[i];
    c = s;
  }
  g.setAttribute('aC', new THREE.BufferAttribute(c, 1));
  return g;
}
// Muskul tolasi yo'nalishi: shaklning eng uzun o'qi bo'ylab (aF.xy — ko'ndalang, aF.z — uzunasiga -1..1).
export function fibers(g) {
  const p = g.attributes.position.array, n = p.length / 3, m = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m[k] += p[i * 3 + k] / n;
  const C = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) { const x = p[i * 3] - m[0], y = p[i * 3 + 1] - m[1], z = p[i * 3 + 2] - m[2]; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; }
  let a = V(0.3, 1, 0.2);
  for (let i = 0; i < 40; i++) a = V(C[0] * a.x + C[1] * a.y + C[2] * a.z, C[1] * a.x + C[3] * a.y + C[4] * a.z, C[2] * a.x + C[4] * a.y + C[5] * a.z).normalize();
  const u = V(a.y, -a.x, 0.001).normalize(), v = a.clone().cross(u), f = new Float32Array(n * 3);
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < n; i++) {
    const x = p[i * 3] - m[0], y = p[i * 3 + 1] - m[1], z = p[i * 3 + 2] - m[2], t = x * a.x + y * a.y + z * a.z;
    f[i * 3] = x * u.x + y * u.y + z * u.z; f[i * 3 + 1] = x * v.x + y * v.y + z * v.z; f[i * 3 + 2] = t; lo = Math.min(lo, t); hi = Math.max(hi, t);
  }
  for (let i = 0; i < n; i++) f[i * 3 + 2] = (f[i * 3 + 2] - lo) / (hi - lo || 1) * 2 - 1;
  g.setAttribute('aF', new THREE.BufferAttribute(f, 3));
  return g;
}

/* ---------- organik shakllar: masofa funksiyasi (SDF) va loft ---------- */
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, c, r) => {
  const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2], k0 = Math.hypot(px, py, pz);
  if (k0 < 1e-6) return -Math.min(r[0], r[1], r[2]);
  return k0 * (k0 - 1) / Math.hypot(px / r[0], py / r[1], pz / r[2]);
};
export const cap = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
};
// Surface nets: fn < 0 — ichkari. col(x, y, z, nx, ny, nz) berilsa, har nuqtaga rang yoziladi.
export function sdf(fn, lo, hi, n, col) {
  const S = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], h = Math.max(...S) / n;
  const nx = Math.ceil(S[0] / h) + 2, ny = Math.ceil(S[1] / h) + 2, nz = Math.ceil(S[2] / h) + 2, at = (i, j, k) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], ind = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[at(i, j, k)] = fn(lo[0] + (i - 0.5) * h, lo[1] + (j - 0.5) * h, lo[2] + (k - 0.5) * h);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = val[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++;
    }
    id[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i - 0.5 + x / q) * h, lo[1] + (j - 0.5 + y / q) * h, lo[2] + (k - 0.5 + z / q) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) ind.push(a, c, b, a, d, c); else ind.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, k)] < 0;
    if (s !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
  if (col) paint(g, col);
  return g;
}
export function paint(g, col) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = col(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const lerpArr = (r, t) => { const x = Math.min(0.99999, Math.max(0, t)) * (r.length - 1), i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return r[i] + (r[i + 1] - r[i]) * s; };
// Egri chiziq bo'ylab o'zgaruvchan yo'g'onlikdagi nay. rad — son, massiv yoki t => r; mod(t, a) — ko'ndalang shakl; [a0, a1] — ochiq nay.
export function loft(pts, rad, seg = 80, rs = 20, o = {}) {
  const cv = new THREE.CatmullRomCurve3(pts), fr = o.up ? null : cv.computeFrenetFrames(seg, false);
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, open = a1 - a0 < Math.PI * 2 - 1e-6, pos = [], ind = [], uv = [], C = o.cap ?? 0;
  const R = typeof rad === 'number' ? () => rad : Array.isArray(rad) ? t => lerpArr(rad, t) : rad;
  const p = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; cv.getPointAt(t, p);
    let N, B;
    if (fr) { N = fr.normals[i]; B = fr.binormals[i]; } else { const tn = cv.getTangentAt(t); N = o.up.clone().addScaledVector(tn, -o.up.dot(tn)).normalize(); B = tn.clone().cross(N); }
    let r = R(t);
    if (C) { const e = Math.min(t, 1 - t) / C; if (e < 1) r *= Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)); }
    for (let j = 0; j <= rs; j++) {
      const a = a0 + (a1 - a0) * j / rs, k = r * (o.mod ? o.mod(t, a) : 1), ca = Math.cos(a) * k, sa = Math.sin(a) * k * (o.flat ?? 1);
      pos.push(p.x + N.x * ca + B.x * sa, p.y + N.y * ca + B.y * sa, p.z + N.z * ca + B.z * sa); uv.push(t, j / rs);
      if (i < seg && j < rs) { const q = i * (rs + 1) + j; ind.push(q, q + 1, q + rs + 1, q + 1, q + rs + 2, q + rs + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
  if (!open) { const n = g.attributes.normal; for (let i = 0; i <= seg; i++) { const a = i * (rs + 1), b = a + rs, s = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z); } }
  return g;
}
// Ko'p nusxali mayda shakllar (har biri uchun joy, yo'nalish, o'lcham).
export function many(g, m, list) {
  const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D();
  list.forEach((l, i) => {
    o.position.copy(l.p); o.scale.set(1, 1, 1); o.quaternion.identity();
    if (l.d) o.quaternion.setFromUnitVectors(UP, l.d.clone().normalize()); else if (l.r) o.rotation.set(...l.r);
    if (l.s != null) typeof l.s === 'number' ? o.scale.setScalar(l.s) : o.scale.set(...l.s);
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  });
  return im;
}
export const P = (...a) => { const r = []; for (let i = 0; i < a.length; i += 3) r.push(V(a[i], a[i + 1], a[i + 2])); return r; };
// Yorish vannasi: metall idish ichida mumli taglik (haqiqiy laboratoriyadagidek).
export function tray(w, d, y) {
  const g = new THREE.Group();
  const wax = mesh(new THREE.BoxGeometry(w, 0.12, d), M(0x23272b, { r: 0.75, bump: 'organic', bs: 0.4 }), V(0, y - 0.06, 0));
  const st = M(0xaab4bd, { r: 0.28, m: 0.9 });
  g.add(wax);
  for (const [x, z, a, b] of [[0, d / 2 + 0.06, w + 0.24, 0.12], [0, -d / 2 - 0.06, w + 0.24, 0.12], [w / 2 + 0.06, 0, 0.12, d], [-w / 2 - 0.06, 0, 0.12, d]]) g.add(mesh(new THREE.BoxGeometry(a, 0.42, b), st, V(x, y + 0.08, z)));
  g.traverse(o => { o.raycast = () => {}; });
  return g;
}
export function pin(p, tilt = [0.4, 0, 0.3]) {
  const g = new THREE.Group(), s = M(0xd1d5db, { r: 0.2, m: 1 });
  g.add(mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.55, 6), s, V(0, 0.27, 0)), mesh(new THREE.SphereGeometry(0.05, 12, 8), M(0xd92d20, { r: 0.3 }), V(0, 0.56, 0)));
  g.position.copy(p); g.rotation.set(...tilt); g.traverse(o => { o.raycast = () => {}; });
  return g;
}
