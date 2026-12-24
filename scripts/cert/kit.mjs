// Milliy sertifikat savol qoliplari uchun umumiy asboblar.
export const R = String.raw;
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = (list) => list[int(0, list.length - 1)];
  const shuffle = (list) => { const r = [...list]; for (let i = r.length - 1; i > 0; i -= 1) { const j = int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  return { next, int, pick, shuffle };
}
export class Retry extends Error {}
export const need = (ok) => { if (!ok) throw new Retry('retry'); };
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i; return Math.round(r); };
const reduce = (p, q) => { const g = gcd(p, q) || 1; const s = q < 0 ? -1 : 1; return [(s * p) / g, (s * q) / g]; };
// LaTeX kasr
export const fr = (p, q = 1) => { const [a, b] = reduce(p, q); return b === 1 ? `${a}` : `${a < 0 ? '-' : ''}\\dfrac{${Math.abs(a)}}{${b}}`; };
// Yozma javob uchun oddiy kasr
export const fs = (p, q = 1) => { const [a, b] = reduce(p, q); return b === 1 ? `${a}` : `${a}/${b}`; };
// k√n soddalashtirilgan
export const sq = (n, k = 1) => { let out = k; let m = n; for (let i = Math.floor(Math.sqrt(m)); i > 1; i -= 1) if (m % (i * i) === 0) { out *= i; m /= i * i; } return m === 1 ? `${out}` : `${out === 1 ? '' : out === -1 ? '-' : out}\\sqrt{${m}}`; };
export const isSq = (n) => n >= 0 && Number.isInteger(Math.sqrt(n));
// +5x, -x, + 0 → '' ko'rinishidagi had
export const t = (k, v = '') => (k === 0 ? '' : `${k < 0 ? '-' : '+'}${Math.abs(k) === 1 && v ? '' : Math.abs(k)}${v}`);
export const t1 = (k, v = '') => (k === 0 ? '' : `${k < 0 ? '-' : ''}${Math.abs(k) === 1 && v ? '' : Math.abs(k)}${v}`);
export const neg = (n) => (n < 0 ? `(${n})` : `${n}`);
export const M = (s) => `$${s}$`;
export const uz = (n) => String(n).replace('.', ',');
export const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// Yopiq savol: to'g'ri javob + tipik xatolardan kelib chiqqan chalg'ituvchilar (n ta variant).
export function mc(r, q, ok, bad, e, chk, { f = (x) => M(x), n = 4, image, imageAlt, neg: allowNeg = false } = {}) {
  const good = f(ok);
  const seen = new Set([good]);
  const wrong = [];
  for (const b of bad) {
    if (typeof b === 'number' && (!Number.isInteger(b) || (typeof ok === 'number' && ok > 0 && b <= 0 && !allowNeg))) continue;
    const s = f(b);
    if (!seen.has(s)) { seen.add(s); wrong.push(s); }
  }
  need(wrong.length >= n - 1);
  const options = r.shuffle([good, ...wrong.slice(0, n - 1)]);
  return { type: 'single', text: q, options, answer: options.indexOf(good), explanation: e, chk, image, imageAlt };
}
export const open = (q, a, b, e, chk, extra = {}) => ({ type: 'open', text: q, parts: [{ label: 'a', text: a[0], answer: [String(a[1])] }, { label: 'b', text: b[0], answer: [String(b[1])] }], explanation: e, chk, ...extra });

// Mustaqil tekshiruv yordamchilari (raqamli usullar)
export const integral = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
export function roots(f, lo, hi, n = 40000) {
  const out = []; const h = (hi - lo) / n; const add = (x) => { if (!out.some((y) => Math.abs(x - y) < 1e-4)) out.push(x); };
  for (let i = 0; i <= n; i += 1) {
    const a = lo + i * h; const fa = f(a);
    if (Math.abs(fa) < 1e-9) { add(a); continue; }
    if (i === n) break;
    let x = a; let y = a + h; const fy = f(y);
    if (Number.isFinite(fa) && Number.isFinite(fy) && Math.abs(fy) >= 1e-9 && fa * fy < 0) { for (let k = 0; k < 60; k += 1) { const m = (x + y) / 2; if (f(x) * f(m) <= 0) y = m; else x = m; } if (Math.abs(f(x)) < 1e-4) add(x); }
    // urinish nuqtasi (juft karrali ildiz)
    else if (i > 0) { const p = f(a - h); if (Math.abs(fa) < Math.abs(p) && Math.abs(fa) <= Math.abs(fy) && Math.abs(fa) < 1e-3) { let l = a - h; let u = a + h; for (let k = 0; k < 80; k += 1) { const m1 = l + (u - l) / 3; const m2 = u - (u - l) / 3; if (Math.abs(f(m1)) < Math.abs(f(m2))) u = m2; else l = m1; } if (Math.abs(f((l + u) / 2)) < 1e-9) add((l + u) / 2); } }
  }
  return out.sort((a, b) => a - b);
}
export const count = (lo, hi, f) => { let c = 0; for (let i = lo; i <= hi; i += 1) if (f(i)) c += 1; return c; };

const svg = (w, h, body) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Georgia,serif" font-size="16"><rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`)}`;
export const poly = (pts, extra = '') => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="1.8" ${extra}/>`;
export const line = (a, b, extra = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#111" stroke-width="1.8" ${extra}/>`;
export const label = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
export { svg };
