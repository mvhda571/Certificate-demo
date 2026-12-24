// 24–30 (yopiq), 33–35 (moslashtirish) va 36–45 (a, b bandli yozma) topshiriqlar qoliplari.
import { R, need, gcd, C, fr, fs, sq, t, t1, M, mc, open, integral, roots, count, svg, poly, line, label } from './kit.mjs';

const topicOf = (topic, make) => Object.assign(make, { topic });
const F = { f: ([p, q]) => M(fr(p, q)) };
const area = (P) => Math.abs(P.reduce((s, [x, y], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * y; }, 0)) / 2;
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const HERON = [[13, 14, 15], [10, 13, 13], [9, 10, 17], [7, 15, 20], [5, 29, 30], [17, 25, 28], [13, 20, 21], [15, 26, 37], [10, 17, 21], [12, 17, 25]];
const heron = ([a, b, c]) => { const p = (a + b + c) / 2; return Math.sqrt(p * (p - a) * (p - b) * (p - c)); };
const place = ([a, b, c]) => { const x = (a * a + c * c - b * b) / (2 * a); return [[0, 0], [a, 0], [x, Math.sqrt(c * c - x * x)]]; };

export const s24 = [
  topicOf('Uchburchak burchaklari', (r) => {
    const A = r.int(10, 60) * 2; const v = 90 + A / 2; const B = (180 - A) * 0.4;
    return mc(r, `Uchburchakning bir burchagi ${M(`${A}^\\circ`)}. Qolgan ikki burchagi bissektrisalari kesishganda hosil bo‘lgan o‘tmas burchakni toping.`, v, [180 - A, 90 + A, 180 - A / 2, v + 5, v - 10], R`${M(`180^\\circ-\\dfrac{180^\\circ-${A}^\\circ}2=90^\\circ+${A / 2}^\\circ=${v}^\\circ`)}.`, [[v, 180 - B / 2 - (180 - A - B) / 2]], { f: (x) => M(`${x}^\\circ`) });
  }),
  topicOf('Muntazam ko‘pburchaklar', (r) => {
    const k = r.pick([2, 3, 4, 5, 6]); const n = 2 * k + 2; const v = (n * (n - 3)) / 2; const c = count(0, n * n - 1, (z) => { const i = Math.floor(z / n); const j = z % n; return i < j && (j - i) % n > 1 && (i - j + n) % n > 1; });
    return mc(r, `Muntazam ko‘pburchakning ichki burchagi tashqi burchagidan ${k} marta katta. Uning diagonallari soni nechta?`, v, [n, n * (n - 3), (n * (n - 1)) / 2, v + n, v - 1], R`Tashqi burchak ${M(`x`)}, ichki ${M(`${k}x`)}: ${M(`${k + 1}x=180^\\circ`)}. Tomonlar soni ${M(`360^\\circ:x=${n}`)}. Diagonallar: ${M(`\\dfrac{${n}\\cdot ${n - 3}}2=${v}`)}.`, [[v, c]]);
  }),
];
export const s25 = [
  topicOf('To‘g‘ri burchakli uchburchak', (r) => {
    const k = r.int(1, 4); const [m, n] = r.pick([[1, 4], [9, 16], [4, 9], [1, 9], [2, 8]]); const [p, q] = [m * k, n * k]; const h = Math.sqrt(p * q); need(Number.isInteger(h)); const v = ((p + q) * h) / 2; need(Number.isInteger(v)); const [a, b] = [Math.sqrt(p * (p + q)), Math.sqrt(q * (p + q))];
    return mc(r, `To‘g‘ri burchakli uchburchakning to‘g‘ri burchagidan tushirilgan balandlik gipotenuzani ${p} cm va ${q} cm li kesmalarga ajratadi. Uchburchak yuzini (${M('cm^2')}) toping.`, v, [2 * v, p * q, (p * q) / 2, v + h, v - k], R`${M(`h=\\sqrt{${p}\\cdot ${q}}=${h}`)}. ${M(`S=\\dfrac{(${p}+${q})\\cdot ${h}}2=${v}`)}.`, [[v, (a * b) / 2]]);
  }),
  topicOf('Uchburchak bissektrisasi', (r) => {
    const [x, y] = r.pick([[3, 5], [2, 3], [3, 4], [4, 5], [5, 7], [2, 5]]); const k = r.int(2, 5); const m = r.int(1, 3); const [AB, BC, AC] = [x * k, y * k, (x + y) * m]; need(AB + AC > BC && AB + BC > AC && BC + AC > AB); const v = y * m;
    return mc(r, `${M('ABC')} uchburchakda ${M(`AB=${AB}`)}, ${M(`BC=${BC}`)}, ${M(`AC=${AC}`)}. ${M('BD')} — bissektrisa. ${M('DC')} kesma uzunligini toping.`, v, [x * m, v + 1, v - 1, v + 2, AC / 2], R`${M(`AD:DC=AB:BC=${x}:${y}`)}. ${M(`DC=${AC}\\cdot\\dfrac{${y}}{${x + y}}=${v}`)}.`, [[(() => { const P = place([AC, BC, AB]); const B = P[2]; const u = [(0 - B[0]) / AB + (AC - B[0]) / BC, -B[1] / AB - B[1] / BC]; const s = -B[1] / u[1]; return AC - (B[0] + s * u[0]); })(), v]]);
  }),
];
export const s26 = [
  topicOf('Ichki va tashqi chizilgan aylanalar', (r) => {
    const T = r.pick(HERON); const S = Math.round(heron(T)); const [a, b, c] = T; const p = (a + b + c) / 2; const v = [a * b * c, 4 * S]; const P = place(T); const D = 2 * (P[1][0] * P[2][1]); const ux = (P[1][0] ** 2 * P[2][1]) / D; const uy = (P[1][0] * (P[2][0] ** 2 + P[2][1] ** 2) - P[2][0] * P[1][0] ** 2) / D;
    return mc(r, `Tomonlari ${a}, ${b} va ${c} ga teng uchburchakka tashqi chizilgan aylana radiusini toping.`, v, [[S, p], [a * b * c, 2 * S], [a * b * c, 8 * S], [a + b + c, 4], [S, p * 2]], R`Geron formulasi: ${M(`p=${p}`)}, ${M(`S=\\sqrt{${p}\\cdot ${p - a}\\cdot ${p - b}\\cdot ${p - c}}=${S}`)}. ${M(`R=\\dfrac{abc}{4S}=\\dfrac{${a * b * c}}{${4 * S}}=${fr(...v)}`)}.`, [[v[0] / v[1], Math.hypot(ux, uy)]], F);
  }),
  topicOf('Urinuvchi aylanalar', (r) => {
    const [m, n] = r.pick([[1, 4], [4, 9], [1, 9], [9, 16], [4, 25], [2, 8], [3, 12]]); const k = r.int(1, 3); const [a, b] = [m * k, n * k]; const v = 2 * Math.sqrt(a * b);
    return mc(r, `Radiuslari ${a} cm va ${b} cm bo‘lgan aylanalar tashqi ravishda urinadi. Ularning umumiy tashqi urinmasi urinish nuqtalari orasidagi masofani (cm) toping.`, v, [a + b, v / 2, v + 2, v - 1, b - a], R`Markazlar orasi ${M(`${a}+${b}=${a + b}`)}, radiuslar farqi ${b - a}. ${M(`\\sqrt{${a + b}^2-${b - a}^2}=2\\sqrt{${a}\\cdot ${b}}=${v}`)}.`, [[v, Math.sqrt((a + b) ** 2 - (b - a) ** 2)]]);
  }),
];
export const s27 = [
  topicOf('Trapetsiya yuzi', (r) => {
    const a = r.int(2, 6); const b = r.int(a + 1, 9); const v = (a + b) ** 2; const h = 2; const H = (h * (a + b)) / 1; const x = (H * a) / (a + b); const k = (a * a) / ((a * x) / 2);
    return mc(r, `Trapetsiya diagonallari kesishib, asoslariga yopishgan uchburchaklar hosil qiladi. Ularning yuzlari ${a * a} va ${b * b} ga teng. Trapetsiya yuzini toping.`, v, [a * a + b * b, 2 * (a * a + b * b), a * a + b * b + a * b, v + a, v - b], R`Yon tomonlarga yopishgan ikki uchburchakning har biri yuzi ${M(`\\sqrt{${a * a}\\cdot ${b * b}}=${a * b}`)}. ${M(`S=${a * a}+${b * b}+2\\cdot ${a * b}=${v}`)}.`, [[v, (k * (a + b) * H) / 2]]);
  }),
  topicOf('Parallelogramm yuzi', (r) => {
    const m = r.int(1, 3); const n = r.int(1, 3); const d = m + n; const g = 2 * d * (2 * m + n); const S = g * r.int(1, 3); const v = (S * m * m) / g; const A = [0, 0]; const D = [1, 0]; const B = [0.3, 1]; const E = [0.3 + m / d, 1];
    const s = 1 / (1 + m / d); const X = [E[0] * s, E[1] * s]; const chk = (area([B, E, X]) / area([A, B, [1.3, 1], D])) * S; need(v >= 1);
    return mc(r, `${M('ABCD')} parallelogrammning yuzi ${S} ga teng. ${M('BC')} tomonda ${M('E')} nuqta ${M(`BE:EC=${m}:${n}`)} nisbatda olingan. ${M('AE')} va ${M('BD')} kesmalar ${M('F')} nuqtada kesishadi. ${M('BEF')} uchburchak yuzini toping.`, v, [2 * v, v + 1, v + 2, v * 3, (S * m) / (2 * d), v - 1], R`${M(`\\triangle BEF\\sim\\triangle DAF`)}, ${M(`k=\\dfrac{BE}{AD}=${fr(m, d)}`)}. ${M(`S_{ABE}=\\dfrac{${m}}{${d}}\\cdot\\dfrac{${S}}2=${fr(S * m, 2 * d)}`)}, ${M(`EF:EA=${m}:${2 * m + n}`)}, shuning uchun ${M(`S_{BEF}=${fr(S * m, 2 * d)}\\cdot${fr(m, 2 * m + n)}=${v}`)}.`, [[v, chk]]);
  }),
];
export const s28 = [
  topicOf('Doira va halqa yuzi', (r) => {
    const c = r.int(3, 15) * 2; const v = (c / 2) ** 2; const q = 5; const f = (x) => M(`${x}\\pi`);
    return mc(r, `Ikki konsentrik aylanadan kattasining ${c} cm li vatari kichigiga urinadi. Aylanalar orasidagi halqa yuzini (${M('cm^2')}) toping.`, v, [c * c, 2 * v, c, v + 4, v - 5], R`${M(`R^2-r^2=\\left(\\frac{${c}}2\\right)^2=${v}`)} (Pifagor). ${M(`S=\\pi(R^2-r^2)=${v}\\pi`)}.`, [[v, q * q + (c / 2) ** 2 - q * q]], { f });
  }),
  topicOf('Rombga ichki chizilgan doira', (r) => {
    const [x, y, z] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]); const k = r.pick([1, 2, 5]); const [d1, d2, a] = [2 * x * k, 2 * y * k, z * k]; const v = [(x * y * k) ** 2, z * z]; const f = ([p, q]) => { const g = gcd(p, q); return M(q / g === 1 ? `${p / g}\\pi` : `\\dfrac{${p / g}}{${q / g}}\\pi`); };
    const num = Math.abs(x * k * y * k) / Math.hypot(x * k, y * k);
    return mc(r, `Diagonallari ${d1} va ${d2} ga teng rombga ichki chizilgan doira yuzini toping.`, v, [[(x * y * k) ** 2 * 4, z * z], [(x * k) ** 2, 1], [(x * y * k) ** 2, z], [x * y * k * k, 1], [(z * k) ** 2, 4]], R`Tomon ${M(`\\sqrt{${x * k}^2+${y * k}^2}=${a}`)}. ${M(`r=\\dfrac{S}{2a}=\\dfrac{${(d1 * d2) / 2}}{${2 * a}}=${fr(x * y * k, z)}`)}. Doira yuzi ${f(v)}.`, [[v[0] / v[1], num ** 2]], { f });
  }),
];
export const s29 = [
  topicOf('Perpendikulyar va og‘ma', (r) => {
    const [h, L] = r.pick([[12, [[5, 13], [9, 15], [16, 20], [35, 37]]], [8, [[6, 10], [15, 17]]], [24, [[7, 25], [10, 26], [18, 30], [32, 40]]], [15, [[8, 17], [20, 25], [36, 39]]]]); const [A, B] = r.shuffle(L).slice(0, 2).sort((u, v) => u[0] - v[0]); const d = B[0] - A[0]; const rs = roots((x) => Math.sqrt(Math.max(0, B[1] ** 2 - x * x)) - Math.sqrt(Math.max(0, A[1] ** 2 - x * x)) - d, 0.5, A[1] - 1e-6);
    return mc(r, `Nuqtadan tekislikka uzunliklari ${A[1]} cm va ${B[1]} cm bo‘lgan ikki og‘ma tushirilgan. Og‘malar proyeksiyalarining ayirmasi ${d} cm. Nuqtadan tekislikkacha bo‘lgan masofani (cm) toping.`, h, [A[0], h + 1, h - 1, h + 3, B[0], h - 2], R`Proyeksiyalar ${M('x')} va ${M(`x+${d}`)}: ${M(`${A[1]}^2-x^2=${B[1]}^2-(x+${d})^2`)}, ${M(`x=${A[0]}`)}. ${M(`h=\\sqrt{${A[1]}^2-${A[0]}^2}=${h}`)}.`, [[h, rs[0]]]);
  }),
  topicOf('Nuqtadan tekislikkacha masofa', (r) => {
    const [a, b, d] = r.pick([[6, 8, 10], [12, 16, 20], [10, 24, 26], [18, 24, 30], [12, 9, 15].map((x) => x * 2)]); const [h, l] = r.pick([[12, 13, 5], [24, 26, 10], [24, 25, 7], [36, 39, 15], [20, 25, 15], [8, 17, 15], [84, 85, 13]].filter((z) => z[2] === d / 2 || (z[2] * 2) === d)); const P = [a / 2, b / 2, h];
    return mc(r, `Nuqta tomonlari ${a} cm va ${b} cm bo‘lgan to‘g‘ri to‘rtburchakning har bir uchidan ${l} cm masofada yotadi. Nuqtadan to‘rtburchak tekisligigacha bo‘lgan masofani (cm) toping.`, h, [l - d / 2, h - 1, h + 2, h - 2, d / 2], R`Nuqta proyeksiyasi — diagonallar kesishish nuqtasi. Diagonal ${d}, yarmi ${d / 2}. ${M(`h=\\sqrt{${l}^2-${d / 2}^2}=${h}`)}.`, [[l, dist(P, [0, 0, 0])], [l, dist(P, [a, b, 0])]]);
  }),
];
export const s30 = [
  topicOf('Vektorlar', (r) => {
    const a = r.int(2, 6); const b = r.int(2, 7); const ang = r.pick([60, 120]); const m = r.int(2, 4); const s = r.pick([1, -1]); const c = ang === 60 ? 1 : -1; const v = m * m * a * a + b * b + s * c * m * a * b; const A = [m * a, 0]; const B = [b * Math.cos((ang * Math.PI) / 180), b * Math.sin((ang * Math.PI) / 180)];
    return mc(r, `${M(`|\\vec a|=${a}`)}, ${M(`|\\vec b|=${b}`)}, vektorlar orasidagi burchak ${M(`${ang}^\\circ`)}. ${M(`|${m}\\vec a${s > 0 ? '+' : '-'}\\vec b|`)} ni toping.`, sq(v), [sq(m * m * a * a + b * b), sq(m * m * a * a + b * b - s * c * m * a * b), sq(m * a * a + b * b + a * b), `${m * a + b}`], R`${M(`|${m}\\vec a${s > 0 ? '+' : '-'}\\vec b|^2=${m * m}\\cdot ${a * a}${s > 0 ? '+' : '-'}2\\cdot ${m}\\cdot ${a}\\cdot ${b}\\cos ${ang}^\\circ+${b * b}=${v}`)}, uzunlik ${M(sq(v))}.`, [[Math.sqrt(v), Math.hypot(A[0] + s * B[0], s * B[1])]]);
  }),
  topicOf('Vektorlarning perpendikulyarligi', (r) => {
    const a = [r.int(-3, 4), r.int(-4, 4), r.int(1, 3)]; const b = [r.int(-4, 4), r.int(1, 4), r.int(-3, 3)]; const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0); const ab = dot(a, b); const bb = dot(b, b); const aa = dot(a, a); need(ab && a.every(Boolean) && aa !== bb); const v = [-ab, bb]; const w = a.map((x, i) => x + (v[0] / v[1]) * b[i]); const co = (u) => `(${u.join(';\\,')})`;
    return mc(r, `${M(`\\vec a${co(a)}`)} va ${M(`\\vec b${co(b)}`)} vektorlar berilgan. ${M('k')} ning qanday qiymatida ${M('\\vec a+k\\vec b')} vektor ${M('\\vec b')} vektorga perpendikulyar bo‘ladi?`, v, [[ab, bb], [-ab, aa], [-bb, ab], [ab, aa], [-ab, bb * 2]], R`${M(`(\\vec a+k\\vec b)\\cdot\\vec b=0`)}: ${M(`${ab}+${bb}k=0`)}, ${M(`k=${fr(...v)}`)}.`, [[dot(w, b), 0]], F);
  }),
];

