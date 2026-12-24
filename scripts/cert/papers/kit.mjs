// Sanali variantlar uchun umumiy asboblar. Yopiq savolda javob harfi qo'lda yozilmaydi: `truth` hisoblanadi va unga teng yagona variant tanlanadi.

const { PI, abs, cos, hypot, sin } = Math;
export const R = String.raw;
export const deg = (x) => (x * PI) / 180;
export const close = (a, b) => abs(a - b) < 1e-9 * Math.max(1, abs(b));
export const m = (s) => `$${s}$`;
// options: [ko'rinishi, qiymati]
export function mcq(topic, text, options, truth, explanation, extra = {}) {
  const hits = options.flatMap(([, v], i) => (close(v, truth) ? [i] : []));
  if (hits.length !== 1) throw new Error(`yagona javob topilmadi: ${text}`);
  return { topic, type: 'single', text, options: options.map(([s]) => s), answer: hits[0], explanation, chk: [[options[hits[0]][1], truth]], ...extra };
}
export const nums = (...list) => list.map((v) => [m(String(v).replace('.', '{,}')), v]);
export const ab = (topic, text, a, b, explanation, chk, extra = {}) => ({ topic, type: 'open', text, parts: [a, b].map(([t, ans], i) => ({ label: 'ab'[i], text: t, answer: [ans].flat().map(String) })), explanation, chk, ...extra });

// ---- Chizma yordamchilari ----
export const RED = 'style="stroke:#d22"';
export const path = (d, extra = '') => `<path d="${d}" fill="none" stroke="#111" stroke-width="1.8" ${extra}/>`;
export const circle = (x, y, r, color = '#111') => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="1.8"/>`;
export const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#111"/>`;
export const it = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" font-style="italic">${s}</text>`;
export const red = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" font-style="italic" fill="#d22">${s}</text>`;
export const hatch = '<defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse"><line x1="1" y1="0" x2="1" y2="5" stroke="#111" stroke-width="1"/></pattern></defs>';
export const shade = (d) => `<path d="${d}" fill="url(#h)" stroke="none"/>`;
// Burchak yoyi: uchi P, tomonlari A va B ga qaragan
export function arc([px, py], [ax, ay], [bx, by], r) {
  const p = (x, y) => { const k = r / hypot(x - px, y - py); return [px + (x - px) * k, py + (y - py) * k].map((v) => v.toFixed(1)); };
  const cross = (ax - px) * (by - py) - (ay - py) * (bx - px);
  return path(`M${p(ax, ay)} A${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${p(bx, by)}`, RED);
}
export const right = (x, y, sx = 1, sy = -1) => path(`M${x + 10 * sx} ${y} V${y + 10 * sy} H${x}`);
export const arrow = (x, y, dir) => ({ up: `<path d="M${x - 4} ${y + 9} L${x} ${y} L${x + 4} ${y + 9}z" fill="#111"/>`, right: `<path d="M${x - 9} ${y - 4} L${x} ${y} L${x - 9} ${y + 4}z" fill="#111"/>` })[dir];
export const plot = (f, a, b, X, Y, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return `${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}`; });

// ---- Hisob yordamchilari ----
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const DASH = 'stroke-dasharray="5 4"';
export const frac = (a, b) => R`\dfrac{${a}}{${b}}`;
export const area = (pts) => abs(sum(pts.map(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return x * v - u * y; }))) / 2;
export const cross = ([a, b], [c, d]) => { const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]); const p = a[0] * b[1] - a[1] * b[0]; const q = c[0] * d[1] - c[1] * d[0]; return [(p * (c[0] - d[0]) - (a[0] - b[0]) * q) / den, (p * (c[1] - d[1]) - (a[1] - b[1]) * q) / den]; };
export const d3 = (l) => l.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L');
// To'plam/oraliq javoblari: sinov nuqtalarida tegishlilik kodi
export const setCode = (xs, inside) => sum(xs.map((x, i) => (inside(x) ? 2 ** i : 0)));
// Muntazam ko'pburchak uchlari (gradusda)
export const ngon = (r, angles, [cx, cy] = [0, 0], up = 1) => angles.map((a) => [cx + r * cos(deg(a)), cy + up * r * sin(deg(a))]);
export const crossings = (f, a, b, n = 200000) => { let count = 0; let prev = f(a); for (let i = 1; i <= n; i += 1) { const v = f(a + ((b - a) * i) / n); if (prev * v < 0) count += 1; prev = v; } return count; };
export const deriv = (f, x, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);
