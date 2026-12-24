// 1–23, 31–32-topshiriqlar (yopiq, bitta javobli). Har qolip: (r) => mc(...). chk — [javob, mustaqil hisob] juftliklari.
import { R, need, gcd, C, fr, sq, isSq, t, t1, neg, M, money, mc, integral, roots, count } from './kit.mjs';

const one = (s) => (s === '1' ? '' : s);
const topicOf = (topic, make) => Object.assign(make, { topic });

export const s1 = [
  topicOf('Bo‘luvchilar va karralilar', (r) => {
    const [a, b, c] = [r.int(3, 5), r.int(1, 3), 1]; const p = r.pick([5, 7]); const n = 2 ** a * 3 ** b * p ** c; const m = r.pick([6, 12, 2 * p, 4 * p]);
    const v = count(1, n, (d) => n % d === 0 && d % m === 0); const all = (a + 1) * (b + 1) * (c + 1); need(v > 3);
    const k = n / m; const parts = []; let z = k; for (const q of [2, 3, p]) { let e = 0; while (z % q === 0) { z /= q; e += 1; } if (e) parts.push([q, e]); }
    return mc(r, `${n} sonining ${m} ga karrali bo‘lgan natural bo‘luvchilari nechta?`, v, [all, all - v, v + 2, v - 1, v + 4], R`${M(`${n}:${m}=${k}=${parts.map(([q, e]) => `${q}^{${e}}`).join('\\cdot ')}`)}. Izlangan bo‘luvchilar soni ${k} ning bo‘luvchilari soniga teng: ${M(`${parts.map(([, e]) => `(${e}+1)`).join('')}=${v}`)}.`, [[v, parts.reduce((x, [, e]) => x * (e + 1), 1)]]);
  }),
  topicOf('EKUB va EKUK', (r) => {
    const d = r.int(4, 12); const [u, v] = r.pick([[2, 3 * 5], [3, 4 * 5], [3, 2 * 7], [4, 9 * 5], [5, 4 * 3], [7, 2 * 3]]); const k = u * v; let best = Infinity; let w = 1;
    for (let i = 1; i <= k; i += 1) if (k % i === 0 && gcd(i, k / i) === 1 && i + k / i < best) { best = i + k / i; w = i; }
    let br = Infinity; for (let i = d; i <= d * k; i += d) if ((d * k) % i === 0) for (let j = d; j <= d * k; j += d) if (gcd(i, j) === d && (i * j) / d === d * k) br = Math.min(br, i + j);
    return mc(r, `Ikki natural sonning EKUBi ${d} ga, EKUKi ${d * k} ga teng. Shu sonlar yig‘indisining eng kichik qiymatini toping.`, d * best, [d * (k + 1), d * best + d, d * best - d, d * best + 2 * d, d * k], R`Sonlar ${M(`${d}m`)} va ${M(`${d}n`)}, bunda ${M(`mn=${k}`)}, EKUB(m, n) = 1. ${M('m+n')} eng kichik bo‘lishi uchun ${M(`m=${w},\\ n=${k / w}`)}: ${M(`${d}\\cdot(${w}+${k / w})=${d * best}`)}.`, [[d * best, br]]);
  }),
];

export const s2 = [
  topicOf('Davriy o‘nli kasrlar', (r) => {
    const p = r.pick([18, 27, 36, 45, 54, 63, 72]); const a = r.int(1, 6); const b = r.int(1, 8); const k = r.pick([11, 22, 33]);
    const num = (p * 90 + (10 * a + b - a) * 99) * k; const den = 99 * 90; const x = num / den; need(!Number.isInteger(x)); const g = gcd(num, den); need(den / g < 100);
    const w = (P, Q) => { const h = gcd(P, Q); return [P / h, Q / h]; };
    return mc(r, `Hisoblang: ${M(`(0,(${p})+0,${a}(${b}))\\cdot ${k}`)}.`, w(num, den), [w((p * 10 + (10 * a + b)) * k, 990), w((p * 90 + (10 * a + b) * 100) * k, 9000), w((p + 10 * a + b) * k, 99), w((p * 90 + (10 * a + b - a) * 99) * k + den, den), w((p * 90 - (10 * a + b - a) * 99) * k + 3 * den, den)], R`${M(`0,(${p})=${fr(p, 99)}`)}, ${M(`0,${a}(${b})=\\dfrac{${10 * a + b}-${a}}{90}=${fr(10 * a + b - a, 90)}`)}. Yig‘indini ${k} ga ko‘paytirsak: ${M(fr(num, den))}.`, [[x, (Number(`0.${String(p).repeat(8)}`) + Number(`0.${a}${String(b).repeat(15)}`)) * k]], { f: ([P, Q]) => M(fr(P, Q)) });
  }),
  topicOf('Qoldiqli bo‘lish', (r) => {
    const [a, b] = r.pick([[7, 3], [8, 7], [3, 2], [13, 8], [17, 12], [23, 7]]); const m = r.int(41, 99); const n = r.int(31, 89); const last = (x, y) => Number((BigInt(x) ** BigInt(y)) % 10n); const v = (last(a, m) + last(b, n)) % 10;
    const cyc = (x) => [1, 2, 3, 4].map((i) => last(x, i)).join(', '); const A = cyc(a).split(', ')[(m + 3) % 4]; const B = cyc(b).split(', ')[(n + 3) % 4]; need(v > 0);
    return mc(r, `${M(`${a}^{${m}}+${b}^{${n}}`)} yig‘indini 10 ga bo‘lgandagi qoldiqni toping.`, v, [(v + 2) % 10, (v + 4) % 10, (v + 6) % 10, (v + 8) % 10, (v + 5) % 10], R`Oxirgi raqamlar 4 davr bilan takrorlanadi: ${a} uchun ${cyc(a)}; ${b} uchun ${cyc(b)}. ${M(`${m}`)} ni 4 ga bo‘lsak qoldiq ${m % 4}, demak birinchi had ${A} bilan; ${M(`${n}`)} da qoldiq ${n % 4}, ikkinchi had ${B} bilan tugaydi. ${M(`${A}+${B}=${+A + +B}`)}, qoldiq ${v}.`, [[v, (+A + +B) % 10]]);
  }),
];

export const s3 = [
  topicOf('Foiz va aralashmalar', (r) => {
    const x = r.pick([10, 15, 20, 25]); const y = r.pick([40, 45, 50, 60, 70]); const m1 = r.int(4, 18) * 20; const m2 = r.int(3, 18) * 20; const z = (x * m1 + y * m2) / (m1 + m2); need(Number.isInteger(z) && m1 !== m2);
    return mc(r, `Massasi ${m1} g bo‘lgan ${x}% li tuz eritmasiga ${y}% li eritmadan qo‘shib, ${z}% li eritma hosil qilindi. ${y}% li eritmadan necha gramm qo‘shilgan?`, m2, [m2 + 20, m2 - 20, m2 + 40, m1 + m2, m1], R`${M(`${x}\\cdot ${m1}+${y}m=${z}(${m1}+m)`)}, bundan ${M(`${y - z}m=${(z - x) * m1}`)}, ${M(`m=${m2}`)} g.`, [[(0.01 * x * m1 + 0.01 * y * m2) / (m1 + m2), z / 100]]);
  }),
  topicOf('Foizga oid masalalar', (r) => {
    const p = r.pick([10, 20, 25, 30, 40, 50]); const q = r.pick([10, 15, 20, 30, 40]); const x0 = r.int(3, 24) * 20000; const x = (x0 * (100 + p) * (100 - q)) / 10000; need(Number.isInteger(x) && p !== q);
    return mc(r, `Mahsulot narxi avval ${p}% ga oshirildi, keyin yangi narx ${q}% ga tushirildi. Shundan so‘ng u ${money(x)} so‘m bo‘ldi. Mahsulotning dastlabki narxi necha so‘m bo‘lgan?`, x0, [Math.round(x / (1 + (p - q) / 100) / 1000) * 1000, x0 + 20000, x0 - 20000, x0 + 40000], R`Dastlabki narx ${M('x')} bo‘lsin: ${M(`x\\cdot ${(100 + p) / 100}\\cdot ${(100 - q) / 100}=${x}`.replace(/(\d)\.(\d)/g, '$1,$2'))}, bundan ${M(`x=${x0}`)} so‘m.`, [[x, (x0 + (x0 * p) / 100) - ((x0 + (x0 * p) / 100) * q) / 100]], { f: (n) => `${money(n)}` });
  }),
];

