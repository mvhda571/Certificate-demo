import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import katex from 'katex';
import { build, buildVariants, questionKey, slotsOf, SUBJECTS, templatesFor, verify } from '../scripts/cert/blueprint.mjs';
import { AB, BOOK, EV } from '../scripts/cert/tarix.mjs';
import { MORE_AB, PEOPLE } from '../scripts/cert/more-tarix.mjs';
import { LATE_AB, LATE_MATCH, LATE_PEOPLE } from '../scripts/cert/late-tarix.mjs';
import { BOOKS, HERO } from '../scripts/cert/ona-tili.mjs';
import { AB2, BOOKS2, HERO2, VERSE41 } from '../scripts/cert/more-ona-tili.mjs';
import { VERSES } from '../scripts/cert/more-ona-tili-matn.mjs';
import { LATE_AB2, LATE_VERSE41 } from '../scripts/cert/late-ona-tili.mjs';
import { LATE_VERSES } from '../scripts/cert/late-ona-tili-matn.mjs';
import { items as tarix1 } from '../scripts/cert/papers/tarix-1.mjs';
import { items as onaTili1 } from '../scripts/cert/papers/ona-tili-1.mjs';
import { listMockVariants, mockVariantQuestions, setAdminDecisions } from '../server/content/questionBank.mjs';
import { MOCK_FORMATS } from '../server/content/examFormats.mjs';
import { gradeSession, openMatches, publicQuestion } from '../server/platform/testSessions.mjs';

const subjects = Object.keys(SUBJECTS);
const typesOf = { kimyo: 'science', biologiya: 'science' };
const partsOf = (q) => q.parts || (q.answer ? [{ label: '', text: '', answer: q.answer }] : []);
const rightAnswers = (list) => Object.fromEntries(list.map((q, i) => [i, q.type === 'single' ? q.answer : q.type === 'essay' ? 'esse' : q.parts ? q.parts.map((p) => p.answer[0]) : q.answer[0]]));

test('every template answer matches its check, for all subjects (20 seeds each)', () => {
  for (const subject of subjects) for (const slot of slotsOf(subject)) for (const list of new Set([SUBJECTS[subject].templates[slot], templatesFor(subject, slot, SUBJECTS[subject].variants)])) list.forEach((_, i) => {
    for (let seed = 1; seed <= 20; seed += 1) for (const item of build(subject, slot, i, seed, list).items) {
      assert.ok(item.chk.length, `${subject} ${slot}/${i} tekshiruvsiz`);
      assert.deepEqual(verify(item), [], `${subject} ${slot}/${i} #${seed}: ${item.text}`);
      if (item.options) assert.equal(new Set(item.options).size, item.options.length, `${subject} ${slot}/${i}: ${item.text}`);
    }
  });
});

test('variants follow the exam structure and never repeat a question', () => {
  for (const subject of subjects) {
    const science = typesOf[subject] === 'science'; const seen = new Set(); const total = MOCK_FORMATS[subject].total;
    assert.equal(listMockVariants(subject).length, SUBJECTS[subject].variants);
    for (const { id, count, label } of listMockVariants(subject)) {
      const dated = label.includes('·');
      const list = mockVariantQuestions(id, subject);
      assert.equal(count, total, subject);
      assert.deepEqual(list.map((q) => q.number), Array.from({ length: total }, (_, i) => i + 1), subject);
      assert.equal(Math.round(list.flatMap((q) => q.weights).reduce((a, b) => a + b, 0) * 10) / 10, science ? 150 : subject === 'ona-tili' ? (id === '1' ? 93 : 97) : 100, `${subject} ${id}`);
      for (const q of list) {
        const n = q.number;
        if (n <= 35) { assert.equal(q.type, 'single', q.id); assert.equal(q.options.length, n <= 32 ? 4 : 6, q.id); assert.equal(new Set(q.options).size, q.options.length, q.id); assert.ok(q.options[q.answer], q.id); }
        else if (science) { assert.equal(q.type, n <= 40 ? 'open' : 'written', q.id); assert.equal(q.weights.length, partsOf(q).length, q.id); }
        else if (subject === 'ona-tili' && n === 45) assert.equal(q.type, 'essay');
        // Rasmiy ona tili namunasida 36–39 bitta javobli, 40–44 a/b bandli.
        else if (subject === 'ona-tili' && id === '1' && n <= 39) assert.ok(!q.parts && q.answer.length && q.weights.length === 1, q.id);
        else assert.deepEqual(q.parts.map((p) => p.label), ['a', 'b'], q.id);
        if (n >= 33 && n <= 35) assert.equal(q.stem, list[32].stem);
        assert.ok(partsOf(q).every((p) => p.type === 'single' || q.type === 'single' || (p.answer.length && p.answer.every((a) => openMatches(a, p.answer)))), q.id);
        assert.ok(q.explanation, q.id);
        // Sanali (o'tgan imtihon) variantlarida bir xil savol uchrashi mumkin, lekin bitta variant ichida emas.
        const key = (dated ? `${id}|` : '') + questionKey(q); assert.ok(!seen.has(key), `takror: ${q.id} ${key}`); seen.add(key);
        for (const text of [q.stem, q.text, q.explanation, ...(q.options || []), ...(q.parts || []).map((p) => p.text)]) {
          assert.doesNotMatch(String(text ?? ''), /undefined|NaN|\+-|--/, q.id);
          for (const [, tex] of String(text || '').matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex, { throwOnError: true, strict: 'ignore' }), `${q.id}: ${tex}`);
        }
      }
    }
  }
});

