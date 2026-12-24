// Rasmiy spetsifikatsiya bo'yicha 45 topshiriq o'rni (uzbmb.uz/upload/file/pdf/mtt/Matematika.pdf).
import * as A from './algebra.mjs';
import * as G from './geometry.mjs';
import { rng, Retry } from './kit.mjs';

export const SECTIONS = { numbers: 'Sonlar va amallar', algebra: 'Algebraik shakl almashtirishlar', equations: 'Tenglama va tengsizliklar', functions: 'Funksiyalar', analysis: 'Matematik analiz asoslari', geometry: 'Geometriya', data: 'To‘plam, mulohazalar, kombinatorika va ehtimollik' };
const EASY = new Set([1, 5, 6, 10, 12, 16, 18, 20, 24, 25]);
const sectionOf = (n) => (n <= 2 ? 'numbers' : n <= 13 ? 'algebra' : n <= 19 ? 'equations' : n <= 21 ? 'functions' : n <= 23 ? 'analysis' : n <= 30 ? 'geometry' : n <= 32 ? 'data' : n <= 35 ? 'geometry' : n <= 37 ? 'equations' : n === 38 ? 'functions' : n <= 40 ? 'analysis' : n <= 44 ? 'geometry' : 'data');
export const templates = Object.fromEntries([...Object.entries(A), ...Object.entries(G)].filter(([k]) => /^s\d+$/.test(k)).map(([k, v]) => [Number(k.slice(1)), v]));
export const slots = Object.keys(templates).map(Number).sort((a, b) => a - b);

export function build(slot, templateIndex, seed) {
  const make = templates[slot][templateIndex];
  for (let i = 0; i < 4000; i += 1) {
    try { return { topic: make.topic, items: [make(rng(seed * 7919 + slot * 104729 + i * 1299709))].flat() }; } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error(`qolip ishlamadi: ${slot}/${templateIndex}`);
}
export function verify(item) {
  const bad = item.chk.filter(([a, b]) => !(Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(b)) * (Number.isInteger(a) && Number.isInteger(b) ? 0 : 1e-1) + 1e-9));
  return bad;
}
// Variantlar ketma-ket quriladi: bir xil savol ikki variantda takrorlanmaydi, har savol tekshiruvdan o'tishi shart.
export function buildVariants(total) {
  const seen = new Set();
  return Array.from({ length: total }, (_, index) => {
    const v = index + 1;
    const questions = slots.flatMap((slot) => {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        const { topic, items } = build(slot, (v + slot) % templates[slot].length, v + attempt * 101);
        const key = items.map((x) => [x.stem, x.text, x.image, x.text.includes('toq funksiya') ? x.options[x.answer] : ''].join('|')).join('#');
        if (seen.has(key)) continue;
        seen.add(key);
        return items.map((item, k) => {
          if (verify(item).length) throw new Error(`javob tekshiruvdan o'tmadi: ${item.text}`);
          const n = slot + k; const rest = Object.fromEntries(Object.entries(item).filter(([name, value]) => name !== 'chk' && value !== undefined));
          return { id: `MS-MATH-${v}-${n}`, number: n, section: SECTIONS[sectionOf(n)], topic, weights: item.type === 'open' ? [1.5, 1.7] : [EASY.has(n) ? 1.3 : 2.2], ...rest };
        });
      }
      throw new Error(`takrorlanmas savol topilmadi: ${slot}`);
    });
    return { id: String(v), questions };
  });
}