// 33–35: bitta umumiy shart, uchta savol, oltita umumiy variant (A–F).
const group = (r, stem, items, extra, chk, image, imageAlt) => {
  const good = items.map((x) => String(x[1])); const pool = [...new Set(extra.map(String))].filter((x) => !good.includes(x)); need(new Set(good).size === 3 && pool.length >= 3);
  const options = r.shuffle([...good, ...r.shuffle(pool).slice(0, 3)]).map((x) => M(x));
  return items.map(([text, v, e]) => ({ type: 'single', stem, text, options, answer: options.indexOf(M(String(v))), explanation: e, chk, image, imageAlt }));
};
const TRI = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 5, 13], [12, 16, 20], [15, 8, 17], [15, 20, 25]];
export const s33 = [
  topicOf('Konus', (r) => {
    const [R0, h, l] = r.pick(TRI); need((R0 * R0 * h) % 3 === 0); const V = (R0 * R0 * h) / 3; const S = R0 * (R0 + l); const q = [R0 * h, R0 + l];
    return group(r, `Konus asosining radiusi ${R0} cm, balandligi ${h} cm. 33–35-topshiriqlarni A–F javoblar bilan moslashtiring.`, [
      [`Konusning hajmi ${M('V\\ (cm^3)')} bo‘lsa, ${M('\\dfrac V\\pi')} ni toping.`, V, R`${M(`\\dfrac V\\pi=\\dfrac{${R0}^2\\cdot ${h}}3=${V}`)}.`],
      [`Konusning to‘la sirti ${M('S\\ (cm^2)')} bo‘lsa, ${M('\\dfrac S\\pi')} ni toping.`, S, R`Yasovchi ${M(`l=${l}`)}. ${M(`\\dfrac S\\pi=${R0}(${R0}+${l})=${S}`)}.`],
      ['Konusga ichki chizilgan shar radiusini (cm) toping.', fr(...q), R`O‘q kesimiga ichki chizilgan aylana radiusi: ${M(`r=\\dfrac{${R0}\\cdot ${h}}{${R0}+${l}}=${fr(...q)}`)}.`],
    ], [R0 * l, V * 3, fr(R0 * h, 2 * R0 + l), S + R0, R0 * R0 * l, fr(R0 * h, l)], [[V, integral((z) => ((R0 * z) / h) ** 2, 0, h)], [S, R0 * R0 + R0 * Math.hypot(R0, h)], [q[0] / q[1], area([[-R0, 0], [R0, 0], [0, h]]) / (R0 + l)]]);
  }),
  topicOf('Muntazam to‘rtburchakli piramida', (r) => {
    const [m, h, k] = r.pick(TRI); const a = 2 * m; const V = (a * a * h) / 3; need(Number.isInteger(V)); const S = 2 * a * k; const q = [m * h, m + k];
    const image = svg(280, 230, `${poly([[30, 190], [180, 190], [250, 140]].slice(0, 2).concat([[250, 140], [140, 25]]))}${line([140, 25], [180, 190])}${line([30, 190], [100, 140], 'stroke-dasharray="5 4"')}${line([100, 140], [250, 140], 'stroke-dasharray="5 4"')}${line([140, 25], [100, 140], 'stroke-dasharray="5 4"')}${line([140, 25], [140, 165], 'stroke-dasharray="5 4"')}${label(140, 18, 'S')}${label(20, 205, 'A')}${label(185, 210, 'B')}${label(264, 145, 'C')}${label(92, 132, 'D')}${label(152, 172, 'O')}`);
    return group(r, `${M('SABCD')} muntazam to‘rtburchakli piramidada asos tomoni ${a} cm, balandligi ${h} cm. 33–35-topshiriqlarni A–F javoblar bilan moslashtiring.`, [
      [`Piramida hajmini (${M('cm^3')}) toping.`, V, R`${M(`V=\\frac13\\cdot ${a}^2\\cdot ${h}=${V}`)}.`],
      [`Piramida yon sirtini (${M('cm^2')}) toping.`, S, R`Apofema ${M(`\\sqrt{${h}^2+${m}^2}=${k}`)}. ${M(`S_{yon}=\\frac12\\cdot 4\\cdot ${a}\\cdot ${k}=${S}`)}.`],
      ['Piramidaga ichki chizilgan shar radiusini (cm) toping.', fr(...q), R`${M(`r=\\dfrac{3V}{S_{to‘la}}=\\dfrac{${3 * V}}{${S}+${a * a}}=${fr(...q)}`)}.`],
    ], [S * 2, S + a * a, V * 3, fr(m * h, k), V / 2, fr(m * h, 2 * m + k), a * h], [[V, integral((z) => ((a * z) / h) ** 2, 0, h)], [S, 4 * 0.5 * a * Math.hypot(h, a / 2)], [q[0] / q[1], (3 * V) / (S + a * a)]], image, 'SABCD piramida, O — asos markazi');
  }),
  topicOf('Uchburchak elementlari', (r) => {
    const T = r.pick(HERON); const S = Math.round(heron(T)); const [a, b, c] = T; const p = (a + b + c) / 2; const med2 = 2 * a * a + 2 * b * b - c * c; const P = place(T); const mid = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2];
    return group(r, `Uchburchakning tomonlari ${a} cm, ${b} cm va ${c} cm. 33–35-topshiriqlarni A–F javoblar bilan moslashtiring.`, [
      ['Eng katta tomonga tushirilgan balandlikni (cm) toping.', fr(2 * S, c), R`Geron formulasi bo‘yicha ${M(`S=${S}`)}. ${M(`h=\\dfrac{2S}{${c}}=${fr(2 * S, c)}`)}.`],
      ['Ichki chizilgan aylana radiusini (cm) toping.', fr(S, p), R`${M(`r=\\dfrac Sp=\\dfrac{${S}}{${p}}=${fr(S, p)}`)}.`],
      ['Eng katta tomonga o‘tkazilgan mediana uzunligining kvadratini toping.', fr(med2, 4), R`${M(`m^2=\\dfrac{2\\cdot ${a}^2+2\\cdot ${b}^2-${c}^2}4=${fr(med2, 4)}`)}.`],
    ], [fr(S, c), fr(S, 2 * p), fr(2 * S, a), fr(2 * S, b), fr(a * a + b * b, 2), fr(a * b * c, 4 * S), S], [[(2 * S) / c, (2 * area(P)) / c], [med2 / 4, dist(P[1], mid) ** 2], [S, area(P)]]);
  }),
];