export const s4 = [
  topicOf('Ishga oid masalalar', (r) => {
    const a = r.pick([10, 12, 15, 18, 20, 24, 30]); const b = r.pick([12, 15, 20, 24, 30, 36, 40]); const h = r.int(2, 8); const v = b - h - (b * h) / a; need(a !== b && Number.isInteger(v) && v > 1);
    return mc(r, `Bir ishni birinchi usta ${a} soatda, ikkinchi usta ${b} soatda bajaradi. Ular ${h} soat birga ishlagach, birinchi usta ketdi. Qolgan ishni ikkinchi usta necha soatda tugatadi?`, v, [b - h, v + 1, v - 1, v + 2, v + h], R`Birgalikda bajarilgan qism: ${M(`${h}\\left(\\frac1{${a}}+\\frac1{${b}}\\right)=${fr(h * (a + b), a * b)}`)}. Qolgani ${M(fr(a * b - h * (a + b), a * b))}, ikkinchi ustaga ${M(`${fr(a * b - h * (a + b), a * b)}\\cdot ${b}=${v}`)} soat kerak.`, [[h / a + (h + v) / b, 1]]);
  }),
  topicOf('Harakatga oid masalalar', (r) => {
    const v = r.int(12, 30); const u = r.int(2, 5); const t1h = r.int(2, 6); const S = (v + u) * t1h; const t2 = S / (v - u); need(Number.isInteger(t2 * 2) && t2 !== t1h);
    return mc(r, `Kater daryo oqimi bo‘ylab ${S} km masofani ${t1h} soatda, oqimga qarshi shu masofani ${String(t2).replace('.', ',')} soatda bosib o‘tdi. Katerning turg‘un suvdagi tezligini (km/soat) toping.`, v, [v + u, v - u, v + 1, v - 1, v + 2], R`Oqim bo‘ylab tezlik ${M(`${v + u}`)}, oqimga qarshi ${M(`${v - u}`)} km/soat. Turg‘un suvdagi tezlik ular o‘rta arifmetigi: ${M(`\\dfrac{${v + u}+${v - u}}{2}=${v}`)}.`, [[(S / t1h + S / t2) / 2, v]]);
  }),
];

export const s5 = [
  topicOf('Ildizli ifodalar', (r) => {
    const m = r.int(5, 13); const n = r.pick([2, 3, 5, 6, 7]); need(m > n && gcd(m, n) === 1 && !isSq(m * n)); const plus = r.next() < 0.5;
    return mc(r, `Soddalashtiring: ${M(`\\sqrt{${m + n}+2\\sqrt{${m * n}}}${plus ? '+' : '-'}\\sqrt{${m + n}-2\\sqrt{${m * n}}}`)}.`, plus ? sq(m, 2) : sq(n, 2), [plus ? sq(n, 2) : sq(m, 2), sq(m), sq(n), sq(m + n, 2)], R`${M(`${m + n}\\pm2\\sqrt{${m * n}}=(\\sqrt{${m}}\\pm\\sqrt{${n}})^2`)}. Ifoda ${M(`(\\sqrt{${m}}+\\sqrt{${n}})${plus ? '+' : '-'}(\\sqrt{${m}}-\\sqrt{${n}})=${plus ? sq(m, 2) : sq(n, 2)}`)}.`, [[2 * Math.sqrt(plus ? m : n), Math.sqrt(m + n + 2 * Math.sqrt(m * n)) + (plus ? 1 : -1) * Math.sqrt(m + n - 2 * Math.sqrt(m * n))]]);
  }),
  topicOf('Maxrajni irratsionallikdan qutqarish', (r) => {
    const a = r.int(1, 5); const b = r.int(a + 4, a + 9); const v = b - a; let s = 0; for (let k = a * a; k < b * b; k += 1) s += 1 / (Math.sqrt(k) + Math.sqrt(k + 1));
    return mc(r, `Yig‘indini hisoblang: ${M(`\\dfrac1{\\sqrt{${a * a}}+\\sqrt{${a * a + 1}}}+\\dfrac1{\\sqrt{${a * a + 1}}+\\sqrt{${a * a + 2}}}+\\ldots+\\dfrac1{\\sqrt{${b * b - 1}}+\\sqrt{${b * b}}}`)}.`, v, [b, b + a, v + 1, v - 1], R`${M('\\dfrac1{\\sqrt k+\\sqrt{k+1}}=\\sqrt{k+1}-\\sqrt k')}. Oraliq hadlar qisqaradi: ${M(`\\sqrt{${b * b}}-\\sqrt{${a * a}}=${b}-${a}=${v}`)}.`, [[v, s]]);
  }),
];

const orders = (r, names, values, f) => { const idx = [0, 1, 2].sort((x, y) => values[x] - values[y]); const o = (l) => M(l.map((i) => names[i]).join('<')); const [x, y, z] = idx; return f(o(idx), [o([z, y, x]), o([y, x, z]), o([x, z, y]), o([y, z, x])]); };
export const s6 = [
  topicOf('Darajalarni taqqoslash', (r) => {
    const m = r.pick([10, 11, 12, 15, 20, 25]); const set = r.shuffle(r.pick([[[2, 5], [3, 3], [5, 2]], [[2, 3], [3, 2], [7, 1]], [[2, 7], [5, 3], [11, 2]], [[2, 6], [3, 4], [5, 2]], [[2, 4], [3, 3], [13, 1]]])); const v = set.map(([a, k]) => a ** k); const N = ['a', 'b', 'c'];
    return orders(r, N, v, (ok, bad) => mc(r, `${M(`a=${set[0][0]}^{${set[0][1] * m}},\\ b=${set[1][0]}^{${set[1][1] * m}},\\ c=${set[2][0]}^{${set[2][1] * m}}`)} sonlarni o‘sish tartibida joylashtiring.`, ok, bad, R`Umumiy ko‘rsatkich ${m}: ${M(`a=(${set[0][0]}^{${set[0][1]}})^{${m}}=${v[0]}^{${m}},\\ b=${v[1]}^{${m}},\\ c=${v[2]}^{${m}}`)}. Asoslarni taqqoslaymiz: ${ok}.`, set.map(([a, k], i) => [m * Math.log(v[i]), k * m * Math.log(a)]), { f: (x) => x }));
  }),
  topicOf('Ildizlarni taqqoslash', (r) => {
    const a = r.int(2, 6); const b = r.int(3, 15); const c = r.int(10, 200); const v = [a ** 3, b ** 2, c]; need(new Set(v).size === 3 && Math.max(...v) < 6 * Math.min(...v) && !isSq(a) && ![8, 27, 64, 125].includes(b));
    return orders(r, ['a', 'b', 'c'], v, (ok, bad) => mc(r, `${M(`a=\\sqrt{${a}},\\ b=\\sqrt[3]{${b}},\\ c=\\sqrt[6]{${c}}`)} sonlarni o‘sish tartibida joylashtiring.`, ok, bad, R`6-darajaga ko‘taramiz: ${M(`a^6=${a}^3=${a ** 3},\\ b^6=${b}^2=${b * b},\\ c^6=${c}`)}. Demak, ${ok}.`, [[Math.sqrt(a) ** 6, v[0]], [Math.cbrt(b) ** 6, v[1]]], { f: (x) => x }));
  }),
];

