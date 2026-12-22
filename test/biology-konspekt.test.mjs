import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { konspektCourses } from '../src/data/konspekt/index.js';

// Biologiya konspekt kurslari: mavzu, karta, savol soni, "t" qamrovi va masalalar javobi qayta hisoblanadi.
const root = new URL('../src/data/konspekt/', import.meta.url);
const checksRoot = new URL('./fixtures/bio-checks/', import.meta.url);
const TOPICS = { 6: 13, 7: 37, 8: 15, 9: 16, 10: 14, 11: 14 };
const dirs = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && /^biologiya-\d+$/.test(d.name)).map((d) => d.name);
const json = (dir, name) => JSON.parse(readFileSync(new URL(`${dir}/${name}`, root), 'utf8'));
const norm = (text) => String(text).toLowerCase().replace(/\s+/g, ' ').trim();

// Variantdagi sonlar: "3 : 1" → [3, 1], "0,25" → 0.25, "1/4" → 0.25, "1 200" → 1200.
function numbersOf(text) {
  const clean = String(text).replace(/[−–]/g, '-').replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
  return [...clean.matchAll(/-?\d+(?:,\d+)?(?:\/\d+(?:,\d+)?)?/g)].map(([token]) => {
    const [a, b] = token.replace(/,/g, '.').split('/').map(Number);
    return b === undefined ? a : a / b;
  });
}
const close = (a, b) => Math.abs(a - b) <= 0.051 + Math.abs(b) * 1e-9;
const matches = (option, expected) => {
  const got = numbersOf(option);
  return got.length === expected.length && got.every((value, i) => close(value, expected[i]));
};

test('numbersOf: biologiya masalalari ko‘rinishlari', () => {
  assert.deepEqual(numbersOf('3 : 1'), [3, 1]);
  assert.deepEqual(numbersOf('1 200 kJ'), [1200]);
  assert.deepEqual(numbersOf('0,25'), [0.25]);
  assert.deepEqual(numbersOf('1/4'), [0.25]);
  assert.deepEqual(numbersOf('6 (4 uzun, 2 qisqa)'), [6, 4, 2]);
});

test('biologiya kurslari topildi', () => assert.ok(dirs.length >= 1));

for (const dir of dirs) {
  test(`${dir}: mavzu, karta, savol soni va bitta to‘g‘ri javob`, () => {
    const grade = Number(dir.split('-')[1]);
    const entry = Object.values(konspektCourses).find((item) => item.dir === dir);
    assert.ok(entry, 'index.js da yozuv yo‘q');
    assert.equal(entry.subject, 'biologiya');
    assert.equal(entry.key, dir);
    const topicCount = readdirSync(new URL(dir, root)).filter((name) => name.endsWith('.md')).length;
    assert.equal(topicCount, TOPICS[grade], `${grade}-sinf mavzular soni`);
    assert.equal(entry.midterm, Math.floor(topicCount / 2), 'midterm = mavzularning birinchi yarmi');
    const checks = existsSync(new URL(`${dir}.json`, checksRoot)) ? JSON.parse(readFileSync(new URL(`${dir}.json`, checksRoot), 'utf8')) : {};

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
    assert.equal(Object.keys(quiz).length, topicCount, 'ortiqcha mavzu savollari');
    assert.equal(Object.keys(cards).length, topicCount, 'ortiqcha mavzu kartalari');
    assert.equal(exams.midterm.length, 30);
    assert.equal(exams.final.length, 30);
    for (const [kind, last] of [['midterm', entry.midterm], ['final', topicCount]]) {
      const counts = Array.from({ length: last }, (_, i) => exams[kind].filter((q) => q.t === i + 1).length);
      exams[kind].forEach((q, i) => {
        assert.ok(Number.isInteger(q.t) && q.t >= 1 && q.t <= last, `${kind}:${i} "t" qamrovdan tashqarida`);
        all.push({ ...q, id: `${kind}:${i}` });
      });
      // 30 savol mavzulardan ko'p bo'lsa — teng; kam bo'lsa (7-sinf, 37 mavzu) — har mavzudan ko'pi bilan bitta.
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${kind}: mavzular teng qatnashmagan ${counts}`);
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
    assert.equal(computed, Object.keys(checks).length, 'tekshiruv faylida mavjud bo‘lmagan savol bor');
    // 9–11-sinf: genetika, DNK, ATF, 10% qoidasi, Hardi–Vaynberg masalalari bo'lishi shart.
    if (grade >= 9) assert.ok(computed >= 20, `${dir}: masalalar kam (${computed})`);
    for (const count of positions) assert.ok(count / all.length >= 0.15, `to‘g‘ri javob o‘rni aralashmagan: ${positions}`);
  });
}