export const s36 = [
  topicOf('Yuqori darajali tenglamalar', (r) => {
    const s = r.pick([3, 5, 7]); const c = r.int(1, 4); const [a, b] = [c, c + 1]; const d = a + s; const e = b + s - 2; need(b < e); const p = a * d; const q = b * e; const u2 = r.int(1, 24); const k = (u2) * (u2 + q - p); const z1 = u2; const z2 = -(q - p) - u2; const D = (z) => (a + d) ** 2 - 4 * (p - z); const n = (D(z1) > 0 ? 2 : D(z1) === 0 ? 1 : 0) + (D(z2) > 0 ? 2 : D(z2) === 0 ? 1 : 0); const f = (x) => (x + a) * (x + b) * (x + d) * (x + e) - k; need(a + d === b + e && D(z1) !== 0 && D(z2) < 0); const rs = roots(f, -30, 20, 60000); need(D(z1) > 0);
    return open(`${M(`(x+${a})(x+${b})(x+${e})(x+${d})=${k}`)} tenglama berilgan.`, ['Tenglamaning haqiqiy ildizlari nechta?', n], ['Haqiqiy ildizlar ko‘paytmasini toping.', p - z1], R`${M(`(x^2+${a + d}x+${p})(x^2+${a + d}x+${q})=${k}`)}. ${M(`y=x^2+${a + d}x+${p}`)} desak, ${M(`y(y+${q - p})=${k}`)}, ${M(`y=${z1}`)} yoki ${M(`y=${z2}`)}. Birinchisida ${M('D>0')}: ${M(`x^2+${a + d}x${t(p - z1)}=0`)}, 2 ta ildiz, ko‘paytmasi ${p - z1}; ikkinchisida ${M('D<0')}.`, [[n, rs.length], [p - z1, rs.reduce((x, y) => x * y, 1)]]);
  }),
  topicOf('Modulli tenglamalar', (r) => {
    const b = r.int(1, 4); const c = r.int(-3, 8); const c1 = r.int(2, 12); need(c); const f0 = (x) => x * x - 2 * b * x + c; const mn = c - b * b; const roots1 = (v) => { const D = b * b - c + v; return D > 0 ? 2 : D === 0 ? 1 : 0; }; const n = roots1(c1) + roots1(-c1); need(n === 4 || n === 3 || (n === 2 && mn < 0)); const sum = n === 3 ? 3 * b : n * b; const rs = roots((x) => Math.abs(f0(x)) - c1, -20, 24, 44000);
    return open(`${M(`|x^2-${2 * b}x${t(c)}|=${c1}`)} tenglama berilgan.`, ['Tenglamaning haqiqiy ildizlari nechta?', n], ['Haqiqiy ildizlar yig‘indisini toping.', sum], R`${M(`x^2-${2 * b}x${t(c)}=${c1}`)} — ${roots1(c1)} ta ildiz, ${M(`x^2-${2 * b}x${t(c)}=-${c1}`)} — ${roots1(-c1)} ta ildiz. Ildizlar ${M(`x=${b}`)} ga nisbatan simmetrik, shuning uchun yig‘indi ${M(`${n}\\cdot ${b}=${sum}`)}.`, [[n, rs.length], [sum, rs.reduce((x, y) => x + y, 0)]]);
  }),
  topicOf('Parametrli tenglamalar', (r) => {
    const m = r.int(1, 5); const n = r.int(-8, 9); need(n && (m * m + n) % 1 === 0); const v = [m * m + n, 2 * m]; const a = v[0] / v[1]; const x = [v[0] - 2 * m * m, 2 * m]; need(x[0]);
    return open(`${M(`x^2-2(a-${m})x+a^2${t(-n)}=0`)} kvadrat tenglama berilgan (${M('a')} — parametr).`, [`Tenglama yagona ildizga ega bo‘ladigan ${M('a')} ning qiymatini toping.`, fs(...v)], [`${M('a')} ning shu qiymatida tenglamaning ildizini toping.`, fs(...x)], R`${M(`\\frac D4=(a-${m})^2-a^2${t(n)}=-${2 * m}a+${m * m}${t(n)}=0`)}, ${M(`a=${fr(...v)}`)}. Ildiz ${M(`x=a-${m}=${fr(...x)}`)}.`, [[(a - m) ** 2 - (a * a - n), 0], [(x[0] / x[1]) ** 2 - 2 * (a - m) * (x[0] / x[1]) + a * a - n, 0]]);
  }),
];