export const s7 = [
  topicOf('Irratsional ifodalar', (r) => {
    const b = r.int(2, 5); const a = b * b + r.pick([2, 3, 4, 6, -1, -2]); const k = r.int(2, 9); need(a > 1 && !isSq(a)); const D = a - b * b; const n = 2 * b * k;
    return mc(r, `Hisoblang: ${M(`\\left(\\dfrac1{\\sqrt{${a}}-${b}}-\\dfrac1{\\sqrt{${a}}+${b}}\\right)\\cdot ${k}`)}.`, [n, D], [[-n, D], [b * k, D], [n, a + b * b], [2 * n, D], [k * 2, D]], R`Umumiy maxraj: ${M(`(\\sqrt{${a}}-${b})(\\sqrt{${a}}+${b})=${a}-${b * b}=${D}`)}. Surat: ${M(`(\\sqrt{${a}}+${b})-(\\sqrt{${a}}-${b})=${2 * b}`)}. Javob: ${M(`\\dfrac{${2 * b}\\cdot ${k}}{${D}}=${fr(n, D)}`)}.`, [[n / D, (1 / (Math.sqrt(a) - b) - 1 / (Math.sqrt(a) + b)) * k]], { f: ([p, q]) => M(fr(p, q)) });
  }),
  topicOf('Logarifmik ifodalar', (r) => {
    const i = r.int(1, 4); const j = r.int(1, 3); const n = 2 ** i * 3 ** j; const inv = r.next() < 0.5; const base = inv ? 5 : 15; const den = inv ? '1-a' : '1-a+b'; const f = (x) => M(x); const num = `${t1(i, 'a')}${t(j, 'b')}`; const [L2, L3] = [Math.log10(2), Math.log10(3)];
    return mc(r, `${M('\\lg2=a')}, ${M('\\lg3=b')} bo‘lsa, ${M(`\\log_{${base}}${n}`)} ni ${M('a')} va ${M('b')} orqali ifodalang.`, `\\dfrac{${num}}{${den}}`, [`\\dfrac{${num}}{${inv ? '1+a' : '1+a+b'}}`, `\\dfrac{${t1(j, 'a')}${t(i, 'b')}}{${den}}`.replace(i === j ? /^.*$/ : /$^/, `\\dfrac{${num}}{a-1}`), `\\dfrac{${den}}{${num}}`, `\\dfrac{${num}}{a+b}`], R`${M(`\\lg${n}=\\lg(2^{${i}}\\cdot3^{${j}})=${num}`)}; ${M(`\\lg5=\\lg\\frac{10}2=1-a`)}${inv ? '' : `, ${M('\\lg15=\\lg5+\\lg3=1-a+b')}`}. ${M(`\\log_{${base}}${n}=\\dfrac{\\lg${n}}{\\lg${base}}=\\dfrac{${num}}{${den}}`)}.`, [[(i * L2 + j * L3) / (inv ? 1 - L2 : 1 - L2 + L3), Math.log(n) / Math.log(base)]], { f });
  }),
  topicOf('Ratsional ko‘rsatkichli daraja', (r) => {
    const [p, q] = r.pick([[2, 3], [3, 4], [5, 6], [1, 2]]); const [m, n] = r.pick([[1, 4], [1, 3], [1, 6], [1, 2]]); const [u, w] = r.pick([[1, 12], [5, 12], [7, 12], [1, 6]]); const e = 12 * (p / q + m / n - u / w); const E = Math.round(e); need(E >= 4 && E <= 12 && E % 12 !== 0); const b = r.pick([2, 3]); need(b === 2 || E < 8); const X = b ** 12;
    return mc(r, `${M(`x=${b}^{12}`)} bo‘lsa, ${M(`\\dfrac{x^{\\frac{${p}}{${q}}}\\cdot\\sqrt[${n}]{x}}{x^{\\frac{${u}}{${w}}}}`)} ifodaning qiymatini toping.`, b ** E, [b ** (E + 1), b ** (E - 1), b ** (E + 2), b ** (E - 2)], R`Ko‘rsatkichlar: ${M(`\\frac{${p}}{${q}}+\\frac{${m}}{${n}}-\\frac{${u}}{${w}}=${fr(E, 12)}`)}. ${M(`(${b}^{12})^{${fr(E, 12).replace('dfrac', 'frac')}}=${b}^{${E}}=${b ** E}`)}.`, [[Math.log(b ** E), Math.log((X ** (p / q) * X ** (m / n)) / X ** (u / w))]]);
  }),
];

export const s8 = [
  topicOf('Arifmetik progressiya', (r) => {
    const a = r.int(2, 5); const b = r.int(-6, 7); const k = r.int(7, 15); need(b); const S = (n) => a * n * n + b * n; const v = S(k) - S(k - 1);
    return mc(r, `Arifmetik progressiyaning dastlabki ${M('n')} ta hadi yig‘indisi ${M(`S_n=${a}n^2${t(b, 'n')}`)} formula bilan berilgan. Progressiyaning ${k}-hadini toping.`, v, [S(k), v + 2 * a, v - 2 * a, v + a, a * (2 * k + 1) + b + 1], R`${M(`a_{${k}}=S_{${k}}-S_{${k - 1}}=${S(k)}-${neg(S(k - 1))}=${v}`)}.`, [[v, a + b + (k - 1) * 2 * a]]);
  }),
  topicOf('Arifmetik progressiya', (r) => {
    const n = r.pick([15, 17, 19, 21, 23, 25]); const i = r.int(3, 6); const j = n + 1 - i; const a1 = r.int(-5, 9); const d = r.int(2, 6); const s = 2 * a1 + (n - 1) * d; const v = (s * n) / 2; need(Number.isInteger(v) && v > 40);
    let sum = 0; for (let k = 0; k < n; k += 1) sum += a1 + k * d;
    return mc(r, `Arifmetik progressiyada ${M(`a_{${i}}+a_{${j}}=${s}`)}. Dastlabki ${n} ta hadining yig‘indisini toping.`, v, [s * n, v + s / 2, v - s / 2, v + s, v - s].filter(Number.isInteger).concat([v + 2 * s, v + n]), R`${M(`${i}+${j}=${n}+1`)} bo‘lgani uchun ${M(`a_1+a_{${n}}=${s}`)}. ${M(`S_{${n}}=\\dfrac{${s}}2\\cdot ${n}=${v}`)}.`, [[v, sum]]);
  }),
];

export const s9 = [
  topicOf('Cheksiz kamayuvchi geometrik progressiya', (r) => {
    const q = r.pick([2, 3, 4, 5]); const b = r.int(2, 12); const n = b * b * q * q; const D = q * q - 1; let s = 0; for (let i = 0; i < 80; i += 1) s += (b / q ** i) ** 2;
    return mc(r, `Cheksiz kamayuvchi geometrik progressiyaning birinchi hadi ${b} ga, yig‘indisi ${M(fr(b * q, q - 1))} ga teng. Shu progressiya hadlari kvadratlarining yig‘indisini toping.`, [n, D], [[b * b * q * q, (q - 1) * (q - 1)], [b * b * q, q - 1], [b * b * q * q, q * q + 1], [b * q * q, D], [n + D, D]], R`${M(`\\dfrac{${b}}{1-q}=${fr(b * q, q - 1)}`)}, bundan ${M(`q=\\frac1{${q}}`)}. Kvadratlar ham progressiya: ${M(`\\dfrac{b_1^2}{1-q^2}=\\dfrac{${b * b}}{1-\\frac1{${q * q}}}=${fr(n, D)}`)}.`, [[n / D, s]], { f: ([x, y]) => M(fr(x, y)) });
  }),
  topicOf('Geometrik progressiya', (r) => {
    const q = r.pick([2, 3, -2]); const b1 = r.int(2, 9); const n = r.pick([5, 6]); const v = (b1 * (q ** n - 1)) / (q - 1); let s = 0; for (let i = 0; i < n; i += 1) s += b1 * q ** i;
    return mc(r, `Geometrik progressiyada ${M(`b_2=${b1 * q}`)}, ${M(`b_5=${b1 * q ** 4}`)}. Dastlabki ${n} ta hadining yig‘indisini toping.`, v, [v + b1, v - b1, v + b1 * q ** n, v - b1 * q ** (n - 1), -v, b1 * q ** (n - 1), v + 2 * b1], R`${M(`q^3=\\dfrac{b_5}{b_2}=${q ** 3}`)}, ${M(`q=${q}`)}, ${M(`b_1=${b1}`)}. ${M(`S_{${n}}=\\dfrac{${b1}(${q < 0 ? `(${q})` : q}^{${n}}-1)}{${q}-1}=${v}`)}.`, [[v, s]], { neg: true });
  }),
];

