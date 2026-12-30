// Milliy sertifikat fanlari: topshiriq o'rinlari, bo'limlari va ballari (manbalar: docs/milliy-sertifikat-reja.md).
import * as algebra from './algebra.mjs';
import * as geometry from './geometry.mjs';
import * as fizika from './fizika.mjs';
import * as kimyo from './kimyo.mjs';
import * as biologiya from './biologiya.mjs';
import * as tarix from './tarix.mjs';
import * as onaTili from './ona-tili.mjs';
import { tarix as moreTarix } from './more-tarix.mjs';
import { onaTili as moreOnaTili } from './more-ona-tili.mjs';
import * as science from './more-science.mjs';
import * as extra from './extra-science.mjs';
import * as late from './late-science.mjs';
import { onaTili as lateOnaTili } from './late-ona-tili.mjs';
import { tarix as lateTarix } from './late-tarix.mjs';
import { paper as tarix1 } from './papers/tarix-1.mjs';
import { paper as onaTili1 } from './papers/ona-tili-1.mjs';
import { papers as huquq } from './papers/huquq.mjs';
import { rng, Retry } from './kit.mjs';

// Qo'lda yozilgan original variantlar: tartib raqami bo'yicha generator variantining o'rnini egallaydi (1-variant → birinchisi).
export const PAPERS = { tarix: [tarix1], 'ona-tili': [onaTili1], huquq };

// Bo'limlar: [oxirgi topshiriq raqami, nomi] ketma-ketligi.
const ranges = (list) => (n) => list.find(([last]) => n <= last)[1];
// more: qo'shimcha qoliplar {o'rin: [qolip, ...]}
const withMore = (base, more) => Object.fromEntries(Object.entries(base).map(([n, list]) => [n, [...list, ...(more[n] || [])]]));
// Yangi qoliplar 1–3-variantlarni o'zgartirmaydi: v ≤ 3 da eski qolip, keyingi variantlarda yangilari navbat bilan ((v + o'rin) % uzunlik o'rniga qo'yiladi).
const withMoreAfter3 = (base, more) => Object.fromEntries(Object.entries(base).map(([n, list]) => {
  const extra = more[n] || []; if (!extra.length) return [n, list];
  const size = Math.max(13, 3 + extra.length); const out = [];
  for (let v = 1; v <= size; v += 1) out[(v + Number(n)) % size] = v <= 3 ? list[(v + Number(n)) % list.length] : extra[(v - 4) % extra.length];
  return [n, out];
}));
const templatesOf = (...modules) => Object.fromEntries(modules.flatMap(Object.entries).filter(([k]) => /^s\d+$/.test(k)).map(([k, v]) => [Number(k.slice(1)), v]));
const EASY = new Set([1, 5, 6, 10, 12, 16, 18, 20, 24, 25]);
// Matematika ballari rasmiy; qolganlarida topshiriq ballari e'lon qilinmagan, shuning uchun jami 100 ga keltirilgan taxminiy ball.
const mathWeights = (n, item) => (item.type === 'open' ? [1.5, 1.7] : [EASY.has(n) ? 1.3 : 2.2]);
const evenWeights = (n, item) => (item.type === 'essay' ? [] : item.type === 'open' && item.parts ? [1.5, 1.5] : [2]);
// Tarix ballari rasmiy spetsifikatsiyadan: siyosiy 70,2; ijtimoiy-iqtisodiy 12,7; moslashtirish 6,6; madaniyat 10,5 — jami 100.
const T13 = new Set([1, 3, 12, 14, 21, 24, 25, 28, 29, 32]); const T32 = new Set([5, 6, 11, 13, 16, 19, 20, 37, 38, 39]);
const historyWeights = (n) => (n >= 36 ? (T32.has(n) ? [1.5, 1.7] : [1.1, 1.1]) : [T13.has(n) ? 1.3 : T32.has(n) ? 3.2 : 2.2]);
// Huquq ballari e'lon qilinmagan (faqat Rasch modeli aytilgan): yopiq 35 × 2 + ochiq 10 × 3 = 100.
const lawWeights = (n) => [n >= 36 ? 3 : 2];
// Kimyo va biologiya: 40 ta test 75 ball, uchta yozma ish 75 ball.
const scienceWeights = (n, item) => (item.type === 'written' ? item.points : [1.875]);