export const s37 = [
  topicOf('Trigonometrik tenglamalar', (r) => {
    const fn = r.pick(['sin', 'cos']); const s0 = r.pick([1, -1]); const o = r.pick([2, -2, 3, -3]); const p = -(2 * o + s0); const q = s0 * o; const n = r.pick([2, 3, 4]); const g = (x) => (fn === 'sin' ? Math.sin(x) : Math.cos(x)); const rs = roots((x) => 2 * g(x) ** 2 + p * g(x) + q, 0, n * Math.PI, 30000); const deg = Math.round((rs[0] * 180) / Math.PI);
    const small = fn === 'sin' ? (s0 > 0 ? 30 : 210) : (s0 > 0 ? 60 : 120); let cnt = 0; for (let x = 0; x <= 180 * n; x += 30) if (Math.abs(g((x * Math.PI) / 180) - s0 / 2) < 1e-9) cnt += 1;
    return open(`${M(`2\\${fn}^2x${t(p, `\\${fn} x`)}${t(q)}=0`)} tenglama berilgan.`, ['Eng kichik musbat ildizini gradusda toping.', small], [`Tenglamaning ${M(`[0;\\,${n}\\pi]`)} kesmadagi ildizlari nechta?`, cnt], R`${M(`\\${fn} x=${fr(s0, 2)}`)} yoki ${M(`\\${fn} x=${o}`)} (yechimi yo‘q). Eng kichik musbat ildiz ${M(`${small}^\\circ`)}; ${M(`[0;${n}\\pi]`)} da ${cnt} ta ildiz bor.`, [[small, deg], [cnt, rs.length]]);
  }),
  topicOf('Trigonometrik tenglamalar', (r) => {
    const [a, b] = r.pick([[3, 1], [5, 1], [4, 2], [5, 3], [7, 3], [7, 5]]); const set = new Set(); for (let k = 0; k <= 40; k += 1) for (const d of [a - b, a + b]) { const x = [2 * k, d]; if (2 * k <= 2 * d) { const g = gcd(...x) || 1; set.add(`${x[0] / g}/${x[1] / g}`); } } const cnt = set.size; const small = [360, a + b]; const cs = []; for (let i = 0; i <= 5040; i += 1) { const x = (i * Math.PI) / 2520; if (Math.abs(Math.cos(a * x) - Math.cos(b * x)) < 1e-9) cs.push(i / 14); }
    return open(`${M(`\\cos ${a}x=\\cos ${b === 1 ? '' : b}x`)} tenglama berilgan.`, ['Eng kichik musbat ildizini gradusda toping.', fs(...small)], [`Tenglamaning ${M('[0;\\,2\\pi]')} kesmadagi ildizlari nechta?`, cnt], R`${M(`x=\\dfrac{2\\pi k}{${a - b}}`)} yoki ${M(`x=\\dfrac{2\\pi k}{${a + b}}`)}. Eng kichik musbati ${M(`\\dfrac{360^\\circ}{${a + b}}=${fr(...small)}^\\circ`)}. ${M('[0;2\\pi]')} da ikki to‘plamning takrorlanmagan ildizlari ${cnt} ta.`, [[small[0] / small[1], cs[1]], [cnt, cs.length]]);
  }),
];