export const s10 = [
  topicOf('Qisqa ko‘paytirish formulalari', (r) => {
    const k = r.int(3, 9); const v = k ** 3 - 3 * k; const x = (k + Math.sqrt(k * k - 4)) / 2;
    return mc(r, `${M(`x+\\dfrac1x=${k}`)} bo‘lsa, ${M('x^3+\\dfrac1{x^3}')} ning qiymatini toping.`, v, [k ** 3, k ** 3 + 3 * k, k ** 3 - k, k ** 3 - 3], R`${M(`\\left(x+\\frac1x\\right)^3=x^3+\\frac1{x^3}+3\\left(x+\\frac1x\\right)`)}, demak ${M(`${k}^3-3\\cdot ${k}=${v}`)}.`, [[v, x ** 3 + x ** -3]]);
  }),
  topicOf('Qisqa ko‘paytirish formulalari', (r) => {
    const a = r.int(2, 7); const y = r.int(1, 5); const x = y + a; const p = x * y; const v = a ** 3 + 3 * a * p;
    return mc(r, `${M(`x-y=${a}`)} va ${M(`xy=${p}`)} bo‘lsa, ${M('x^3-y^3')} ning qiymatini toping.`, v, [a ** 3 - 3 * a * p, a ** 3 + a * p, a ** 3, a * (a * a + 2 * p), v + a], R`${M('x^3-y^3=(x-y)((x-y)^2+3xy)')}: ${M(`${a}(${a * a}+${3 * p})=${v}`)}.`, [[v, x ** 3 - y ** 3]]);
  }),
];

export const s11 = [
  topicOf('Algebraik kasrlar', (r) => {
    const a = r.int(5, 40); const b = r.int(2, a - 1); const v = [a - b, a + b];
    return mc(r, `${M(`a=${a}`)}, ${M(`b=${b}`)} bo‘lganda ${M('\\left(\\dfrac{a}{a-b}-\\dfrac{b}{a+b}\\right)\\cdot\\dfrac{(a-b)^2}{a^2+b^2}')} ifodaning qiymatini toping.`, v, [[a + b, a - b], [b, a + b], [1, a + b], [a - b, 2 * a], [a, a + b]], R`Qavs ichi: ${M('\\dfrac{a^2+ab-ab+b^2}{(a-b)(a+b)}=\\dfrac{a^2+b^2}{(a-b)(a+b)}')}. Ko‘paytma ${M('\\dfrac{a-b}{a+b}')} ga teng: ${M(fr(a - b, a + b))}.`, [[v[0] / v[1], (a / (a - b) - b / (a + b)) * ((a - b) ** 2 / (a * a + b * b))]], { f: ([x, y]) => M(fr(x, y)) });
  }),
  topicOf('Ko‘phadlar, Bezu teoremasi', (r) => {
    const m = r.pick([-3, -2, 2, 3]); const a = r.int(-6, 6); const b = r.int(-7, 7); const c = r.int(-9, 9); need(a && b && c); const rem = m ** 3 + a * m * m + b * m + c; const P = (x) => x ** 3 + a * x * x + b * x + c;
    return mc(r, `${M(`P(x)=x^3+ax^2${t(b, 'x')}${t(c)}`)} ko‘phadni ${M(`x${t(-m)}`)} ga bo‘lganda qoldiq ${rem} ga teng. ${M('a')} ning qiymatini toping.`, a, [-a, a + 1, a - 1, a + 2, a - 2], R`Bezu teoremasiga ko‘ra ${M(`P(${m})=${rem}`)}: ${M(`${m ** 3}+${m * m}a${t(b * m)}${t(c)}=${rem}`)}, bundan ${M(`a=${a}`)}.`, [[P(m), rem]], { neg: true });
  }),
];

export const s12 = [
  topicOf('Trigonometrik ifodalar', (r) => {
    const k = r.int(2, 5); const [p, q, u, w] = [r.int(1, 5), r.int(1, 7), r.int(1, 5), r.int(1, 7)]; const n = p * k + q; const d = u * k - w; need(d !== 0 && p * w + q * u !== 0); const A = Math.atan(k);
    return mc(r, `${M(`\\operatorname{tg}\\alpha=${k}`)} bo‘lsa, ${M(`\\dfrac{${t1(p, '\\sin\\alpha')}${t(q, '\\cos\\alpha')}}{${t1(u, '\\sin\\alpha')}${t(-w, '\\cos\\alpha')}}`)} ning qiymatini toping.`, [n, d], [[p * k - q, u * k + w], [p + q * k, u - w * k || 1], [n, u * k + w], [n + d, d], [-n, d]], R`Surat va maxrajni ${M('\\cos\\alpha')} ga bo‘lamiz: ${M(`\\dfrac{${t1(p, '\\operatorname{tg}\\alpha')}${t(q)}}{${t1(u, '\\operatorname{tg}\\alpha')}${t(-w)}}=\\dfrac{${n}}{${d}}${fr(n, d) === `\\dfrac{${n}}{${d}}` ? '' : `=${fr(n, d)}`}`)}.`, [[n / d, (p * Math.sin(A) + q * Math.cos(A)) / (u * Math.sin(A) - w * Math.cos(A))]], { f: ([x, y]) => M(fr(x, y)) });
  }),
  topicOf('Ikkilangan burchak formulalari', (r) => {
    const [m, n] = r.pick([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [5, 4], [6, 5], [4, 3], [2, 5], [3, 5]]); const plus = r.next() < 0.5; const v = [plus ? m * m - n * n : n * n - m * m, n * n]; const S = v[0] / v[1]; const A = Math.asin(S) / 2; const c = [A, Math.PI / 2 - A, A + Math.PI, 1.5 * Math.PI - A].find((x) => Math.abs((plus ? Math.sin(x) + Math.cos(x) : Math.sin(x) - Math.cos(x)) - m / n) < 1e-9); need(c !== undefined);
    return mc(r, `${M(`\\sin\\alpha${plus ? '+' : '-'}\\cos\\alpha=${fr(m, n)}`)} bo‘lsa, ${M('\\sin2\\alpha')} ni toping.`, v, [[-v[0], v[1]], [m * m, n * n], [v[0], 2 * v[1]], [n * n + m * m, 2 * n * n], [n - m, n]], R`Kvadratga ko‘taramiz: ${M(`1${plus ? '+' : '-'}\\sin2\\alpha=${fr(m * m, n * n)}`)}, demak ${M(`\\sin2\\alpha=${fr(...v)}`)}.`, [[S, Math.sin(2 * c)]], { f: ([x, y]) => M(fr(x, y)) });
  }),
];

export const s13 = [
  topicOf('Ikkilangan burchak formulalari', (r) => {
    const [a, b, c] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]]); const [Q, sx, cx] = r.pick([['\\frac{\\pi}2<\\alpha<\\pi', 1, -1], ['\\pi<\\alpha<\\frac{3\\pi}2', -1, -1], ['\\frac{3\\pi}2<\\alpha<2\\pi', -1, 1]]); const A = Math.atan2(sx * a, cx * b); const v = [2 * sx * cx * a * b, b * b - a * a];
    return mc(r, `${M(`\\sin\\alpha=${fr(sx * a, c)}`)} va ${M(Q)} bo‘lsa, ${M('\\operatorname{tg}2\\alpha')} ni toping.`, v, [[-v[0], v[1]], [2 * sx * cx * a * b, c * c], [2 * sx * cx * a, b], [v[1], v[0]], [v[0], a * a + 2 * b * b]], R`${M(`\\cos\\alpha=${fr(cx * b, c)}`)} (chorak ishorasi), ${M(`\\operatorname{tg}\\alpha=${fr(sx * cx * a, b)}`)}. ${M(`\\operatorname{tg}2\\alpha=\\dfrac{2\\operatorname{tg}\\alpha}{1-\\operatorname{tg}^2\\alpha}=${fr(...v)}`)}.`, [[v[0] / v[1], Math.tan(2 * A)]], { f: ([x, y]) => M(fr(x, y)) });
  }),
  topicOf('Trigonometrik ayniyatlar', (r) => {
    const [m, n] = r.pick([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [1, 4]]); const six = r.next() < 0.5; const k = six ? 3 : 2; const v = six ? [4 * n * n - 3 * m * m, 4 * n * n] : [2 * n * n - m * m, 2 * n * n]; const A = Math.asin(m / n) / 2; const p = six ? 6 : 4;
    return mc(r, `${M(`\\sin2\\alpha=${fr(m, n)}`)} bo‘lsa, ${M(`\\sin^{${p}}\\alpha+\\cos^{${p}}\\alpha`)} ning qiymatini toping.`, v, [[n * n - m * m, n * n], [2 * n * n + m * m, 2 * n * n], [4 * n * n - m * m, 4 * n * n], [n * n - m * m, 2 * n * n], [m * m, k * n * n]], six ? R`${M('\\sin^6\\alpha+\\cos^6\\alpha=1-3\\sin^2\\alpha\\cos^2\\alpha=1-\\frac34\\sin^22\\alpha')} ${M(`=${fr(...v)}`)}.` : R`${M('\\sin^4\\alpha+\\cos^4\\alpha=1-2\\sin^2\\alpha\\cos^2\\alpha=1-\\frac12\\sin^22\\alpha')} ${M(`=${fr(...v)}`)}.`, [[v[0] / v[1], Math.sin(A) ** p + Math.cos(A) ** p]], { f: ([x, y]) => M(fr(x, y)) });
  }),
];