test('the stored files are exactly what the generator builds', () => {
  for (const subject of subjects) {
    const stored = JSON.parse(readFileSync(new URL(`../server/content/cert/${subject}.json`, import.meta.url), 'utf8'));
    assert.deepEqual(stored.variants, JSON.parse(JSON.stringify(buildVariants(subject))), subject);
  }
});

test('correct answers give full marks, empty answers give none, and answers never leave the server', () => {
  for (const subject of subjects) for (const { id } of listMockVariants(subject)) {
    const list = mockVariantQuestions(id, subject);
    const full = gradeSession(list, rightAnswers(list));
    assert.equal(full.percent, 100, `${subject} ${id}`); assert.equal(full.points, full.maxPoints);
    assert.ok(full.sections.every((s) => s.max > 0));
    assert.equal(gradeSession(list, {}).points, 0);
    for (const q of list) { const sent = publicQuestion(q, 0); assert.ok(!('answer' in sent) && !('explanation' in sent)); assert.ok((sent.parts || []).every((p) => !('answer' in p))); }
  }
  const math = mockVariantQuestions('1');
  assert.equal(gradeSession(math, { 35: [math[35].parts[0].answer[0], 'xato'] }).points, 1.5);
  const kimyo = mockVariantQuestions('1', 'kimyo'); const first = kimyo[40];
  assert.equal(gradeSession(kimyo, { 40: [first.parts[0].answer[0]] }).points, first.weights[0]);
});

test('typed answers ignore apostrophe style, case, quotes and a trailing dot', () => {
  for (const given of ["Mirzo Ulug'bek", 'mirzo ulugʻbek', '«Mirzo Ulug’bek».']) assert.ok(openMatches(given, ['Mirzo Ulug‘bek']), given);
  assert.ok(openMatches('0,25', ['0.25']) && !openMatches('', ['']) && !openMatches('Ulugbek', ['Ulug‘bek']));
});