export const s38 = [
  topicOf('Kvadrat funksiya', (r) => {
    const x1 = r.int(-6, -1); const x2 = r.int(1, 7); const b = x1 + x2; const c = -x1 * x2; need(b); const v = [(x2 - x1) ** 2, 4]; const f = (x) => -x * x + b * x + c;
    return open(`${M(`f(x)=-x^2${t(b, 'x')}+${c}`)} funksiya berilgan.`, ['Funksiyaning eng katta qiymatini toping.', fs(...v)], ['Grafikning koordinata o‘qlari bilan kesishgan uchta nuqtasi hosil qilgan uchburchak yuzini toping.', fs((x2 - x1) * c, 2)], R`Uchi ${M(`x_0=${fr(b, 2)}`)}, ${M(`f(x_0)=${fr(...v)}`)}. Nollari ${x1} va ${x2}, ${M(`f(0)=${c}`)}: ${M(`S=\\dfrac{${x2 - x1}\\cdot ${c}}2=${fr((x2 - x1) * c, 2)}`)}.`, [[v[0] / v[1], f(b / 2)], [((x2 - x1) * c) / 2, area([[x1, 0], [x2, 0], [0, f(0)]])]]);
  }),
  topicOf('Modulli funksiya', (r) => {
    const a = r.int(-5, 1); const b = a + r.int(3, 6); const e = r.int(1, 4); const c = b - a + 2 * e; need(a && b); const f = (x) => Math.abs(x - a) + Math.abs(x - b); let mn = 1e9; for (let x = -20; x <= 20; x += 0.25) mn = Math.min(mn, f(x)); const v = b - a + 2 * e + 1;
    return open(`${M(`f(x)=|x${t(-a)}|+|x${t(-b)}|`)} funksiya berilgan.`, ['Funksiyaning eng kichik qiymatini toping.', b - a], [`${M(`f(x)\\le ${c}`)} tengsizlikning butun yechimlari nechta?`, v], R`${M(`f(x)`)} — ${a} va ${b} nuqtalargacha masofalar yig‘indisi, eng kichigi ${b - a}. ${M(`f(x)\\le ${c}`)}: ${M(`${a - e}\\le x\\le ${b + e}`)}, ${v} ta butun son.`, [[b - a, mn], [v, count(-40, 40, (x) => f(x) <= c)]]);
  }),
];

export const s39 = [
  topicOf('Hosila grafigi va ekstremumlar', (r) => {
    const n = r.int(4, 6); const s = r.pick([1, -1]); const touch = r.int(1, n - 1); let sign = s; const signs = [sign]; for (let i = 0; i < n; i += 1) { if (i !== touch) sign = -sign; signs.push(sign); }
    let mx = 0; let mi = 0; for (let i = 0; i < n; i += 1) { if (signs[i] > 0 && signs[i + 1] < 0) mx += 1; if (signs[i] < 0 && signs[i + 1] > 0) mi += 1; } need(mx !== mi || r.next() < 0.3);
    const W = 60 * (n + 1) + 40; const y0 = 110; const X = (i) => 20 + 60 * i; const amp = signs.map(() => r.int(45, 80));
    // Har bo'lak: noldan nolgacha (sinus yoyi); chetdagilari yarim yoy.
    const pts = []; for (let i = 0; i <= n; i += 1) for (let k = i === 0 ? 10 : 0; k <= (i === n ? 10 : 20); k += 1) { const u = k / 20; const x = X(i) + 60 * u; const w = Math.sin(Math.PI * u); const lt = i > 0 && i - 1 === touch; const rt = i === touch; const shape = (lt && u < 0.5) || (rt && u > 0.5) ? w * w : w; pts.push([x, y0 - signs[i] * amp[i] * shape]); } const d = `M${pts.map((p) => p.map((z) => z.toFixed(1)).join(',')).join('L')}`;
    const image = svg(W, 220, `${line([10, y0], [W - 8, y0], 'marker-end="url(#a)"')}<defs><marker id="a" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0L6,3L0,6z"/></marker></defs>${line([X(2) + 30, 212], [X(2) + 30, 8], 'marker-end="url(#a)"')}<path d="${d}" fill="none" stroke="#1d4ed8" stroke-width="2.4"/>${label(W - 14, y0 + 20, 'x')}${label(X(2) + 44, 18, 'y')}${label(pts[0][0], y0 + 18, 'a')}${label(pts.at(-1)[0], y0 + 18, 'b')}`);
    let cx = 0; let cn = 0; for (let i = 2; i < pts.length; i += 1) { const v = (p) => Math.sign(Math.round((y0 - p[1]) * 1e6)); const nz = []; for (const p of pts.slice(0, i + 1)) if (v(p)) nz.push(v(p)); if (i === pts.length - 1) for (let j = 1; j < nz.length; j += 1) { if (nz[j - 1] > 0 && nz[j] < 0) cx += 1; if (nz[j - 1] < 0 && nz[j] > 0) cn += 1; } }
    return open(`Rasmda ${M('(a;\\,b)')} oraliqda aniqlangan ${M('f(x)')} funksiyaning ${M('f\'(x)')} hosilasi grafigi tasvirlangan.`, [`${M('f(x)')} funksiyaning maksimum nuqtalari nechta?`, mx], [`${M('f(x)')} funksiyaning minimum nuqtalari nechta?`, mi], R`Maksimumda ${M('f\'')} ishorasi “+” dan “−” ga, minimumda “−” dan “+” ga o‘zgaradi. Grafik o‘qqa urinib o‘tgan nuqtada ishora o‘zgarmaydi — u ekstremum emas. Maksimum: ${mx} ta, minimum: ${mi} ta.`, [[mx, cx], [mi, cn]], { image, imageAlt: 'f hosilasining grafigi' });
  }),
  topicOf('Hosilaning fizik ma’nosi', (r) => {
    const a = r.int(2, 5); const b = r.int(1, 9); const t0 = r.int(1, 4); const s = (x) => x ** 3 - 3 * a * x * x + (3 * a * a + b) * x; const v = (x) => 3 * x * x - 6 * a * x + 3 * a * a + b; need(t0 !== a); const h = 1e-5; let mn = 1e9; for (let x = 0; x <= 12; x += 0.01) mn = Math.min(mn, (s(x + h) - s(x - h)) / 2 / h);
    return open(`Moddiy nuqta to‘g‘ri chiziq bo‘ylab ${M(`s(t)=t^3-${3 * a}t^2+${3 * a * a + b}t`)} qonun bo‘yicha harakatlanadi (${M('s')} — metr, ${M('t')} — sekund).`, [`${M(`t=${t0}`)} s dagi oniy tezlikni (m/s) toping.`, v(t0)], ['Harakat davomidagi eng kichik tezlikni (m/s) toping.', b], R`${M(`v(t)=s'(t)=3t^2-${6 * a}t+${3 * a * a + b}`)}, ${M(`v(${t0})=${v(t0)}`)}. ${M(`v'(t)=6t-${6 * a}=0`)}, ${M(`t=${a}`)}, ${M(`v(${a})=${b}`)}.`, [[v(t0), Math.round(((s(t0 + h) - s(t0 - h)) / 2 / h) * 1e4) / 1e4], [Math.round(mn * 1000) / 1000, b]]);
  }),
];

