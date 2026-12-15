import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSource, normalizeTranslation, parseBundle, toBundle, validateTranslation } from '../scripts/translate-konspekt.mjs';

const source = {
  files: { '01-mavzu.md': '---\ntitle: "Mavzu"\ntartib: 1\nslug: "01-mavzu"\n---\n\n## Asosiy g‘oya\n1991-yil, $a^2+b^2$.\n\n## Tushuntirish\nMatn.\n' },
  quiz: { topics: { 1: [{ q: 'Savol?', o: ['A', 'B', 'C', 'D'], a: 2, e: 'Izoh' }] } },
  exams: { midterm: [{ q: 'S?', o: ['1', '2', '3', '4'], a: 1, e: '', t: 1 }], final: [] },
  flashcards: { 1: [['Old', 'Orqa']] },
};

test('bundle round-trips and keeps structure', () => {
  const parsed = parseBundle(toBundle(source));
  assert.deepEqual(Object.keys(parsed.files), ['01-mavzu.md']);
  assert.deepEqual(parsed.quiz, source.quiz);
  assert.deepEqual(parsed.flashcards, source.flashcards);
});

test('normalization restores ids, answer indexes and topic numbers from the source', () => {
  const translated = parseBundle(`@@@ file 01-mavzu.md
---
title: "Topic"
tartib: 7
---

## Main idea
In 1991, $a^2+b^2$.

## Explanation
Text.
@@@ quiz
{"topics":{"1":[{"q":"Question?","o":["A","B","C","D"],"a":0,"e":"Note"}]}}
@@@ exams
{"midterm":[{"q":"Q?","o":["1","2","3","4"],"a":3,"e":"","t":9}],"final":[]}
@@@ flashcards
{"1":[["Front","Back"]]}
`);
  const data = normalizeTranslation(source, translated);
  assert.match(data.files['01-mavzu.md'], /tartib: 1/);
  assert.match(data.files['01-mavzu.md'], /slug: 01-mavzu/);
  assert.equal(data.quiz.topics[1][0].a, 2);
  assert.equal(data.exams.midterm[0].a, 1);
  assert.equal(data.exams.midterm[0].t, 1);
  assert.deepEqual(validateTranslation(source, data).errors, []);
});

test('validation reports broken structure and lost dates or formulas', () => {
  const broken = {
    files: { '01-mavzu.md': '---\ntitle: "Topic"\ntartib: 1\nslug: "01-mavzu"\n---\n\n## Main idea\nIn the nineties.\n' },
    quiz: { topics: { 1: [{ q: 'Q?', o: ['A', 'B'], a: 2 }], 5: [] } },
    exams: { midterm: [], final: [] },
    flashcards: { 1: [['only front']] },
  };
  const { errors, warnings } = validateTranslation(source, broken);
  assert.ok(errors.some((error) => error.includes('variantlar soni')));
  assert.ok(errors.some((error) => error.includes('5-mavzu')));
  assert.ok(errors.some((error) => error.includes('[savol, javob]')));
  assert.ok(warnings.some((warning) => warning.includes('KaTeX')));
  assert.ok(warnings.some((warning) => warning.includes('1991')));
});

test('existing Russian translation of tarix-6 matches its Uzbek source', async () => {
  const { loadTranslation } = await import('../scripts/translate-konspekt.mjs');
  const translated = loadTranslation('tarix-6', 'ru');
  assert.ok(translated, 'tarix-6/ru mavjud');
  assert.deepEqual(validateTranslation(loadSource('tarix-6'), translated).errors, []);
});
