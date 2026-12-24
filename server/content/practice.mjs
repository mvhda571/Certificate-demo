// Pro to'plam mashqi: masalalar-bazasi.json faqat serverda o'qiladi, brauzerga bittadan savol javobsiz yuboriladi.
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { shuffle } from '../../src/utils/quizGenerator.js';
import { notesRoot } from '../tutor/knowledge.mjs';

export const REVIEW_DAYS = [1, 3, 7, 21];
const DAY_MS = 24 * 60 * 60 * 1000;
// Hisob masalasi turi ketma-ket shuncha to'g'ri javobdan keyin yopiladi.
const CALC_STREAK = 2;
// Xato qilingan fakt savoli shuncha boshqa savoldan keyin qaytadi (boshqasi qolmasa — darhol).
const RETURN_AFTER = 3;

// Birlik (unit) — mustaqil yopiladigan qism: hisobda butun tur, faktda bitta savol.
const cache = new Map();
// Tarjima bazasi tuzilishi o'zbekchasi bilan bir xil: progress kalitlari tilga bog'liq emas. Tarjimasi yo'q til — o'zbekcha.
export function loadBank(dir, lang = 'uz') {
  const key = `${dir}:${lang}`;
  if (!cache.has(key)) {
    const file = path.join(notesRoot, dir, lang === 'uz' ? '' : lang, 'masalalar-bazasi.json');
    if (!existsSync(file)) return lang === 'uz' ? null : loadBank(dir);
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    const allCalc = Array.isArray(raw); // matematika bazasi: `c` yo'q, hammasi hisob
    cache.set(key, (allCalc ? raw : raw.t).map((topic) => ({
      id: topic.i,
      units: topic.k.flatMap((type, index) => (allCalc || type.c === 1
        ? [{ id: `${topic.i}:${index}`, calc: true, items: type.v }]
        : type.v.map((item, itemIndex) => ({ id: `${topic.i}:${index}:${itemIndex}`, calc: false, items: [item] })))),
    })));
  }
  return cache.get(key);
}

// state: { n: javoblar soni, u: { [unit]: yozuv }, last: oxirgi unit, cur: javob kutayotgan savol }.
// Yozuv: s — ketma-ket to'g'ri, b — takrorlash bosqichi, d — keyingi takrorlash vaqti (bor bo'lsa yopilgan, 0 — butunlay tugagan),
// r — xato savol qaytadigan navbat, v — ko'rilgan variantlar.
const isClosed = (row) => row?.d !== undefined;
const isOpen = (row, now) => !isClosed(row) || (row.d > 0 && row.d <= now);
const unitOf = (topic, state) => topic.units.find((unit) => unit.id === state.cur?.u);

export function nextQuestion(state, topic, now = Date.now()) {
  if (state.cur?.t === topic.id && unitOf(topic, state)?.items[state.cur.v]) return state;
  const row = (unit) => state.u[unit.id];
  const open = topic.units.filter((unit) => isOpen(row(unit), now));
  // Boshlangan hisob turi yopilguncha shu turdan boshqa masala chiqadi.
  const unit = open.find((item) => item.calc && item.id === state.last)
    || open.find((item) => row(item)?.r <= state.n)
    || open.find((item) => isClosed(row(item)))
    || open.find((item) => !row(item) || (item.calc && !isClosed(row(item))))
    || [...open].sort((a, b) => row(a).r - row(b).r)[0];
  if (!unit) return state.cur ? { ...state, cur: null } : state;

  const seen = row(unit)?.v || [];
  const all = unit.items.map((_, index) => index);
  const fresh = all.filter((index) => !seen.includes(index));
  const pool = fresh.length ? fresh : all.filter((index) => all.length === 1 || index !== seen.at(-1));
  return { ...state, cur: { id: randomUUID(), t: topic.id, u: unit.id, v: shuffle(pool)[0], o: shuffle([0, 1, 2, 3]) } };
}

export function answerQuestion(state, topic, option, now = Date.now()) {
  const { cur } = state;
  const unit = unitOf(topic, state);
  if (!unit?.items[cur.v]) return { state: { ...state, cur: null }, result: null };
  const { r: _returned, d: due, ...row } = state.u[unit.id] || {};
  const n = state.n + 1;
  const correct = cur.o[option] === 0;
  let next;
  if (!correct) next = { ...row, s: 0, b: 0, ...(unit.calc ? {} : { r: n + RETURN_AFTER }) };
  else if (due === undefined && unit.calc && (row.s || 0) + 1 < CALC_STREAK) next = { ...row, s: (row.s || 0) + 1 };
  else {
    const stage = row.b || 0;
    next = { ...row, s: 0, b: stage + 1, d: stage < REVIEW_DAYS.length ? now + REVIEW_DAYS[stage] * DAY_MS : 0 };
  }
  if (unit.calc) next.v = [...(row.v?.length >= unit.items.length ? row.v.slice(-1) : row.v || []), cur.v];
  return {
    state: { ...state, n, last: unit.id, cur: null, u: { ...state.u, [unit.id]: next } },
    result: { correct, selected: option, answer: cur.o.indexOf(0), explanation: unit.items[cur.v].s || '', closed: isClosed(next), calc: unit.calc, nextDue: next.d || null },
  };
}

export function publicPracticeQuestion(state, topic) {
  const unit = unitOf(topic, state);
  const item = unit?.items[state.cur.v];
  if (!item) return null;
  const options = [item.a, ...item.w];
  return { id: state.cur.id, text: item.q, options: state.cur.o.map((index) => options[index]), calc: unit.calc, streak: state.u[unit.id]?.s || 0 };
}

export function topicProgress(state, topic, now = Date.now()) {
  const rows = topic.units.map((unit) => state.u[unit.id]).filter(isClosed);
  const later = rows.map((row) => row.d).filter((due) => due > now);
  return { total: topic.units.length, closed: rows.length, due: rows.filter((row) => isOpen(row, now)).length, nextDue: later.length ? Math.min(...later) : null };
}
