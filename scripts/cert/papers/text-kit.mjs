// Matnli fanlar (tarix, ona tili) variantlari uchun asboblar. Yopiq savolda to'g'ri javob doim BIRINCHI yoziladi, o'rni `line2` da aralashtiriladi.
import { label, line, rng, svg } from '../kit.mjs';

const OK = [[1, 1]];
export const choice = (topic, text, options, explanation, src = [], extra = {}) => ({ topic, type: 'single', text, options, answer: 0, explanation, chk: OK, src, ...extra });
export const fact = (topic, text, a, b, explanation, src = []) => ({ topic, type: 'open', text, parts: [a, b].map(([t, answer], i) => ({ label: 'ab'[i], text: t, answer })), explanation, chk: OK, src });
export const short = (topic, text, answer, explanation) => ({ topic, type: 'open', text, answer, explanation, chk: OK, src: [] });
// 33–35: uchta savolga bitta A–F ro'yxati
export function g6(topic, stem, rows, extra) {
  const options = rng(stem.length * 31 + rows[0][0].length).shuffle([...rows.map((x) => x[1]), ...extra]);
  return rows.map(([text, ok, src = []]) => ({ topic, type: 'single', stem: `${stem} 33–35-topshiriqlarni A–F javoblar bilan moslashtiring.`, text, options, answer: options.indexOf(ok), explanation: `${text} — ${ok}.`, chk: OK, src, fixed: true }));
}
// Javob o'rinlarini teng taqsimlab aralashtiradi: A, B, C, D deyarli bir xil marta uchraydi.
export function line2(items, seed = 7) {
  const r = rng(seed); const single = items.filter((q) => q.type === 'single' && !q.fixed);
  const places = r.shuffle(single.map((_, i) => i % 4));
  return items.map(({ fixed, ...q }) => {
    if (q.type !== 'single' || fixed) return q;
    const [ok, ...rest] = q.options; const options = r.shuffle(rest); const at = places.pop(); options.splice(at, 0, ok);
    return { ...q, options, answer: at };
  });
}

// ---- Chizmalar ----
const txt = (x, y, s, extra = '') => `<text x="${x}" y="${y}" ${extra}>${s}</text>`;
export function table(head, rows) {
  const widths = head.map((h, i) => Math.max(...[h, ...rows.map((r) => r[i])].map((s) => s.length)) * 8.2 + 24); const W = widths.reduce((a, b) => a + b, 0); const H = 34 + rows.length * 26 + 8;
  const xs = widths.reduce((a, w) => [...a, a.at(-1) + w], [4]);
  const row = (r, y, extra) => r.map((s, i) => txt(xs[i] + 10, y, s, extra)).join('');
  const rules = rows.flatMap((r, i) => (i && r[0] ? [line([4, 34 + i * 26 + 3], [W + 4, 34 + i * 26 + 3])] : [])).join('');
  return svg(Math.ceil(W + 8), H + 6, `<rect x="4" y="4" width="${W}" height="30" fill="#e8f3ee"/><rect x="4" y="4" width="${W}" height="${H - 4}" fill="none" stroke="#111" stroke-width="1.8"/>${line([4, 34], [W + 4, 34])}${xs.slice(1, -1).map((x) => line([x, 4], [x, H])).join('')}${rules}${row(head, 25, 'font-weight="bold"')}${rows.map((r, i) => row(r, 55 + i * 26, '')).join('')}`);
}
export function venn(a, b) {
  const c = (x) => `<circle cx="${x}" cy="130" r="86" fill="#0f766e" fill-opacity="0.08" stroke="#111" stroke-width="1.8"/>`;
  return svg(430, 250, `${c(160)}${c(270)}${label(118, 137, 'A')}${label(215, 137, 'C')}${label(312, 137, 'B')}<g font-size="14">${label(108, 24, a)}${label(312, 240, b)}</g>`);
}
// Haqiqiy koordinatalar (uzunlik, kenglik) bo'yicha sxematik xarita; daryo va dengiz chiziqlari taxminiy.
export function map(points) {
  const P = ([lon, lat]) => [((lon - 57.5) * 30).toFixed(1), ((46.8 - lat) * 36).toFixed(1)];
  const river = (pts) => `<polyline points="${pts.map((p) => P(p).join(',')).join(' ')}" fill="none" stroke="#2b7bbb" stroke-width="2.2"/>`;
  const amu = [[68.2, 37.1], [66.5, 37.35], [65.0, 38.0], [63.5, 39.1], [62.2, 40.2], [61.0, 41.3], [59.7, 42.4], [59.2, 43.7]];
  const syr = [[71.8, 41.0], [70.3, 40.6], [69.3, 40.25], [68.6, 41.2], [68.2, 42.5], [66.8, 44.2], [64.8, 45.0], [62.6, 45.7], [61.2, 46.0]];
  const aral = [[58.4, 44.0], [59.3, 43.6], [60.8, 44.6], [61.3, 46.1], [60.2, 46.5], [58.8, 45.8]];
  const name = ([x, y], s) => `<text x="${x}" y="${y}" font-size="13" font-style="italic" fill="#2b7bbb">${s}</text>`;
  const dots = points.map(([lon, lat, n]) => { const [x, y] = P([lon, lat]); return `<circle cx="${x}" cy="${y}" r="4.5" fill="#c81e1e"/><circle cx="${Number(x) + 13}" cy="${Number(y) - 13}" r="10" fill="#fff" stroke="#111" stroke-width="1.3"/><text x="${Number(x) + 13}" y="${Number(y) - 8}" font-size="14" text-anchor="middle">${n}</text>`; }).join('');
  return svg(450, 360, `<rect x="1" y="1" width="448" height="358" fill="#fdfaf1" stroke="#111"/><polygon points="${aral.map((p) => P(p).join(',')).join(' ')}" fill="#cfe6f5" stroke="#2b7bbb"/>${river(amu)}${river(syr)}${name(P([58.7, 45.0]), 'Orol')}${name(P([60.6, 38.9]), 'Amudaryo')}${name(P([64.2, 45.4]), 'Sirdaryo')}${dots}`);
}
export function bars(title, rows) {
  const max = Math.max(...rows.map((x) => x[1]));
  const bar = ([name, v], i) => { const h = Math.max(2, (v / max) * 150); const x = 80 + i * 130; return `<rect x="${x}" y="${210 - h}" width="70" height="${h}" fill="#0f766e"/>${label(x + 35, 202 - h, String(v).replace('.', ','))}${label(x + 35, 232, name)}`; };
  return svg(340, 250, `<g font-size="15">${label(170, 24, title)}</g>${line([50, 210], [310, 210])}${rows.map(bar).join('')}`);
}
