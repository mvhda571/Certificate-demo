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

// ---- Fizika, kimyo, biologiya masalalari uchun ----
export const dec = (x, k = 2) => Math.abs(x * 10 ** k - Math.round(x * 10 ** k)) < 1e-7;
export const rnd = (x, k = 4) => Number(x.toFixed(k));
export const D = (x) => M(String(rnd(x)).replace('.', '{,}').replace('-', '-'));
export const T = (topic, make) => Object.assign(make, { topic });
// Sonli yopiq savol: noto'g'ri variantlar musbat va to'g'ri javobdan farqli bo'lishi shart.
export function nq(r, q, ok, bad, e, chk = [[1, 1]], opts = {}) {
  need(Number.isFinite(ok) && dec(ok, 3));
  const list = [...bad, ok * 2, ok / 2, ok * 1.5, ok * 3].filter((x) => Number.isFinite(x) && dec(x, 3) && (opts.neg || x > 0) && Math.abs(x - ok) > 1e-9);
  return mc(r, q, D(ok), list.map(D), e, chk, { ...opts, f: (x) => x });
}
// Matnli yopiq savol
export const tq = (r, q, ok, bad, e, chk = [[1, 1]], opts = {}) => mc(r, q, ok, r.shuffle(bad), e, chk, { ...opts, f: (x) => x });
// a/b bandli sonli savol
export const on = (q, a, b, e, chk, extra) => { need(dec(a[1], 3) && dec(b[1], 3)); return open(q, [a[0], rnd(a[1])], [b[0], rnd(b[1])], e, chk, extra); };
export const group6 = (r, stem, items, extra, chk, more = {}) => {
  const good = items.map((x) => x[1]); const pool = [...new Set(extra)].filter((x) => !good.includes(x)); need(new Set(good).size === 3 && pool.length >= 3);
  const options = r.shuffle([...good, ...r.shuffle(pool).slice(0, 3)]);
  return items.map(([text, v, e]) => ({ type: 'single', stem: `${stem} 33–35-topshiriqlarni A–F javoblar bilan moslashtiring.`, text, options, answer: options.indexOf(v), explanation: e, chk, ...more }));
};
// Yozma ish: har band alohida ball; yakuniy javob avtomatik, yechim usuli namunaviy yechim bilan solishtiriladi.
export const written = (q, parts, chk, extra = {}) => ({ type: 'written', text: q, parts: parts.map((p, i) => ({ label: 'abcdefg'[i], text: p[0], answer: (Array.isArray(p[1]) ? p[1] : [p[1]]).map((x) => (typeof x === 'number' ? String(rnd(x)) : x)) })), points: parts.map((p) => p[2]), explanation: parts.map((p, i) => `${'abcdefg'[i]}) ${p[3]}`).join(' '), chk, ...extra });
// Bitta qisqa javobli yozma savol (kimyo, biologiya 36–40)
export const on1 = (q, v, e, chk, extra = {}) => { if (typeof v === 'number') need(dec(v, 3)); return { type: 'open', text: q, answer: (Array.isArray(v) ? v : [v]).map((x) => (typeof x === 'number' ? String(rnd(x)) : x)), explanation: e, chk, ...extra }; };
// Kimyoviy formula: H2SO4 → LaTeX. Ion: 'SO4^2-'
const mol = (s) => `\\mathrm{${s.replace(/\^([0-9]*[+-])/g, '^{$1}').replace(/([A-Za-z)\]])(\d+)/g, '$1_{$2}').replace(/·/g, '\\cdot ')}}`;
// Har modda alohida guruh: tenglama telefon ekranida «+» va strelkadan keyin yangi qatorga o'tadi.
export const F = (s) => M(s.split(/( \+ | ?-> ?| ?<=> ?)/).map((x) => ({ '+': ' + ', '->': ' \\rightarrow ', '<=>': ' \\rightleftarrows ' })[x.trim()] || mol(x)).join(''));

// ---- Fakt savollari: hukmlar, moslashtirish, xronologiya ----
const nums = (l) => l.join(', ');
// 4–5 ta hukmdan to'g'ri (yoki noto'g'ri) juftini topish
export function stmt(r, q, yes, no, e, { ask = 'to‘g‘ri' } = {}) {
  const good = ask === 'to‘g‘ri' ? yes : no; const bad = ask === 'to‘g‘ri' ? no : yes;
  const items = r.shuffle([...r.shuffle(good).slice(0, 2).map((x) => [x, 1]), ...r.shuffle(bad).slice(0, 2).map((x) => [x, 0])]);
  const idx = items.flatMap(([, g], i) => (g ? [i + 1] : [])); const all = []; for (let i = 1; i <= 4; i += 1) for (let j = i + 1; j <= 4; j += 1) all.push(nums([i, j]));
  const fix = items.flatMap(([x, g], i) => ((ask === 'to‘g‘ri' ? !g : g) ? [`${i + 1}) ${x}`] : []));
  return tq(r, `${q}\n${items.map(([x], i) => `${i + 1}) ${x}`).join(';\n')}.`, nums(idx), all.filter((x) => x !== nums(idx)), `${ask === 'to‘g‘ri' ? 'To‘g‘ri' : 'Noto‘g‘ri'} hukmlar: ${nums(idx)}. ${ask === 'to‘g‘ri' ? `Xato hukmlar — ${fix.join('; ')}.` : ''} ${e || ''}`.trim());
}
// Uchta juftlik: 1–a, 2–c, 3–b ko'rinishida
export function match3(r, q, pairs, e = '') {
  const p = r.shuffle(pairs).slice(0, 3); need(new Set(p.map((x) => x[1])).size === 3); const right = r.shuffle(p.map((x) => x[1])); const L = 'abc';
  const code = (perm) => p.map((_, i) => `${i + 1}–${L[perm[i]]}`).join(', '); const ok = p.map((x) => right.indexOf(x[1])); const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].filter((x) => x.join() !== ok.join());
  return tq(r, `${q}\n${p.map((x, i) => `${i + 1}) ${x[0]}`).join(';\n')}.\n${right.map((x, i) => `${L[i]}) ${x}`).join(';\n')}.`, code(ok), perms.map(code), `${p.map((x) => `${x[0]} — ${x[1]}`).join('; ')}. ${e}`.trim());
}
// Jadvaldan: "X nimaga mos" — bitta to'g'ri, boshqa qatorlardan chalg'ituvchi
export function pickq(r, make, rows, e = (a) => `${a[0]} — ${a[1]}.`) { const a = r.pick(rows); return tq(r, make(a[0]), a[1], [...new Set(rows.map((x) => x[1]))].filter((x) => x !== a[1]), e(a)); }
export const g6rows = (r, stem, ask, rows) => { const all = r.shuffle(rows); return group6(r, stem, all.slice(0, 3).map((a) => [ask(a[0]), a[1], a[2] || `${a[0]} — ${a[1]}.`]), all.slice(3).map((x) => x[1]), [[1, 1]]); };
export const order = (r, q, seq, e) => { const items = r.shuffle(seq.map((x, i) => [x, i])); const ok = seq.map((x) => items.findIndex((y) => y[0] === x) + 1); const bad = []; for (let i = 0; i < 40; i += 1) bad.push(nums(r.shuffle(ok))); return tq(r, `${q}\n${items.map(([x], i) => `${i + 1}) ${x}`).join(';\n')}.`, nums(ok), [...new Set(bad)].filter((x) => x !== nums(ok)), e); };