const M = { num: 'Sonlar va amallar', alg: 'Algebraik shakl almashtirishlar', eq: 'Tenglama va tengsizliklar', fn: 'Funksiyalar', an: 'Matematik analiz asoslari', geo: 'Geometriya', data: 'To‘plam, mulohazalar, kombinatorika va ehtimollik' };
const P = { mech: 'Mexanika', mol: 'Molekulyar fizika va termodinamika', el: 'Elektr va magnetizm', opt: 'Optika va nisbiylik nazariyasi', q: 'Kvant, atom va yadro fizikasi', logic: 'Mantiqiy va moslashtirish topshiriqlari' };
const K = { gen: 'Umumiy kimyo', inorg: 'Anorganik kimyo', org: 'Organik kimyo', an: 'Kimyoviy tahlil', match: 'Moslashtirish topshiriqlari' };
const H = { pol: 'Siyosiy tarix', eco: 'Ijtimoiy-iqtisodiy tarix', cult: 'Madaniy tarix', match: 'Moslashtirish topshiriqlari' };
const L = { theory: 'Davlat va huquq nazariyasi (asoslari)', con: 'Konstitutsiyaviy huquq asoslari', law: 'Huquq sohalari', term: 'Jazo turlari, atamalar va jadval' };

export const SUBJECTS = {
  matematika: { prefix: 'MATH', variants: 26, templates: templatesOf(algebra, geometry), weights: mathWeights, section: ranges([[2, M.num], [13, M.alg], [19, M.eq], [21, M.fn], [23, M.an], [30, M.geo], [32, M.data], [35, M.geo], [37, M.eq], [38, M.fn], [40, M.an], [44, M.geo], [45, M.data]]) },
  fizika: { prefix: 'FIZ', variants: 24, templates: withMore(withMore(templatesOf(fizika), science.fizika), { ...extra.fizika, 6: late.fizika[6] }), weights: evenWeights, section: ranges([[10, P.mech], [15, P.mol], [25, P.el], [28, P.opt], [31, P.q], [35, P.logic], [38, P.mech], [40, P.mol], [42, P.el], [44, P.opt], [45, P.q]]) },
  kimyo: { prefix: 'KIM', variants: 24, templates: withMore(withMore(templatesOf(kimyo), science.kimyo), { ...extra.kimyo, 38: late.kimyo[38], 42: late.kimyo[42], 43: late.kimyo[43] }), weights: scienceWeights, section: ranges([[13, K.gen], [19, K.inorg], [29, K.org], [32, K.an], [35, K.match], [37, K.gen], [38, K.inorg], [40, K.org], [43, 'Yozma ish']]) },
  biologiya: { prefix: 'BIO', variants: 23, templates: withMore(templatesOf(biologiya), science.biologiya), weights: scienceWeights, section: ranges([[1, 'Biologiya fani'], [11, 'Hujayra, genetika, seleksiya va biotexnologiya'], [12, 'Organizmlar sistematikasi'], [19, 'O‘simliklar va hayvonlar'], [23, 'Odam va uning salomatligi'], [28, 'Populyatsiya va tur'], [32, 'Ekosistema va biosfera'], [35, 'Moslashtirish topshiriqlari'], [40, 'Qisqa javobli topshiriqlar'], [43, 'Yozma ish']]) },
  tarix: { prefix: 'TAR', variants: 23, templates: withMore(templatesOf(tarix), moreTarix), weights: historyWeights, section: ranges([[20, H.pol], [26, H.eco], [32, H.cult], [35, H.match], [44, H.pol], [45, H.eco]]) },
  'ona-tili': { prefix: 'ONA', variants: 23, templates: withMoreAfter3(templatesOf(onaTili), moreOnaTili), weights: evenWeights, section: ranges([[12, 'Ona tili'], [17, 'Adabiyot'], [32, 'O‘qish savodxonligi'], [35, 'Moslashtirish topshiriqlari'], [44, 'Lingvistik va badiiy tahlil'], [45, 'Esse']]) },
  // Hamma varianti qo'lda yozilgan, qolip yo'q. Ulush spetsifikatsiyadagi 16 mazmun kodi bo'yicha: 11 + 14 + 17 + 3.
  huquq: { prefix: 'HUQ', variants: huquq.length, templates: {}, weights: lawWeights, section: ranges([[8, L.theory], [18, L.con], [30, L.law], [32, L.term], [33, L.con], [35, L.law], [38, L.theory], [41, L.con], [44, L.law], [45, L.term]]) },
};
// Ikkinchi to'lqin (2026-12-24): shu raqamdan keyingi variantlar. Oldingi variantlar o'zgarmaydi.
// O'rinda 10 ta va undan ko'p yangi qolip bo'lsa, faqat yangilari; kam bo'lsa, yangilari eskilari bilan aralash; bo'lmasa, eskilari ishlatiladi.
export const LATE = {
  matematika: { after: 16, more: late.matematika }, fizika: { after: 14, more: late.fizika }, kimyo: { after: 14, more: late.kimyo },
  biologiya: { after: 13, more: late.biologiya }, tarix: { after: 13, more: lateTarix }, 'ona-tili': { after: 13, more: lateOnaTili }, huquq: { after: 0, more: {} },
};
export const templatesFor = (subject, slot, v) => {
  const base = SUBJECTS[subject].templates[slot]; const { after, more } = LATE[subject]; const extra = more[slot] || [];
  return v <= after || !extra.length ? base : extra.length >= 10 ? extra : [...extra, ...base.filter((make) => !extra.includes(make))];
};
export const slotsOf = (subject) => Object.keys(SUBJECTS[subject].templates).map(Number).sort((a, b) => a - b);