export const s40 = [
  topicOf('Integral yordamida yuza', (r) => {
    const x1 = r.int(-3, 1); const d = r.int(2, 5); const x2 = x1 + d; const k = r.int(-2, 3); const p = k - x1 - x2; const q = x1 * x2; need(k && x1 + x2); const b = r.int(-3, 4); const v = [d ** 3, 6]; const par = (x) => x * x - (x1 + x2 - k) * x + q + b;
    return open(`${M(`y=x^2${t(p, 'x')}${t(q + b)}`)} parabola va ${M(`y=${t1(k, 'x')}${t(b)}`)} to‘g‘ri chiziq berilgan.`, ['Grafiklar kesishish nuqtalari abssissalarining yig‘indisini toping.', x1 + x2], ['Grafiklar bilan chegaralangan shakl yuzini toping.', fs(...v)], R`${M(`x^2${t(-(x1 + x2), 'x')}${t(q)}=0`)}, ${M(`x_1=${x1},\\ x_2=${x2}`)}. ${M(`S=\\displaystyle\\int_{${x1}}^{${x2}}(${k ? `${t1(k, 'x')}${t(b)}` : b}-y_{par})\\,dx=\\dfrac{(x_2-x_1)^3}6=${fr(...v)}`)}.`, [[v[0] / 6, integral((x) => k * x + b - par(x), x1, x2)], [x1 + x2, roots((x) => k * x + b - par(x), -10, 12).reduce((s, x) => s + x, 0)]]);
  }),
  topicOf('Hosila yordamida optimallashtirish', (r) => {
    const a = r.int(1, 7) * 6; const V = (x) => x * (a - 2 * x) ** 2; const v = (2 * a ** 3) / 27; need(Number.isInteger(v)); let best = [0, 0]; for (let x = 0; x <= a / 2; x += a / 6000) if (V(x) > best[1]) best = [x, V(x)];
    return open(`Tomoni ${a} cm bo‘lgan kvadrat kartonning burchaklaridan bir xil kvadratlar kesib olinib, qolgan qismidan usti ochiq quti yasaldi.`, ['Quti hajmi eng katta bo‘lishi uchun kesilgan kvadrat tomoni necha cm bo‘lishi kerak?', a / 6], [`Qutining eng katta hajmini (${M('cm^3')}) toping.`, v], R`${M(`V(x)=x(${a}-2x)^2`)}, ${M(`V'(x)=(${a}-2x)(${a}-6x)=0`)}, ${M(`x=${a / 6}`)}. ${M(`V=${a / 6}\\cdot ${(2 * a) / 3}^2=${v}`)}.`, [[a / 6, Math.round(best[0] * 1000) / 1000], [v, Math.round(best[1] * 100) / 100]]);
  }),
];

export const s41 = [
  topicOf('Urinma va kesuvchi', (r) => {
    const p = r.int(2, 9); const k = r.int(2, 4); const m = k; const T = p * m; const whole = p * m * m; need(m > 1 && whole % 1 === 0); const w = whole; const chord = w - p; const h = T; const rr = chord / 2 + 1; const c = Math.sqrt((p + chord / 2) ** 2 + (rr * rr - (chord / 2) ** 2));
    return open(`Aylana tashqarisidagi ${M('A')} nuqtadan ${M('AB')} urinma va aylanani ${M('C')} va ${M('D')} nuqtalarda kesuvchi to‘g‘ri chiziq o‘tkazilgan (${M('C')} nuqta ${M('A')} va ${M('D')} orasida). ${M(`AB=${T}`)} cm, ${M(`AC=${p}`)} cm.`, [`${M('CD')} vatar uzunligini (cm) toping.`, chord], [`${M('ABC')} uchburchak yuzi ${2 * p} ${M('cm^2')} bo‘lsa, ${M('ABD')} uchburchak yuzini (${M('cm^2')}) toping.`, 2 * w], R`${M('AB^2=AC\\cdot AD')}: ${M(`AD=${T * T}:${p}=${w}`)}, ${M(`CD=${w}-${p}=${chord}`)}. ${M('ABC')} va ${M('ABD')} uchburchaklarning ${M('B')} dan tushirilgan balandligi umumiy: ${M(`\\dfrac{S_{ABD}}{S_{ABC}}=\\dfrac{AD}{AC}=${m * m}`)}, ${M(`S_{ABD}=${2 * w}`)}.`, [[Math.sqrt(c * c - rr * rr), h], [(2 * p * w) / p, 2 * w]]);
  }),
  topicOf('To‘g‘ri burchakli uchburchak va aylanalar', (r) => {
    const [x, y, z] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]); const k = r.pick([1, 2, 3, 4]); const [a, b, c] = [x * k, y * k, z * k]; const q = (a + b - c) / 2; const d2 = [c * c - 4 * c * q, 4]; const I = [q, q]; const O = [a / 2, b / 2];
    return open(`To‘g‘ri burchakli uchburchakning katetlari ${a} cm va ${b} cm.`, ['Ichki chizilgan aylana radiusini (cm) toping.', q], ['Ichki va tashqi chizilgan aylanalar markazlari orasidagi masofaning kvadratini toping.', fs(...d2)], R`Gipotenuza ${c}, ${M(`r=\\dfrac{${a}+${b}-${c}}2=${q}`)}, ${M(`R=${fr(c, 2)}`)}. Eyler formulasi: ${M(`d^2=R^2-2Rr=${fr(...d2)}`)}.`, [[d2[0] / d2[1], dist(I, O) ** 2], [q, (a * b) / (a + b + c)]]);
  }),
];