export const s14 = [
  topicOf('Ko‘rsatkichli tenglamalar', (r) => {
    const a = r.pick([2, 3]); const i = r.int(0, 2); const j = r.int(i + 1, a === 2 ? 5 : 3); const [A, B] = [a ** i, a ** j]; const f = (x) => a ** (2 * x) - (A + B) * a ** x + A * B; const rs = roots(f, -4, 7);
    return mc(r, `${M(`${a * a}^x-${A + B}\\cdot ${a}^x+${A * B}=0`)} tenglama ildizlari yig‘indisini toping.`, i + j, [A + B, i + j + 1, i + j + 2, A * B, i + j - 1], R`${M(`${a}^x=t>0`)}: ${M(`t^2-${A + B}t+${A * B}=0`)}, ${M(`t_1=${A},\\ t_2=${B}`)}. ${M(`x_1=${i},\\ x_2=${j}`)}, yig‘indi ${i + j}.`, [[i + j, rs.reduce((x, y) => x + y, 0)], [rs.length, 2]]);
  }),
  topicOf('Bir jinsli ko‘rsatkichli tenglamalar', (r) => {
    const [a, b] = r.pick([[3, 2], [5, 2], [5, 3]]); const i = r.pick([-1, 0, 1]); const j = r.int(i + 1, 2); const lin = (e) => (e >= 0 ? [b ** e, a ** e] : [a ** -e, b ** -e]); const [p1, q1] = lin(i); const [p2, q2] = lin(j); const [X, Y, Z] = [p1 * p2, p1 * q2 + p2 * q1, q1 * q2]; const f = (x) => X * (a / b) ** (2 * x) - Y * (a / b) ** x + Z; const rs = roots(f, -5, 5); const c = (k) => (k === 1 ? '' : `${k}\\cdot `);
    return mc(r, `${M(`${c(X)}${a * a}^x-${c(Y)}${a * b}^x+${c(Z)}${b * b}^x=0`)} tenglama ildizlari yig‘indisini toping.`, i + j, [i + j + 1, i + j - 1, i + j + 2, i + j - 2], R`${M(`${b * b}^x`)} ga bo‘lib, ${M(`t=\\left(\\frac{${a}}{${b}}\\right)^x`)} deymiz: ${M(`${t1(X, 't^2')}-${Y}t+${Z}=0`)}, ${M(`t_1=${fr(q1, p1)},\\ t_2=${fr(q2, p2)}`)}. ${M(`x_1=${i},\\ x_2=${j}`)}, yig‘indi ${i + j}.`, [[i + j, rs.reduce((x, y) => x + y, 0)], [rs.length, 2]], { neg: true });
  }),
];

export const s15 = [
  topicOf('Logarifmik tenglamalar', (r) => {
    const a = r.pick([2, 3, 6]); const k = r.int(2, a === 2 ? 5 : a === 3 ? 3 : 2); const P = a ** k; const divs = []; for (let d = 1; d * d < P; d += 1) if (P % d === 0) divs.push(d); const d = r.pick(divs); const x0 = r.int(-3, 9); const p = x0 - d; const q = x0 - P / d; need(p && q); const f = (x) => Math.log((x - p) * (x - q)) / Math.log(a) - k; const lo = Math.max(p, q);
    const rs = roots(f, lo + 1e-3, lo + 60);
    return mc(r, `${M(`\\log_{${a}}(x${t(-p)})+\\log_{${a}}(x${t(-q)})=${k}`)} tenglamaning haqiqiy ildizlari yig‘indisini toping.`, x0, [p + q, p + q - x0, x0 + 1, x0 - 1, x0 + 2], R`${M(`(x${t(-p)})(x${t(-q)})=${P}`)}, ildizlar ${M(`${x0}`)} va ${M(`${p + q - x0}`)}. Aniqlanish sohasi ${M(`x>${lo}`)}, shuning uchun ${M(`${p + q - x0}`)} chet ildiz. Javob: ${x0}.`, [[x0, rs.reduce((x, y) => x + y, 0)], [rs.length, 1]], { neg: true });
  }),
  topicOf('Logarifmik tenglamalar', (r) => {
    const a = r.pick([2, 3]); const i = r.int(-1, 2); const j = r.int(i + 1, 4 - (a === 3 ? 1 : 0)); const s = i + j; const p = i * j; need(s && p); const v = a ** s; const f = (y) => y * y - s * y + p; const rs = roots(f, -5, 7);
    return mc(r, `${M(`\\log_{${a}}^2x${t(-s, `\\log_{${a}}x`)}${t(p)}=0`)} tenglama ildizlari ko‘paytmasini toping.`, v, [p, s, a ** i + a ** j, v * a, v / a, a * s].filter(Number.isInteger), R`${M(`\\log_{${a}}x=t`)}: ${M(`t_1+t_2=${s}`)}. ${M(`x_1x_2=${a}^{t_1+t_2}=${a}^{${s}}=${v}`)}.`, [[v, rs.reduce((x, y) => x * a ** y, 1)]], { neg: true });
  }),
];

export const s16 = [
  topicOf('Viyet teoremasi', (r) => {
    const b = r.int(3, 9); const c = r.int(-7, 5); need(c && b * b - 4 * c > 0 && !isSq(b * b - 4 * c)); const D = Math.sqrt(b * b - 4 * c); const [x, y] = [(b + D) / 2, (b - D) / 2]; const v = [b * b - 2 * c, c];
    return mc(r, `${M('x_1')} va ${M('x_2')} — ${M(`x^2-${b}x${t(c)}=0`)} tenglama ildizlari. ${M('\\dfrac{x_1}{x_2}+\\dfrac{x_2}{x_1}')} ni toping.`, v, [[b * b, c], [b * b + 2 * c, c], [b * b - c, c], [b, c], [-v[0], c]], R`${M(`x_1+x_2=${b},\\ x_1x_2=${c}`)}. ${M(`\\dfrac{(x_1+x_2)^2-2x_1x_2}{x_1x_2}=\\dfrac{${b * b}${t(-2 * c)}}{${c}}=${fr(...v)}`)}.`, [[v[0] / v[1], x / y + y / x]], { f: ([p, q]) => M(fr(p, q)) });
  }),
  topicOf('Viyet teoremasi', (r) => {
    const a = r.int(2, 4); const b = r.int(3, 9); const c = r.int(-6, 4); need(c && gcd(a, b) === 1 && b * b - 4 * a * c > 0 && !isSq(b * b - 4 * a * c)); const D = Math.sqrt(b * b - 4 * a * c); const [x, y] = [(b + D) / 2 / a, (b - D) / 2 / a]; const v = [b * b - 2 * a * c, a * a];
    return mc(r, `${M('x_1')} va ${M('x_2')} — ${M(`${a}x^2-${b}x${t(c)}=0`)} tenglama ildizlari. ${M('x_1^2+x_2^2')} ni toping.`, v, [[b * b, a * a], [b * b + 2 * a * c, a * a], [b * b - 2 * c, 1], [b * b - 2 * a * c, a], [b * b - a * c, a * a]], R`${M(`x_1+x_2=${fr(b, a)},\\ x_1x_2=${fr(c, a)}`)}. ${M(`(x_1+x_2)^2-2x_1x_2=${fr(b * b, a * a)}-2\\cdot\\left(${fr(c, a)}\\right)=${fr(...v)}`)}.`, [[v[0] / v[1], x * x + y * y]], { f: ([p, q]) => M(fr(p, q)) });
  }),
];