test('history dates and works, and literature pairs, are found in the lessons', () => {
  const norm = (s) => String(s).toLowerCase().replace(/[‘’ʻʼ`´']/g, '‘');
  const root = new URL('../src/data/konspekt/', import.meta.url);
  const read = (re) => readdirSync(root).filter((d) => re.test(d)).flatMap((d) => readdirSync(new URL(`${d}/`, root)).filter((f) => f.endsWith('.md')).map((f) => norm(readFileSync(new URL(`${d}/${f}`, root), 'utf8'))));
  const lines = read(/^(tarix|ozbekiston|jahon)-/).join('\n').split('\n');
  // Sana va voqea kaliti konspektning bitta satrida birga uchrashi shart.
  for (const x of Object.values(EV).flat()) { const year = new RegExp(`(^|\\D)${Math.abs(x.y)}(\\D|$)`); assert.ok(lines.some((l) => year.test(l) && l.includes(norm(x.k))), `${x.y}: ${x.t}`); }
  const bare = (t) => norm(t).replace(/[«»]| haykali/g, ''); const words = (t) => bare(t).split(' ').filter((w) => w.length > 2);
  const paired = (texts, [a, b]) => assert.ok(texts.some((t) => t.includes(bare(a)) && words(b).some((w) => t.includes(w))), `${a} — ${b}`);
  Object.values(BOOK).flat().forEach((row) => paired(lines, row));
  const literature = read(/^adabiyot-/); [...HERO, ...BOOKS, ...HERO2, ...BOOKS2].forEach((row) => paired(literature, row));
  // Yangi variantlardagi mumtoz satrlar yoddan yozilmagan: har biri konspektda aynan bor.
  const flat = (x) => norm(x).replace(/[*«»]/g, '').replace(/[.,;?!…]+$/, '').replace(/[.,;?!:…]*\s+/g, ' ').trim();
  const poems = literature.map(flat).join(' '); const notFound = [...Object.values(VERSES).flat(), ...Object.values(LATE_VERSES).flat(), ...[...VERSE41, ...LATE_VERSE41].flatMap(([v]) => v)].filter((l) => l && l !== '…' && !poems.includes(flat(l))); assert.deepEqual(notFound, []);
  for (const row of [...AB2[42], ...AB2[44], ...LATE_AB2[42], ...LATE_AB2[44]]) for (const answers of [row[2], row[4]]) assert.ok(answers.some((a) => literature.some((l) => l.includes(norm(a)))), answers[0]);
  // Yangi ochiq savollar: har ikki javob va savoldagi yil konspektda bitta mavzu ichida uchrashi shart.
  const topics = read(/^(tarix|ozbekiston|jahon)-/); const lost = [];
  for (const [n, rows] of [...Object.entries(MORE_AB), ...Object.entries(LATE_AB)]) for (const row of rows) for (const [ask, answers] of [[row[1], row[2]], [row[3], row[4]]]) { const years = [...`${row[0]} ${ask}`.matchAll(/\d{3,4}/g)].map((x) => x[0]); if (!topics.some((t) => answers.some((a) => t.includes(norm(a))) && (!years.length || years.some((y) => t.includes(y))))) lost.push(`${n}: ${row[0]} → ${answers[0]}`); }
  for (const [name, text] of [...Object.values(PEOPLE), ...Object.values(LATE_PEOPLE)].flat()) { const years = [...text.matchAll(/\d{3,4}/g)].map((x) => x[0]); if (!topics.some((t) => t.includes(norm(name)) && years.every((y) => t.includes(y)))) lost.push(`${name}: ${text}`); }
  // Moslashtirish jadvallari: juftlikning ikki tomoni bitta mavzuda uchrashi shart.
  const key = (x) => norm(x).replace(/[«»]|\(.*?\)/g, '').split(/[ -]+/).filter((w) => w.length > 2).map((w) => w.slice(0, 5));
  for (const [, , , rows] of LATE_MATCH) for (const [a, b] of rows) if (!topics.some((t) => key(a).filter((w) => t.includes(w)).length >= Math.min(2, key(a).length) && key(b).every((w) => t.includes(w)))) lost.push(`${a} — ${b}`);
  assert.deepEqual(lost, []);
  for (const row of Object.values(AB).flat()) for (const answers of [row[3], row[5]]) assert.ok(answers.some((a) => lines.some((l) => l.includes(norm(a)))), answers[0]);
});

test('hand-written history and literature papers: every fact is found on one line of the lessons', () => {
  const norm = (s) => String(s).toLowerCase().replace(/[‘’ʻʼ`´']/g, '‘').replace(/[*«»"“”]/g, '');
  const root = new URL('../src/data/konspekt/', import.meta.url);
  const lines = (re) => readdirSync(root).filter((d) => re.test(d)).flatMap((d) => readdirSync(new URL(`${d}/`, root)).filter((f) => f.endsWith('.md')).flatMap((f) => readFileSync(new URL(`${d}/${f}`, root), 'utf8').split('\n').map(norm)));
  const missing = [];
  for (const [items, text] of [[tarix1, lines(/^(tarix|ozbekiston|jahon)-/)], [onaTili1, lines(/^adabiyot-/)]]) for (const [i, q] of items.entries()) for (const words of q.src) if (!text.some((l) => words.every((w) => l.includes(norm(w))))) missing.push(`${i + 1}: ${words.join(' + ')}`);
  assert.deepEqual(missing, []);
  assert.ok(tarix1.every((q) => q.src.length), 'tarix: manbasiz savol');
});

test('history points follow the official table and answers are spread evenly', () => {
  const list = mockVariantQuestions('1', 'tarix');
  const sum = (name) => Math.round(list.filter((q) => q.section === name).flatMap((q) => q.weights).reduce((a, b) => a + b, 0) * 10) / 10;
  assert.deepEqual(['Siyosiy tarix', 'Ijtimoiy-iqtisodiy tarix', 'Moslashtirish topshiriqlari', 'Madaniy tarix'].map(sum), [70.2, 12.7, 6.6, 10.5]);
  for (const subject of ['tarix', 'ona-tili']) { const n = [0, 0, 0, 0]; mockVariantQuestions('1', subject).slice(0, 32).forEach((q) => { n[q.answer] += 1; }); assert.deepEqual(n, [8, 8, 8, 8], subject); }
  assert.equal(list.filter((q) => q.image).length, 5);
});

test('the dated paper of 23.02.2025 is math variant 1 and matches the published answer key', () => {
  assert.equal(listMockVariants('matematika')[0].label, '1-variant · 23.02.2025');
  const list = mockVariantQuestions('1');
  assert.equal(list.slice(0, 32).map((q) => 'ABCD'[q.answer]).join(''), 'CBCABABAABDCCCDABADBCDBBBCBDDBAC');
  assert.equal(list.slice(32, 35).map((q) => 'ABCDEF'[q.answer]).join(''), 'ACF');
  const written = [['4', '2+2√2+2√3'], ['-√3', 'π/6'], ['4', '-2'], ['3', '6'], ['12', '13/12'], ['12', '150'], ['48/5', '5/7'], ['√7', '25'], ['3', '864'], ['132', '120']];
  written.forEach((pair, i) => pair.forEach((answer, k) => assert.ok(openMatches(answer, list[35 + i].parts[k].answer), `${36 + i}${'ab'[k]}: ${answer}`)));
  assert.equal(list.filter((q) => q.image).length, 14);
  assert.ok(list.every((q) => q.id.startsWith('MS-MATH-20250223-')));
});

test('the second paper of 23.02.2025 is math variant 2 and matches the published answer key', () => {
  assert.equal(listMockVariants('matematika')[1].label, '2-variant · 23.02.2025');
  const list = mockVariantQuestions('2');
  assert.equal(list.slice(0, 32).map((q) => 'ABCD'[q.answer]).join(''), 'BACCCBDADDCCACDCBBDCBBDCABCACCBA');
  assert.equal(list.slice(32, 35).map((q) => 'ABCDEF'[q.answer]).join(''), 'BFC');
  const written = [['4', '8/3'], ['4', '6π'], ['32√3/9', '4√7/3'], ['2/3', '1/4'], ['8', '13,5'], ['25/4', '0,5'], ['4', '37/5'], ['2√3', '√35'], ['√6/3', '√3'], ['11 500 000', '1 800 000']];
  written.forEach((pair, i) => pair.forEach((answer, k) => assert.ok(openMatches(answer, list[35 + i].parts[k].answer), `${36 + i}${'ab'[k]}: ${answer}`)));
});

test('the paper of 24.05.2025 (shift 1) is math variant 3 and matches the published answer key', () => {
  assert.equal(listMockVariants('matematika')[2].label, '3-variant · 24.05.2025, 1-smena');
  const list = mockVariantQuestions('3');
  assert.equal(list.slice(0, 32).map((q) => 'ABCD'[q.answer]).join(''), 'BCDACABDBCABDACBADCBADCBADCBABCA');
  assert.equal(list.slice(32, 35).map((q) => 'ABCDEF'[q.answer]).join(''), 'DBF');
  const written = [['3', '0'], ['3', '-2'], ['-1', '5'], ['0', '3'], ['8√2/5', '9√2/8'], ['17', '1'], ['24', '42'], ['8√3/3', '4√3/3'], ['81√3', '72'], ['2√7', '4']];
  written.forEach((pair, i) => pair.forEach((answer, k) => assert.ok(openMatches(answer, list[35 + i].parts[k].answer), `${36 + i}${'ab'[k]}: ${answer}`)));
});

test('the paper of 24.05.2025 (shift 2) is math variant 4 and matches the published answer key', () => {
  assert.equal(listMockVariants('matematika')[3].label, '4-variant · 24.05.2025, 2-smena');
  const list = mockVariantQuestions('4');
  assert.equal(list.slice(0, 32).map((q) => 'ABCD'[q.answer]).join(''), 'BACDAAADBBBBDBBCAADABDAAABAABACB');
  assert.equal(list.slice(32, 35).map((q) => 'ABCDEF'[q.answer]).join(''), 'CBA');
  const written = [['0', '(0; +∞)'], ['2', '3'], ['-1/4', '2'], ['-1', '-3'], ['16/3', '4π'], ['4√10', '5√2'], ['4√65/65', '63'], ['1/3', '6√3'], ['6', '9√3π/2'], ['3', '12√3']];
  written.forEach((pair, i) => pair.forEach((answer, k) => assert.ok(openMatches(answer, list[35 + i].parts[k].answer), `${36 + i}${'ab'[k]}: ${answer}`)));
  const interval = list[35].parts[1].answer;
  for (const given of ['m > 0', '(0;∞)', '(0, +∞)']) assert.ok(openMatches(given, interval), given);
  for (const wrong of ['0', 'm<0', 'm>5', '(5;∞)', '[0;+∞)']) assert.ok(!openMatches(wrong, interval), wrong);
});

test('the paper of 25.05.2025 (shift 1) is math variant 5 and matches the published answer key', () => {
  assert.equal(listMockVariants('matematika')[4].label, '5-variant · 25.05.2025, 1-smena');
  const list = mockVariantQuestions('5');
  assert.equal(list.slice(0, 32).map((q) => 'ABCD'[q.answer]).join(''), 'DBBCBCDBABAADBBABDABABCACDBCDABD');
  assert.equal(list.slice(32, 35).map((q) => 'ABCDEF'[q.answer]).join(''), 'BEC');
  const written = [['6', '15'], ['-π/12', '6'], ['3,5', '4'], ['6', '54'], ['8,5', '10,5'], ['15√3', '2√19'], ['168', '1,5'], ['6√3', '1/5'], ['24√3', '2√3/3'], ['22,5', '120']];
  written.forEach((pair, i) => pair.forEach((answer, k) => assert.ok(openMatches(answer, list[35 + i].parts[k].answer), `${36 + i}${'ab'[k]}: ${answer}`)));
});

test('math answers may be typed with roots and π', () => {
  for (const given of ['2+2√2+2√3', '2(1+√2+√3)', '2√3 + 2√2 + 2', '2+2sqrt(2)+2*sqrt3']) assert.ok(openMatches(given, ['2+2√2+2√3']), given);
  assert.ok(openMatches('-√3', ['-√3']) && openMatches('-3/√3', ['-√3']) && !openMatches('√3', ['-√3']));
  assert.ok(openMatches('π/6', ['π/6', '30']) && openMatches('pi/6', ['π/6', '30']) && openMatches('30°', ['π/6', '30']));
  assert.ok(!openMatches('1,08', ['13/12']) && openMatches('26/24', ['13/12']));
  for (const bad of ['', '2+', '(2', '√', '1/0', 'process.exit()', '9^9^9^9']) assert.ok(!openMatches(bad, ['5']), bad);
});

test('old DTM variants are gone; a rejected question disappears', () => {
  assert.deepEqual(listMockVariants('matematika-dtm'), []);
  assert.deepEqual(mockVariantQuestions('8001710', 'matematika-dtm'), []);
  setAdminDecisions([{ question_id: 'MS-MATH-20250223-1', status: 'rejected' }]);
  try { assert.equal(mockVariantQuestions('1').length, 44); } finally { setAdminDecisions([]); }
});