export const s42 = [
  topicOf('To‘rtburchaklar', (r) => {
    const [a, b] = r.pick([[4, 8], [6, 8], [6, 12], [8, 12], [6, 10], [12, 16], [9, 12], [12, 18], [10, 15], [8, 16], [12, 24]]); const x = [a * a + b * b, 2 * b]; const S = [a * (a * a + b * b), 4 * b]; const X = x[0] / x[1];
    const image = svg(320, 190, `${poly([[30, 160], [290, 160], [290, 40], [30, 40]], 'stroke-dasharray="5 4"')}${poly([[30, 160], [290, 160], [290, 40]])}${line([30, 160], [290, 40])}${label(20, 176, 'A')}${label(300, 176, 'D')}${label(302, 36, 'C')}${label(20, 36, 'B')}`);
    return open(`${M('ABCD')} to‘g‘ri to‘rtburchak shaklidagi qog‘ozda ${M(`AB=${a}`)} cm, ${M(`BC=${b}`)} cm. Qog‘oz ${M('AC')} diagonal bo‘ylab buklandi, bunda ${M('BC')} va ${M('AD')} tomonlar ${M('E')} nuqtada kesishdi.`, [`${M('AE')} kesma uzunligini (cm) toping.`, fs(...x)], [`Ikki qavat bo‘lib qolgan ${M('AEC')} uchburchak yuzini (${M('cm^2')}) toping.`, fs(...S)], R`${M('AE=EC=x')} (diagonaldagi burchaklar teng). ${M(`x^2=${a}^2+(${b}-x)^2`)}, ${M(`x=${fr(...x)}`)}. ${M(`S=\\dfrac{AE\\cdot CD}2=${fr(...S)}`)}.`, [[X, Math.sqrt(a * a + (b - X) ** 2)], [S[0] / S[1], area([[0, 0], [X, 0], [b, a]])]], { image, imageAlt: 'ABCD to‘g‘ri to‘rtburchak va AC diagonal' });
  }),
  topicOf('Aylanaga tashqi chizilgan trapetsiya', (r) => {
    const [m, n] = r.pick([[1, 4], [4, 9], [1, 9], [9, 16], [2, 8], [4, 16], [9, 25], [2, 18]]); const k = r.pick([1, 2, 3]); const [a, b] = [m * k, n * k]; const h = Math.sqrt(a * b); const leg = [a + b, 2]; const S = [(a + b) * h, 2];
    return open(`Teng yonli trapetsiyaga aylana ichki chizilgan. Trapetsiya asoslari ${a} cm va ${b} cm.`, ['Trapetsiyaning yon tomonini (cm) toping.', fs(...leg)], [`Trapetsiya yuzini (${M('cm^2')}) toping.`, fs(...S)], R`Tashqi chizilgan to‘rtburchakda qarama-qarshi tomonlar yig‘indisi teng: yon tomon ${M(`\\dfrac{${a}+${b}}2=${fr(...leg)}`)}. ${M(`h=\\sqrt{${a}\\cdot ${b}}=${h}`)}, ${M(`S=${fr(...S)}`)}.`, [[leg[0] / 2, Math.hypot((b - a) / 2, h)], [S[0] / 2, area([[0, 0], [b, 0], [(b + a) / 2, h], [(b - a) / 2, h]])]]);
  }),
];

export const s43 = [
  topicOf('Aylana va to‘g‘ri chiziq', (r) => {
    const a = r.int(-4, 5); const b = r.int(-5, 4); const R0 = r.int(2, 5); const D = R0 + r.int(1, 5); const [A, B] = r.pick([[3, 4], [4, 3], [6, 8], [5, 12], [8, 6]]); const L = Math.hypot(A, B); const c = D * L - A * a - B * b; const q = a * a + b * b - R0 * R0; need(a && b && c && q); let mn = 1e9; for (let i = 0; i < 40000; i += 1) { const w = (i * Math.PI) / 20000; mn = Math.min(mn, Math.abs(A * (a + R0 * Math.cos(w)) + B * (b + R0 * Math.sin(w)) + c) / L); }
    return open(`${M(`x^2+y^2${t(-2 * a, 'x')}${t(-2 * b, 'y')}${t(q)}=0`)} aylana va ${M(`${A}x+${B}y${t(c)}=0`)} to‘g‘ri chiziq berilgan.`, ['Aylana radiusini toping.', R0], ['Aylana nuqtalaridan to‘g‘ri chiziqqacha bo‘lgan eng qisqa masofani toping.', D - R0], R`${M(`(x${t(-a)})^2+(y${t(-b)})^2=${R0 * R0}`)}, markaz ${M(`(${a};${b})`)}, ${M(`R=${R0}`)}. Markazdan to‘g‘ri chiziqqacha ${M(`\\dfrac{|${A * a}${t(B * b)}${t(c)}|}{${L}}=${D}`)}. Eng qisqa masofa ${M(`${D}-${R0}=${D - R0}`)}.`, [[Math.sqrt(a * a + b * b - q), R0], [Math.round(mn * 1e5) / 1e5, D - R0]]);
  }),
  topicOf('Koordinatalar usuli', (r) => {
    const A = [r.int(-5, 2), r.int(-4, 3)]; const [p, q] = r.pick([[3, 4], [4, 3], [6, 8], [5, 12], [8, 6]]); const B = [A[0] + p, A[1] + q]; const P = [r.int(-6, 7), r.int(-6, 7)]; const S2 = Math.abs((B[0] - A[0]) * (P[1] - A[1]) - (P[0] - A[0]) * (B[1] - A[1])); const L = Math.hypot(p, q); need(S2 > 5); const c = (X) => `(${X.join(';\\,')})`; const [a, b, d] = [dist(B, P), dist(A, P), L]; const s = (a + b + d) / 2;
    return open(`Uchlari ${M(`A${c(A)}`)}, ${M(`B${c(B)}`)}, ${M(`C${c(P)}`)} nuqtalarda bo‘lgan uchburchak berilgan.`, ['Uchburchak yuzini toping.', fs(S2, 2)], [`${M('C')} uchidan ${M('AB')} tomonga tushirilgan balandlikni toping.`, fs(S2, L)], R`${M(`\\vec{AB}(${p};${q})`)}, ${M(`\\vec{AC}(${P[0] - A[0]};${P[1] - A[1]})`)}. ${M(`S=\\frac12|${p}\\cdot(${P[1] - A[1]})-${q}\\cdot(${P[0] - A[0]})|=${fr(S2, 2)}`)}. ${M(`AB=${L}`)}, ${M(`h=\\dfrac{2S}{AB}=${fr(S2, L)}`)}.`, [[S2 / 2, Math.sqrt(s * (s - a) * (s - b) * (s - d))]]);
  }),
];

