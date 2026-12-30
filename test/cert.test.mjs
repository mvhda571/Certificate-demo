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
import { papers as lawPapers } from '../scripts/cert/papers/huquq.mjs';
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
      assert.equal(label, `${id}-variant`); // o'tgan imtihon sanasi bilan variant yo'q
      const list = mockVariantQuestions(id, subject);
      assert.equal(count, total, subject);
      assert.deepEqual(list.map((q) => q.number), Array.from({ length: total }, (_, i) => i + 1), subject);
      assert.equal(Math.round(list.flatMap((q) => q.weights).reduce((a, b) => a + b, 0) * 10) / 10, science ? 150 : subject === 'ona-tili' ? (id === '1' ? 93 : 97) : 100, `${subject} ${id}`);
      for (const q of list) {
        const n = q.number;
        if (n <= 35) { assert.equal(q.type, 'single', q.id); assert.equal(q.options.length, n <= 32 || subject === 'huquq' ? 4 : 6, q.id); assert.equal(new Set(q.options).size, q.options.length, q.id); assert.ok(q.options[q.answer], q.id); }
        else if (science) { assert.equal(q.type, n <= 40 ? 'open' : 'written', q.id); assert.equal(q.weights.length, partsOf(q).length, q.id); }
        else if (subject === 'ona-tili' && n === 45) assert.equal(q.type, 'essay');
        // Rasmiy ona tili namunasida 36–39 bitta javobli, 40–44 a/b bandli.
        else if (subject === 'huquq' || (subject === 'ona-tili' && id === '1' && n <= 39)) assert.ok(!q.parts && q.answer.length && q.weights.length === 1, q.id);
        else assert.deepEqual(q.parts.map((p) => p.label), ['a', 'b'], q.id);
        if (n >= 33 && n <= 35 && subject !== 'huquq') assert.equal(q.stem, list[32].stem);
        assert.ok(partsOf(q).every((p) => p.type === 'single' || q.type === 'single' || (p.answer.length && p.answer.every((a) => openMatches(a, p.answer)))), q.id);
        assert.ok(q.explanation, q.id);
        const key = questionKey(q); assert.ok(!seen.has(key), `takror: ${q.id} ${key}`); seen.add(key);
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
  assert.ok(math.every((q) => q.id.startsWith('MS-MATH-1-')));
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

test('law papers: situational 33–35, section shares, and a stored source that really holds every answer', () => {
  const norm = (s) => String(s).toLowerCase().replace(/[‘’ʻʼ`´']/g, '‘').replace(/[*«»"“”]/g, '').replace(/\s*\|\s*/g, ' ').replace(/ +/g, ' ');
  const root = new URL('../src/data/konspekt/', import.meta.url);
  const files = (dir) => readdirSync(new URL(`${dir}/`, root)).filter((f) => f.endsWith('.md')).map((f) => [f, readFileSync(new URL(`${dir}/${f}`, root), 'utf8')]);
  const articles = files('pro-konstitutsiya').map(([, text]) => text).join('\n').split(/^## /m);
  const lawText = ([where, n]) => (where === 'K' ? articles.find((x) => x.startsWith(`${n}-modda`)) : files(`huquq-${where}`).find(([f]) => f.startsWith(`${String(n).padStart(2, '0')}-`))[1]);
  const missing = []; const variants = listMockVariants('huquq');
  assert.equal(variants.length, 5);
  for (const [v, { items }] of lawPapers.entries()) {
    const stored = mockVariantQuestions(String(v + 1), 'huquq'); const spread = [0, 0, 0, 0];
    items.forEach((q, i) => {
      assert.match(stored[i].source, /^((?:Konstitutsiya|Mehnat kodeksi|Ma’muriy sud ishlarini yuritish to‘g‘risidagi kodeks), \d+-modda|Huquq, (8|9|10|11)-sinf, \d+-mavzu: .+)$/, stored[i].id);
      if (/^(Konstitutsiya|Huquq)/.test(stored[i].source)) assert.equal(stored[i].source.match(/\d+(?=-m)/)[0], String(q.at[1]), stored[i].id);
      assert.ok(!('source' in publicQuestion(stored[i], i)), stored[i].id);
      const lines = lawText(q.at).split('\n').map(norm);
      for (const words of q.src) if (!lines.some((l) => words.every((w) => l.includes(norm(w))))) missing.push(`${stored[i].id}: ${words.join(' + ')}`);
      if (i < 32) spread[q.answer] += 1;
    });
    assert.deepEqual(spread, [8, 8, 8, 8]);
    assert.ok(stored.slice(32, 35).every((q) => q.text.startsWith('Vaziyat.') && !q.stem));
    const count = (name) => stored.filter((q) => q.section.startsWith(name)).length;
    assert.deepEqual(['Davlat va huquq', 'Konstitutsiyaviy', 'Huquq sohalari', 'Jazo'].map(count), [11, 14, 17, 3]);
  }
  assert.deepEqual(missing, []);
  const by = (id) => lawPapers.flatMap((p) => p.items).find((q) => q.answer[0] === id).answer;
  for (const given of ["o'g'rilik", 'O‘g‘rilik.']) assert.ok(openMatches(given, by('O‘g‘rilik')), given);
  for (const given of ['18', '18 yosh', '18 yoshdan', "o'n sakkiz"]) assert.ok(openMatches(given, by('18')), given);
});

test('history points follow the official table and answers are spread evenly', () => {
  const list = mockVariantQuestions('1', 'tarix');
  const sum = (name) => Math.round(list.filter((q) => q.section === name).flatMap((q) => q.weights).reduce((a, b) => a + b, 0) * 10) / 10;
  assert.deepEqual(['Siyosiy tarix', 'Ijtimoiy-iqtisodiy tarix', 'Moslashtirish topshiriqlari', 'Madaniy tarix'].map(sum), [70.2, 12.7, 6.6, 10.5]);
  for (const subject of ['tarix', 'ona-tili']) { const n = [0, 0, 0, 0]; mockVariantQuestions('1', subject).slice(0, 32).forEach((q) => { n[q.answer] += 1; }); assert.deepEqual(n, [8, 8, 8, 8], subject); }
  assert.equal(list.filter((q) => q.image).length, 5);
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
  setAdminDecisions([{ question_id: 'MS-MATH-1-1', status: 'rejected' }]);
  try { assert.equal(mockVariantQuestions('1').length, 44); } finally { setAdminDecisions([]); }
});