export const s17 = [
  topicOf('Irratsional tenglamalar', (r) => {
    const c = r.int(2, 7); const b = r.int(-4, 5); const x0 = b + c; const a = c * c - x0; need(b && a); const other = 2 * b + 1 - x0; const f = (x) => Math.sqrt(x + a) - x + b; const rs = roots(f, Math.max(-a, -60) + 1e-9, 60); need(other !== x0);
    return mc(r, `${M(`\\sqrt{x${t(a)}}=x${t(-b)}`)} tenglamaning barcha haqiqiy ildizlari yig‘indisini toping.`, x0, [other, x0 + other, x0 + 1, x0 - 1, x0 + 2], R`Kvadratga ko‘tarsak, ${M(`x^2${t(-(2 * b + 1), 'x')}${t(b * b - a)}=0`)}, ildizlar ${x0} va ${other}. Shart ${M(`x\\ge ${b}`)}: ${other} chet ildiz. Javob: ${x0}.`, [[x0, rs.reduce((x, y) => x + y, 0)], [rs.length, 1]], { neg: true });
  }),
  topicOf('Modulli tenglamalar', (r) => {
    const a = r.int(-6, 2); const b = a + r.int(3, 7); const e = r.int(1, 5); const c = b - a + 2 * e; const x1 = a - e; const x2 = b + e; need(a && x1 * x2); const rs = roots((x) => Math.abs(x - a) + Math.abs(x - b) - c, -40, 40);
    return mc(r, `${M(`|x${t(-a)}|+|x${t(-b)}|=${c}`)} tenglama ildizlari ko‘paytmasini toping.`, x1 * x2, [-x1 * x2, a * b, x1 + x2, x1 * x2 + e, x1 * x2 - e, (a + c) * (b - c)], R`${M(`x<${a}`)} da ${M(`${a + b}-2x=${c}`)}, ${M(`x=${x1}`)}; ${M(`x>${b}`)} da ${M(`2x${t(-a - b)}=${c}`)}, ${M(`x=${x2}`)}; oraliqda chap tomon ${b - a} ga teng — ildiz yo‘q. Ko‘paytma: ${M(`${x1 * x2}`)}.`, [[x1 * x2, rs.reduce((x, y) => x * y, 1)], [rs.length, 2]], { neg: true });
  }),
  topicOf('Yangi o‘zgaruvchi kiritish', (r) => {
    const p = r.int(2, 6); const u1 = -r.int(Math.floor((p * p) / 4) + 1, Math.floor((p * p) / 4) + 6); const u2 = r.int(1, 12); const s = u1 + u2; const m = u1 * u2; need(s); const f = (x) => (x * x + p * x) ** 2 - s * (x * x + p * x) + m; const rs = roots(f, -20, 20); need(rs.length === 2);
    return mc(r, `${M(`(x^2+${p}x)^2${t(-s, `(x^2+${p}x)`)}${t(m)}=0`)} tenglama haqiqiy ildizlarining ko‘paytmasini toping.`, -u2, [m, u2, -u1, u1, -p, s], R`${M(`x^2+${p}x=t`)}: ${M(`t_1=${u1},\\ t_2=${u2}`)}. ${M(`x^2+${p}x${t(-u1)}=0`)} da ${M('D<0')}, haqiqiy ildiz yo‘q. ${M(`x^2+${p}x-${u2}=0`)} da ko‘paytma ${M(`${-u2}`)}.`, [[-u2, rs[0] * rs[1]]], { neg: true });
  }),
];

export const s18 = [
  topicOf('Irratsional tengsizliklar', (r) => {
    const a = r.int(2, 5); const lo = r.int(-4, 3); const w = r.pick([1, 2, 3, 4]); const c = Math.sqrt(a * w * (isSq(a) ? 1 : a)); need(Number.isInteger(c) && lo); const hi = lo + (c * c) / a; need(Number.isInteger(hi) && c > 1); const b = -a * lo;
    const ok = (x) => a * x + b >= -1e-12 && Math.sqrt(Math.max(0, a * x + b)) < c - 1e-12; const got = [lo - 0.5, lo, (lo + hi) / 2, hi, hi + 1].map(ok).join();
    return mc(r, `${M(`\\sqrt{${a}x${t(b)}}<${c}`)} tengsizlikni yeching.`, `[${lo};\\,${hi})`, [`(-\\infty;\\,${hi})`, `(${lo};\\,${hi})`, `[${lo};\\,${hi}]`, `(${hi};\\,+\\infty)`], R`Ikki shart: ${M(`${a}x${t(b)}\\ge0`)}, ya’ni ${M(`x\\ge ${lo}`)}, va ${M(`${a}x${t(b)}<${c * c}`)}, ya’ni ${M(`x<${hi}`)}. Yechim: ${M(`[${lo};${hi})`)}.`, [[got === 'false,true,true,false,false' ? 1 : 0, 1]]);
  }),
  topicOf('Logarifmik tengsizliklar', (r) => {
    const a = r.pick([2, 3, 5]); const k = r.int(1, 3); const b = r.int(-4, 7); need(b); const hi = b + a ** k; const ok = (x) => x > b && Math.log(x - b) / Math.log(1 / a) >= -k - 1e-12; const got = [b - 1, b, b + 0.1, hi, hi + 0.1].map(ok).join();
    return mc(r, `${M(`\\log_{\\frac1{${a}}}(x${t(-b)})\\ge -${k}`)} tengsizlikni yeching.`, `(${b};\\,${hi}]`, [`[${hi};\\,+\\infty)`, `(-\\infty;\\,${hi}]`, `[${b};\\,${hi}]`, `(${b};\\,${hi})`], R`Asos 1 dan kichik, tengsizlik belgisi almashadi: ${M(`0<x${t(-b)}\\le ${a ** k}`)}. Yechim: ${M(`(${b};${hi}]`)}.`, [[got === 'false,false,true,true,false' ? 1 : 0, 1]]);
  }),
];

export const s19 = [
  topicOf('Oraliqlar usuli', (r) => {
    const c = r.int(-6, -1); const a = r.int(2, 6); const b = r.pick([a + 2, a + 3, c - 2, c - 3]); need(b); const f = (x) => x !== c && ((x - a) * (x - b) ** 2) / (x - c) <= 0; let s = 0; for (let x = -60; x <= 60; x += 1) if (f(x)) s += x; let m = b; for (let x = c + 1; x <= a; x += 1) m += x;
    return mc(r, `${M(`\\dfrac{(x-${a})(x${t(-b)})^2}{x${t(-c)}}\\le0`)} tengsizlikning butun yechimlari yig‘indisini toping.`, m, [m - b, m + c, m - a, m - b + c, m + 1], R`${M(`(x${t(-b)})^2\\ge0`)}, shuning uchun ${M(`${c}<x\\le ${a}`)}; bundan tashqari ${M(`x=${b}`)} da ifoda 0 ga teng — u ham yechim. Butun yechimlar: ${c + 1} dan ${a} gacha va ${b}. Yig‘indi ${m}.`, [[m, s]], { neg: true });
  }),
  topicOf('Ko‘rsatkichli tengsizliklar', (r) => {
    const x1 = r.int(-5, -1); const x2 = r.int(2, 7); const p = x1 + x2; const q = -x1 * x2; need(p); const a = r.pick([2, 3, 5]); const n = count(-60, 60, (x) => -(x * x - p * x) >= -q); const v = x2 - x1 + 1;
    return mc(r, `${M(`\\left(\\dfrac1{${a}}\\right)^{x^2${t(-p, 'x')}}\\ge ${a}^{-${q}}`)} tengsizlikning butun yechimlari nechta?`, v, [v - 1, v - 2, v + 1, v + 2], R`${M(`${a}^{-(x^2${t(-p, 'x')})}\\ge ${a}^{-${q}}`)}, ya’ni ${M(`x^2${t(-p, 'x')}-${q}\\le0`)}, ${M(`${x1}\\le x\\le ${x2}`)}. Butun yechimlar soni ${v}.`, [[v, n]]);
  }),
];