export function build(subject, slot, templateIndex, seed, list = SUBJECTS[subject].templates[slot]) {
  const make = list[templateIndex];
  for (let i = 0; i < 6000; i += 1) {
    try { return { topic: make.topic, items: [make(rng(seed * 7919 + slot * 104729 + i * 1299709))].flat() }; } catch (e) { if (!(e instanceof Retry)) throw e; }
  }
  throw new Error(`qolip ishlamadi: ${subject} ${slot}/${templateIndex}`);
}
export function verify(item) {
  return item.chk.filter(([a, b]) => !(Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(b)) * (Number.isInteger(a) && Number.isInteger(b) ? 0 : 1e-1) + 1e-9));
}
// Bir xil savolni aniqlash kaliti: matn, rasm va bandlar; matni umumiy savollarda («to'g'ri yozilgan qatorni toping») to'g'ri javob ham.
const generic = (item) => !/\d|«/.test(item.text) || item.text.includes('toq funksiya');
export const questionKey = (item) => [item.stem, item.text, item.image, ...(item.parts || []).map((p) => p.text), generic(item) && item.options ? item.options[item.answer] : ''].join('|');

// Javobi son bo'lmagan yozma topshiriq: javob maydonida boshqa ko'rsatma chiqadi.
const textual = (item) => [item.answer, ...(item.parts || []).map((p) => p.answer)].flat().some((a) => typeof a === 'string' && !/^-?[\d./]+$/.test(a));
// Matematikada javob ildiz yoki π bilan ham yozilishi mumkin.
const hintOf = (subject, item) => (item.type !== 'open' && item.type !== 'written' ? {} : subject === 'matematika' ? { hint: 'math' } : textual(item) ? { hint: 'text' } : {});

// Variantlar ketma-ket quriladi: bir xil savol ikki variantda takrorlanmaydi, har savol tekshiruvdan o'tishi shart.
// Qo'lda yozilgan variantni saqlanadigan ko'rinishga o'tkazadi.
const fromPaper = (subject, { idPrefix, items }, id) => {
  const { weights, section } = SUBJECTS[subject];
  return { id, questions: items.map(({ chk, src, at, topic, ...item }, i) => {
    if (!chk.length || verify({ chk }).length) throw new Error(`javob tekshiruvdan o'tmadi: ${idPrefix}-${i + 1}`);
    return { id: `${idPrefix}-${i + 1}`, number: i + 1, section: section(i + 1), topic, weights: weights(i + 1, item), ...item, ...hintOf(subject, item) };
  }) };
};
export function buildVariants(subject, total = SUBJECTS[subject].variants) {
  const { prefix, weights, section } = SUBJECTS[subject]; const { after } = LATE[subject];
  const seen = new Set();
  return Array.from({ length: total }, (_, index) => {
    const v = index + 1;
    const questions = slotsOf(subject).flatMap((slot) => {
      const list = templatesFor(subject, slot, v); const start = v > after && (LATE[subject].more[slot] || []).length ? v - after - 1 : v + slot;
      for (let attempt = 0; attempt < 200; attempt += 1) {
        const { topic, items } = build(subject, slot, (start + Math.floor(attempt / 40)) % list.length, v + attempt * 101, list);
        const keys = items.map(questionKey);
        if (keys.some((key) => seen.has(key))) continue;
        keys.forEach((key) => seen.add(key));
        return items.map((item, k) => {
          if (verify(item).length) throw new Error(`javob tekshiruvdan o'tmadi: ${item.text}`);
          const n = slot + k; const rest = Object.fromEntries(Object.entries(item).filter(([name, value]) => name !== 'chk' && name !== 'points' && value !== undefined));
          return { id: `MS-${prefix}-${v}-${n}`, number: n, section: section(n), topic, weights: weights(n, item), ...rest, ...hintOf(subject, item) };
        });
      }
      throw new Error(`takrorlanmas savol topilmadi: ${subject} ${slot}`);
    });
    return { id: String(v), questions };
  }).map((variant, i) => (PAPERS[subject]?.[i] ? fromPaper(subject, PAPERS[subject][i], variant.id) : variant));
}
