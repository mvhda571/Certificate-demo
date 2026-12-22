import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { konspektCourses } from '../src/data/konspekt/index.js';

// Matematika konspekt kurslari: savollar soni, "t", variantlar va har bir hisoblanadigan javob qayta hisoblanadi.
const root = new URL('../src/data/konspekt/', import.meta.url);
const checksRoot = new URL('./fixtures/math-checks/', import.meta.url);
const MATH_DIR = /^(matematika-6|algebra-\d+|geometriya-\d+)$/;
const dirs = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && MATH_DIR.test(d.name)).map((d) => d.name);
const json = (dir, name) => JSON.parse(readFileSync(new URL(`${dir}/${name}`, root), 'utf8'));
const norm = (text) => String(text).toLowerCase().replace(/\s+/g, ' ').trim();

// Variantdagi sonlar: "357 000 so‘m" → 357000, "12,5%" → 12.5, "3/8" → 0.375, "−16" → -16, "15 : 20 : 8" → [15, 20, 8].
function numbersOf(text) {
  const clean = String(text).replace(/[−–]/g, '-').replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
  return [...clean.matchAll(/-?\d+(?:,\d+)?(?:\/\d+(?:,\d+)?)?/g)].map(([token]) => {
    const [a, b] = token.replace(/,/g, '.').split('/').map(Number);
    return b === undefined ? a : a / b;
  });
}
// 0,05 gacha farq — yaxlitlangan javoblar (42,7; 33,3%) uchun.
const close = (a, b) => Math.abs(a - b) <= 0.051 + Math.abs(b) * 1e-9;
const matches = (option, expected) => {
  const got = numbersOf(option);
  return got.length === expected.length && got.every((value, i) => close(value, expected[i]));
};

test('numbersOf: son ko‘rinishlari', () => {
  assert.deepEqual(numbersOf('357 000 so‘m'), [357000]);
  assert.deepEqual(numbersOf('m = 11,5'), [11.5]);
  assert.deepEqual(numbersOf('3/8'), [0.375]);
  assert.deepEqual(numbersOf('−16'), [-16]);
  assert.deepEqual(numbersOf('15 : 20 : 8'), [15, 20, 8]);
  assert.deepEqual(numbersOf('3c + 13'), [3, 13]);
});

test('matematika kurslari topildi', () => assert.ok(dirs.length >= 1));

for (const dir of dirs) {
  test(`${dir}: tuzilma, javoblar va qamrov`, () => {
    const entry = Object.values(konspektCourses).find((item) => item.dir === dir);
    assert.ok(entry, 'index.js da yozuv yo‘q');
    assert.equal(entry.subject, 'matematika');
    const topicCount = readdirSync(new URL(dir, root)).filter((name) => name.endsWith('.md')).length;
    assert.equal(entry.midterm, Math.floor(topicCount / 2), 'midterm = mavzular sonining yarmi');
    assert.ok(existsSync(new URL(`${dir}.json`, checksRoot)), 'tekshiruv fayli yo‘q');
    const checks = JSON.parse(readFileSync(new URL(`${dir}.json`, checksRoot), 'utf8'));

    const quiz = json(dir, 'quiz.json').topics;
    const cards = json(dir, 'flashcards-1.json');
    const exams = json(dir, 'exams.json');
    const all = [];
    for (let t = 1; t <= topicCount; t += 1) {
      assert.equal(quiz[t]?.length, 10, `${t}-mavzu: 10 ta savol`);
      assert.ok(cards[t]?.length >= 8 && cards[t].length <= 10, `${t}-mavzu: 8–10 karta`);
      for (const card of cards[t]) assert.ok(Array.isArray(card) && card.length === 2 && card.every((side) => String(side).trim()), `${t}-mavzu karta formati`);
      quiz[t].forEach((q, i) => all.push({ ...q, id: `quiz:${t}:${i}` }));
    }
    assert.equal(exams.midterm.length, 30);
    assert.equal(exams.final.length, 30);
    for (const [kind, last] of [['midterm', entry.midterm], ['final', topicCount]]) {
      const counts = Array.from({ length: last }, (_, i) => exams[kind].filter((q) => q.t === i + 1).length);
      exams[kind].forEach((q, i) => {
        assert.ok(Number.isInteger(q.t) && q.t >= 1 && q.t <= last, `${kind}:${i} "t" qamrovdan tashqarida`);
        all.push({ ...q, id: `${kind}:${i}` });
      });
      assert.ok(Math.min(...counts) >= 1 && Math.max(...counts) - Math.min(...counts) <= 1, `${kind}: mavzular teng qatnashmagan ${counts}`);
    }

    const seen = new Set();
    const positions = [0, 0, 0, 0];
    let computed = 0;
    for (const q of all) {
      assert.ok(String(q.q).trim() && String(q.e).trim(), `${q.id}: savol yoki yechim bo‘sh`);
      assert.equal(q.o.length, 4, `${q.id}: 4 ta variant`);
      assert.equal(new Set(q.o.map(norm)).size, 4, `${q.id}: variantlar takrorlangan`);
      assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 4, `${q.id}: javob indeksi`);
      assert.ok(!seen.has(norm(q.q)), `${q.id}: savol takrorlangan`);
      seen.add(norm(q.q));
      positions[q.a] += 1;
      if (!checks[q.id]) continue;
      computed += 1;
      const expected = Function('Math', `return ${checks[q.id]}`)(Math);
      const correct = q.o.filter((option) => matches(option, expected));
      assert.equal(correct.length, 1, `${q.id}: to‘g‘ri variant soni ${correct.length} (kutilgan ${expected})`);
      assert.ok(matches(q.o[q.a], expected), `${q.id}: belgilangan javob noto‘g‘ri — kutilgan ${expected}, belgilangan "${q.o[q.a]}"`);
    }
    assert.ok(computed / all.length >= 0.7, `hisoblanadigan savollar ${computed}/${all.length}`);
    for (const count of positions) assert.ok(count / all.length >= 0.15, `to‘g‘ri javob o‘rni aralashmagan: ${positions}`);
  });
}