const ODD = [['x^3\\cos x', (x) => x ** 3 * Math.cos(x)], ['x|x|', (x) => x * Math.abs(x)], ['\\dfrac{\\sin x}{x^2+1}', (x) => Math.sin(x) / (x * x + 1)], ['2^x-2^{-x}', (x) => 2 ** x - 2 ** -x], ['x-\\operatorname{tg}x', (x) => x - Math.tan(x)], ['\\ln\\dfrac{3-x}{3+x}', (x) => Math.log((3 - x) / (3 + x))]];
const NOT_ODD = [['x\\sin x', (x) => x * Math.sin(x)], ['3^x+3^{-x}', (x) => 3 ** x + 3 ** -x], ['x^3+1', (x) => x ** 3 + 1], ['x^2+x', (x) => x * x + x], ['|x|\\cos x', (x) => Math.abs(x) * Math.cos(x)], ['\\sin x+\\cos x', (x) => Math.sin(x) + Math.cos(x)], ['x^4-x', (x) => x ** 4 - x], ['\\sin^2x', (x) => Math.sin(x) ** 2]];
export const s20 = [
  topicOf('Juft va toq funksiyalar', (r) => {
    const [n, f] = r.pick(ODD); const bad = r.shuffle(NOT_ODD).slice(0, 3); const odd = (g) => [0.3, 0.7, 1.1].every((x) => Math.abs(g(-x) + g(x)) < 1e-9);
    return mc(r, 'Quyidagi funksiyalardan qaysi biri toq funksiya?', `y=${n}`, bad.map((b) => `y=${b[0]}`), R`Toq funksiyada ${M('f(-x)=-f(x)')}. ${M(`y=${n}`)} uchun bu tenglik bajariladi, qolganlarida bajarilmaydi.`, [[odd(f) ? 1 : 0, 1], [bad.some((b) => odd(b[1])) ? 1 : 0, 0]]);
  }),
  topicOf('Funksiyaning davri', (r) => {
    const k = r.int(2, 6); const kind = r.int(0, 2); const T = [[1, k], [1, k], [2 * k, 1]][kind]; const text = [`y=\\sin ${k}x\\cdot\\cos ${k}x`, `y=\\cos^2${k}x-3`, `y=2\\sin\\dfrac{x}{${k}}+5`][kind]; const F = [(x) => Math.sin(k * x) * Math.cos(k * x), (x) => Math.cos(k * x) ** 2, (x) => Math.sin(x / k)][kind]; const P = (Math.PI * T[0]) / T[1]; const per = (p) => [0.13, 0.7, 1.9, 3.3].every((x) => Math.abs(F(x + p) - F(x)) < 1e-9); const f = ([p, q]) => { const s = fr(p, q); return M(s === '1' ? '\\pi' : s.startsWith('\\dfrac{1}') ? `\\dfrac{\\pi}{${s.slice(10, -1)}}` : s.startsWith('\\dfrac') ? s.replace(/dfrac\{(\d+)\}/, 'dfrac{$1\\pi}') : `${s}\\pi`); };
    return mc(r, `${M(text)} funksiyaning eng kichik musbat davrini toping.`, T, [[T[0] * 2, T[1]], [T[0], T[1] * 2], [2, 1], [T[0] * 4, T[1]], [1, 1]], [R`${M(`\\sin ${k}x\\cos ${k}x=\\frac12\\sin ${2 * k}x`)}, davri ${M(`\\dfrac{2\\pi}{${2 * k}}`)}.`, R`${M(`\\cos^2${k}x=\\dfrac{1+\\cos ${2 * k}x}2`)}, davri ${M(`\\dfrac{2\\pi}{${2 * k}}`)}.`, R`${M(`2\\pi:\\frac1{${k}}=${2 * k}\\pi`)}.`][kind], [[per(P) ? 1 : 0, 1], [per(P / 2) || per(P / 3) ? 1 : 0, 0]], { f });
  }),
];

export const s21 = [
  topicOf('Teskari funksiya', (r) => {
    const [a, b, c, d] = [r.int(1, 5), r.int(-7, 7), r.int(1, 3), r.int(-6, 6)]; const y = r.int(-4, 6); need(a * d - b * c && a !== c * y && b && d && a > 1); const n = b - d * y; const D = c * y - a; need(n); const x = n / D; need(Math.abs(c * x + d) > 1e-9);
    return mc(r, `${M(`f(x)=\\dfrac{${t1(a, 'x')}${t(b)}}{${t1(c, 'x')}${t(d)}}`)} funksiyaga teskari funksiyaning ${M(`x=${y}`)} dagi qiymatini, ya’ni ${M(`f^{-1}(${y})`)} ni toping.`, [n, D], [[-n, D], [a * y + b, c * y + d || 1], [b + d * y, D], [n + D, D], [n, c * y + a || 1]], R`${M(`f(x)=${y}`)} tenglamani yechamiz: ${M(`${t1(a, 'x')}${t(b)}=${y}\\cdot(${t1(c, 'x')}${t(d)})`)}, bundan ${M(`x=${fr(n, D)}`)}.`, [[(a * x + b) / (c * x + d), y]], { f: ([p, q]) => M(fr(p, q)) });
  }),
  topicOf('Murakkab funksiya', (r) => {
    const a = r.pick([2, 3]); const b = r.int(-3, 4); const [p, q] = [r.int(-5, 5), r.int(-6, 8)]; const x0 = r.pick([-2, -1, 2, 3, 4]); need(b && p && q); const k = a * x0 + b; const v = x0 * x0 + p * x0 + q; const f = (z) => { const x = (z - b) / a; return x * x + p * x + q; };
    return mc(r, `${M(`f(${a}x${t(b)})=x^2${t(p, 'x')}${t(q)}`)} bo‘lsa, ${M(`f(${k})`)} ni toping.`, v, [k * k + p * k + q, v + 2, v - 2, x0 * x0 - p * x0 + q, v + a], R`${M(`${a}x${t(b)}=${k}`)} dan ${M(`x=${x0}`)}. ${M(`f(${k})=${neg(x0)}^2${t(p)}\\cdot ${neg(x0)}${t(q)}=${v}`)}.`, [[v, f(k)]], { neg: true });
  }),
];