export const s44 = [
  topicOf('Parallelepiped', (r) => {
    const [a, b, c, d] = r.pick([[2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [4, 4, 7, 9], [2, 10, 11, 15], [6, 2, 3, 7], [8, 9, 12, 17]]); const v = [a * b * c, 3]; const [A, P, Q, W] = [[0, 0, 0], [a, b, 0], [a, 0, c], [0, b, c]]; const u = [P, Q, W].map((x) => x.map((z, i) => z - A[i])); const det = u[0][0] * (u[1][1] * u[2][2] - u[1][2] * u[2][1]) - u[0][1] * (u[1][0] * u[2][2] - u[1][2] * u[2][0]) + u[0][2] * (u[1][0] * u[2][1] - u[1][1] * u[2][0]);
    return open(`${M('ABCDA_1B_1C_1D_1')} to‘g‘ri burchakli parallelepipedda ${M(`AB=${a}`)}, ${M(`AD=${b}`)}, ${M(`AA_1=${c}`)}.`, [`${M('AC_1')} diagonal uzunligini toping.`, d], [`Uchlari ${M('A,\\ C,\\ B_1,\\ D_1')} nuqtalarda bo‘lgan piramida hajmini toping.`, fs(...v)], R`${M(`AC_1=\\sqrt{${a}^2+${b}^2+${c}^2}=${d}`)}. Parallelepipeddan hajmi ${M('\\frac16abc')} bo‘lgan 4 ta burchak piramida olib tashlanadi: ${M(`V=abc-\\frac46abc=\\dfrac{${a * b * c}}3${(a * b * c) % 3 ? '' : `=${fr(...v)}`}`)}.`, [[v[0] / 3, Math.abs(det) / 6], [d, Math.hypot(a, b, c)]]);
  }),
  topicOf('Konusga ichki chizilgan silindr', (r) => {
    const R0 = r.int(1, 5) * 3; const H = r.int(1, 6) * 3; const h = r.int(1, H - 1); const q = [R0 * (H - h), H]; const v = (4 * R0 * R0 * H) / 27; need(Number.isInteger(v)); let best = 0; for (let y = 0; y <= H; y += H / 6000) best = Math.max(best, ((R0 * (H - y)) / H) ** 2 * y); need(h !== H / 3);
    return open(`Asosining radiusi ${R0} cm, balandligi ${H} cm bo‘lgan konusga silindr ichki chizilgan (silindrning pastki asosi konus asosida yotadi).`, [`Silindr balandligi ${h} cm bo‘lsa, uning asos radiusini (cm) toping.`, fs(...q)], [`Shunday silindrlarning eng katta hajmi ${M('V')} bo‘lsa, ${M('\\dfrac V\\pi')} ni toping.`, v], R`O‘xshashlik: ${M(`r=\\dfrac{${R0}(${H}-h)}{${H}}`)}, ${M(`h=${h}`)} da ${M(`r=${fr(...q)}`)}. ${M('V(h)=\\pi r^2h')} hosilasi ${M(`h=\\frac{H}3=${H / 3}`)} da nol: ${M(`\\dfrac V\\pi=\\left(\\frac23\\cdot ${R0}\\right)^2\\cdot ${H / 3}=${v}`)}.`, [[q[0] / q[1], R0 - (R0 * h) / H], [v, Math.round(best * 1000) / 1000]]);
  }),
];

export const s45 = [
  topicOf('Matematik modellashtirish', (r) => {
    const p = r.int(6, 12) * 5; const cst = p - r.int(3, 6) * 5; const n = r.int(4, 10) * 10; const k = r.pick([1, 2, 4, 5]); const pr = (x) => (p + x - cst) * (n - k * x); const x0 = (n / k - (p - cst)) / 2; need(Number.isInteger(x0) && x0 > 1 && x0 < n / k); const x1 = r.int(1, x0 - 1); let bi = 0; for (let x = 0; x <= n / k; x += 1) if (pr(x) > pr(bi)) bi = x;
    return open(`Do‘kon tannarxi ${cst} ming so‘m bo‘lgan kitobni ${p} ming so‘mdan sotganda bir oyda ${n} ta kitob sotiladi. Narx har 1 ming so‘mga oshirilganda sotuv ${k} taga kamayadi.`, [`Narx ${p + x1} ming so‘m bo‘lsa, oylik foyda necha ming so‘m bo‘ladi?`, pr(x1)], ['Oylik foyda eng katta bo‘lishi uchun kitob narxi necha ming so‘m bo‘lishi kerak?', p + x0], R`Narx ${M('x')} ming so‘mga oshsa, foyda ${M(`f(x)=(${p - cst}+x)(${n}-${k === 1 ? '' : k}x)`)}. ${M(`f(${x1})=${pr(x1)}`)}. Parabola uchi ${M(`x=${x0}`)}, narx ${M(`${p}+${x0}=${p + x0}`)} ming so‘m.`, [[bi, x0], [pr(x1), (p + x1) * (n - k * x1) - cst * (n - k * x1)]]);
  }),
  topicOf('Ehtimollik', (r) => {
    const a = r.int(3, 7); const b = r.int(2, 6); const T = a + b; const A = [a * b, C(T, 2)]; const B = [C(T, 3) - C(a, 3), C(T, 3)]; let x = 0; let y = 0; let n2 = 0; let n3 = 0; for (let i = 0; i < T; i += 1) for (let j = i + 1; j < T; j += 1) { n2 += 1; if ((i < a) !== (j < a)) x += 1; for (let k = j + 1; k < T; k += 1) { n3 += 1; if (k >= a) y += 1; } }
    return open(`Qutida ${a} ta oq va ${b} ta qora shar bor.`, ['Tavakkaliga olingan 2 ta sharning turli rangda bo‘lish ehtimolini toping.', fs(...A)], ['Tavakkaliga olingan 3 ta shar ichida kamida bittasi qora bo‘lish ehtimolini toping.', fs(...B)], R`a) ${M(`\\dfrac{${a}\\cdot ${b}}{C_{${T}}^2}=${fr(...A)}`)}. b) Qarama-qarshi hodisa — uchalasi oq: ${M(`1-\\dfrac{C_{${a}}^3}{C_{${T}}^3}=1-${fr(C(a, 3), C(T, 3))}=${fr(...B)}`)}.`, [[A[0] / A[1], x / n2], [B[0] / B[1], y / n3]]);
  }),
  topicOf('Statistika', (r) => {
    const base = Array.from({ length: 6 }, () => r.int(3, 20)); const m = r.int(8, 15); const x = m * 7 - base.reduce((s, z) => s + z, 0); need(x > 2 && x < 30); const all = [...base, x].sort((u, v) => u - v);
    return open(`Yetti o‘quvchining test ballari: ${base.join('; ')}; ${M('x')}. Ballarning o‘rta arifmetigi ${m} ga teng.`, [`${M('x')} ni toping.`, x], ['Shu yetti ballning medianasini toping.', all[3]], R`${M(`x=7\\cdot ${m}-${m * 7 - x}=${x}`)}. O‘sish tartibida: ${all.join('; ')}. O‘rtadagi (4-) son — ${all[3]}.`, [[(base.reduce((s, z) => s + z, 0) + x) / 7, m], [all.filter((z) => z <= all[3]).length >= 4 && all.filter((z) => z >= all[3]).length >= 4 ? 1 : 0, 1]]);
  }),
];