export const s22 = [
  topicOf('Urinma tenglamasi', (r) => {
    const a = r.int(-4, 4); const b = r.int(-5, 5); const x0 = r.pick([-2, -1, 1, 2]); need(a && b); const f = (x) => x ** 3 + a * x * x + b * x; const k = 3 * x0 * x0 + 2 * a * x0 + b; const m = f(x0) - k * x0; need(k && m); const L = (K, B) => `y=${t1(K, 'x')}${t(B)}`; const h = 1e-5;
    return mc(r, `${M(`f(x)=x^3${t(a, 'x^2')}${t(b, 'x')}`)} funksiya grafigiga ${M(`x_0=${x0}`)} abssissali nuqtada o‘tkazilgan urinma tenglamasini toping.`, L(k, m), [L(k, -m), L(k, f(x0)), L(-k, m), L(k + 2, m), L(k, m + 2)], R`${M(`f'(x)=3x^2${t(2 * a, 'x')}${t(b)}`)}, ${M(`f'(${x0})=${k}`)}, ${M(`f(${x0})=${f(x0)}`)}. ${M(`y=${k}(x${t(-x0)})${t(f(x0))}`)}, ya’ni ${M(L(k, m))}.`, [[k, (f(x0 + h) - f(x0 - h)) / 2 / h], [k * x0 + m, f(x0)]]);
  }),
  topicOf('Eng katta va eng kichik qiymat', (r) => {
    const a = r.int(1, 3); const c = r.int(-5, 9); const lo = -a - r.int(0, 1); const hi = 2 * a + 1; need(c); const f = (x) => x ** 3 - 3 * a * a * x + c; const max = r.next() < 0.5; const xs = [lo, -a, a, hi].map(f); const v = max ? Math.max(...xs) : Math.min(...xs); let g = max ? -1e9 : 1e9; for (let i = 0; i <= 6000; i += 1) { const y = f(lo + ((hi - lo) * i) / 6000); g = max ? Math.max(g, y) : Math.min(g, y); }
    return mc(r, `${M(`f(x)=x^3-${3 * a * a}x${t(c)}`)} funksiyaning ${M(`[${lo};\\,${hi}]`)} kesmadagi eng ${max ? 'katta' : 'kichik'} qiymatini toping.`, v, [f(-a), f(a), f(lo), f(hi), c, v + 2, v - 2], R`${M(`f'(x)=3x^2-${3 * a * a}=0`)}, ${M(`x=\\pm ${a}`)}. ${M(`f(${-a})=${f(-a)},\\ f(${a})=${f(a)},\\ f(${lo})=${f(lo)},\\ f(${hi})=${f(hi)}`)}. Eng ${max ? 'katta' : 'kichik'}i: ${v}.`, [[Math.round(g * 100) / 100, v]], { neg: true });
  }),
];

export const s23 = [
  topicOf('Aniq integral', (r) => {
    const a = r.int(1, 3); const b = r.int(-4, 5); const c = r.int(-5, 6); const lo = r.int(-1, 1); const hi = lo + r.int(1, 3); need(b && c); const F2 = (x) => 2 * a * x ** 3 + 3 * b * x * x + 6 * c * x; const n = F2(hi) - F2(lo); need(n);
    return mc(r, `Integralni hisoblang: ${M(`\\displaystyle\\int_{${lo}}^{${hi}}(${t1(a, 'x^2')}${t(b, 'x')}${t(c)})\\,dx`)}.`, [n, 6], [[-n, 6], [n + 6, 6], [F2(hi) + F2(lo) + 2, 6], [n - 3, 6], [n + 12, 6]], R`Boshlang‘ich funksiya ${M(`F(x)=${one(fr(a, 3))}x^3${b < 0 ? '-' : '+'}${one(fr(Math.abs(b), 2))}x^2${t(c, 'x')}`)}. ${M(`F(${hi})-F(${lo})=${fr(n, 6)}`)}.`, [[n / 6, integral((x) => a * x * x + b * x + c, lo, hi)]], { f: ([p, q]) => M(fr(p, q)) });
  }),
  topicOf('Boshlang‘ich funksiya', (r) => {
    const k = r.pick([2, 3, 4]); const x0 = r.int(0, 2); const x1 = x0 + r.int(1, 2); const b = r.pick([1, 4, 9]) - k * x0; const [A, B] = [k * x0 + b, k * x1 + b]; const y0 = r.int(-3, 6); need(b && B > 0); const v = [y0 * 2 * k + B * B - A * A, 2 * k];
    return mc(r, `${M(`f(x)=${k}x${t(b)}`)} funksiyaning grafigi ${M(`(${x0};\\,${y0})`)} nuqtadan o‘tuvchi boshlang‘ich funksiyasi ${M('F(x)')} bo‘lsa, ${M(`F(${x1})`)} ni toping.`, v, [[v[0] - 2 * y0 * 2 * k, v[1]], [B * B - A * A, 2 * k], [v[0] + v[1], v[1]], [v[0] - v[1], v[1]], [2 * v[0], v[1]]], R`${M(`F(x)=${one(fr(k, 2))}x^2${t(b, 'x')}+C`)}. ${M(`F(${x0})=${y0}`)} shartdan ${M(`C=${fr(2 * y0 - k * x0 * x0 - 2 * b * x0, 2)}`)}. ${M(`F(${x1})=${fr(...v)}`)}.`, [[v[0] / v[1], y0 + integral((x) => k * x + b, x0, x1)]], { f: ([p, q]) => M(fr(p, q)) });
  }),
];

export const s31 = [
  topicOf('To‘plamlar', (r) => {
    const N = r.pick([100, 120, 150, 200, 250]); const [a, b] = r.pick([[4, 6], [6, 8], [6, 9], [4, 10], [6, 10], [10, 15]]); const l = (a * b) / gcd(a, b); const f = Math.floor; const v = N - f(N / a) - f(N / b) + f(N / l); const n = count(1, N, (x) => x % a && x % b);
    return mc(r, `1 dan ${N} gacha bo‘lgan natural sonlardan nechtasi ${a} ga ham, ${b} ga ham bo‘linmaydi?`, v, [N - f(N / a) - f(N / b), N - f(N / a) - f(N / b) + f(N / (a * b)), N - f(N / l), v + 1, v - 2], R`${a} ga ${f(N / a)} ta, ${b} ga ${f(N / b)} ta, ikkalasiga (EKUK = ${l}) ${f(N / l)} ta son bo‘linadi. ${M(`${N}-(${f(N / a)}+${f(N / b)}-${f(N / l)})=${v}`)}.`, [[v, n]]);
  }),
  topicOf('Ma’lumotlar tahlili', (r) => {
    const n = r.int(6, 11); const m = r.int(12, 30); const d = r.pick([-2, -1, 1, 2]); const x = m * n - (m + d) * (n - 1); need(x > 0);
    return mc(r, `${n} ta sonning o‘rta arifmetigi ${m} ga teng. Ulardan biri olib tashlangach, qolganlarining o‘rta arifmetigi ${m + d} ga teng bo‘ldi. Olib tashlangan sonni toping.`, x, [m - d, m + d, x + n, x - n, x + 1, x - 2], R`${M(`${n}\\cdot ${m}-${n - 1}\\cdot ${m + d}=${n * m}-${(n - 1) * (m + d)}=${x}`)}.`, [[(m * n - x) / (n - 1), m + d]]);
  }),
];

export const s32 = [
  topicOf('Ehtimollik', (r) => {
    const g = r.int(4, 7); const b = r.int(3, 6); const n = 3; const p = [C(g, 2) * b, C(g + b, 3)]; let ok = 0; let all = 0; const T = g + b; for (let i = 0; i < T; i += 1) for (let j = i + 1; j < T; j += 1) for (let k = j + 1; k < T; k += 1) { all += 1; if ([i, j, k].filter((x) => x < g).length === 2) ok += 1; }
    return mc(r, `Guruhda ${g} nafar qiz va ${b} nafar o‘g‘il bola bor. Tasodifiy tanlangan ${n} nafar o‘quvchining roppa-rosa 2 nafari qiz bo‘lish ehtimolini toping.`, p, [[C(g, 2), C(T, 3)], [C(b, 2) * g, C(T, 3)], [2, 3], [C(g, 3), C(T, 3)], [2 * g, 3 * T]], R`${M(`\\dfrac{C_{${g}}^2\\cdot C_{${b}}^1}{C_{${T}}^3}=\\dfrac{${C(g, 2)}\\cdot ${b}}{${C(T, 3)}}=${fr(...p)}`)}.`, [[p[0] / p[1], ok / all]], { f: ([x, y]) => M(fr(x, y)) });
  }),
  topicOf('Kombinatorika', (r) => {
    const D = r.pick([[0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 2, 3, 5, 6, 7], [0, 1, 3, 4, 5, 6, 7]]); const L = r.pick([3, 4]); const even = r.next() < 0.5; let v = 0; for (let x = 10 ** (L - 1); x < 10 ** L; x += 1) { const s = String(x); if (new Set(s).size === L && [...s].every((c) => D.includes(+c)) && (even ? x % 2 === 0 : x % 2 === 1)) v += 1; }
    const n = D.length; const E = D.filter((x) => x % 2 === 0).length; const O = n - E; const A = (a, k) => { let z = 1; for (let i = 0; i < k; i += 1) z *= a - i; return z; }; const odd = O * (n - 2) * A(n - 2, L - 2); const ev = A(n - 1, L - 1) + (E - 1) * (n - 2) * A(n - 2, L - 2);
    return mc(r, `${D.join(', ')} raqamlaridan foydalanib, raqamlari takrorlanmaydigan nechta ${L} xonali ${even ? 'juft' : 'toq'} son tuzish mumkin?`, v, [E * A(n - 1, L - 1), O * A(n - 1, L - 1), odd, ev, A(n, L), v + n - 1, v - 6], even ? R`Oxirgi raqam 0 bo‘lsa: ${A(n - 1, L - 1)} ta. Oxirgi raqam 0 dan farqli juft bo‘lsa (${E - 1} xil), birinchi raqam 0 bo‘la olmaydi: ${(E - 1) * (n - 2) * A(n - 2, L - 2)} ta. Jami ${v}.` : R`Oxirgi raqam toq: ${O} xil; birinchi raqam 0 emas: ${n - 2} xil; qolganlari ${A(n - 2, L - 2)} xil. Jami ${M(`${O}\\cdot ${n - 2}\\cdot ${A(n - 2, L - 2)}=${v}`)}.`, [[v, even ? ev : odd]]);
  }),
];
