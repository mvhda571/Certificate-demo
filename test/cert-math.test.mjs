import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { build, buildVariants, slots, templates, verify } from '../scripts/cert/blueprint.mjs';
import { listMockVariants, mockVariantQuestions, setAdminDecisions } from '../server/content/questionBank.mjs';
import { gradeSession, publicQuestion } from '../server/platform/testSessions.mjs';
import certMath from '../server/content/certMathVariants.json' with { type: 'json' };

test('every template answer matches an independent computation (30 seeds each)', () => {
  for (const slot of slots) templates[slot].forEach((_, i) => {
    for (let seed = 1; seed <= 30; seed += 1) for (const item of build(slot, i, seed).items) {
      assert.ok(item.chk.length, `${slot}/${i} tekshiruvsiz`);
      assert.deepEqual(verify(item), [], `${slot}/${i} #${seed}: ${item.text}`);
    }
  });
});

test('variants follow the official specification: 32 closed, 3 matching (A–F), 10 open; sections and 100 points', () => {
  const expected = { 'Sonlar va amallar': 2, 'Algebraik shakl almashtirishlar': 11, 'Tenglama va tengsizliklar': 8, Funksiyalar: 3, 'Matematik analiz asoslari': 4, Geometriya: 14, 'To‘plam, mulohazalar, kombinatorika va ehtimollik': 3 };
  const texts = new Set();
  for (const { id } of listMockVariants('matematika')) {
    const list = mockVariantQuestions(id);
    assert.deepEqual(list.map((q) => q.number), Array.from({ length: 45 }, (_, i) => i + 1));
    const sections = {}; for (const q of list) sections[q.section] = (sections[q.section] || 0) + 1;
    assert.deepEqual(sections, expected);
    assert.equal(Math.round(list.flatMap((q) => q.weights).reduce((a, b) => a + b, 0) * 10) / 10, 100);
    for (const q of list) {
      const n = q.number;
      if (n <= 35) { assert.equal(q.options.length, n <= 32 ? 4 : 6, q.id); assert.equal(new Set(q.options).size, q.options.length, q.id); assert.ok(q.options[q.answer], q.id); }
      else assert.deepEqual(q.parts.map((p) => p.label), ['a', 'b'], q.id);
      if (n >= 33 && n <= 35) assert.equal(q.stem, list[32].stem);
      const key = [q.stem, q.text, q.image, ...(q.options || [])].join('|'); assert.ok(!texts.has(key), `takror: ${q.id}`); texts.add(key);
      for (const text of [q.stem, q.text, q.explanation, ...(q.options || []), ...(q.parts || []).map((p) => p.text)]) {
        assert.doesNotMatch(String(text ?? ''), /undefined|NaN|\+-|--/, q.id);
        for (const [, tex] of String(text || '').matchAll(/\$([^$]+)\$/g)) assert.doesNotThrow(() => katex.renderToString(tex, { throwOnError: true, strict: 'ignore' }), `${q.id}: ${tex}`);
      }
    }
  }
});

test('the stored file is exactly what the generator builds', () => {
  assert.deepEqual(certMath.variants, JSON.parse(JSON.stringify(buildVariants(certMath.variants.length))));
});

test('grading uses official points and answers never leave the server', () => {
  const list = mockVariantQuestions('1');
  const right = Object.fromEntries(list.map((q, i) => [i, q.type === 'open' ? q.parts.map((p) => p.answer[0]) : q.answer]));
  const full = gradeSession(list, right);
  assert.equal(full.points, 100); assert.equal(full.percent, 100); assert.equal(full.sections.length, 7);
  const onlyA = gradeSession(list, { 35: [list[35].parts[0].answer[0], 'xato'] });
  assert.equal(onlyA.points, 1.5);
  assert.equal(gradeSession(list, {}).points, 0);
  for (const q of list) { const sent = publicQuestion(q, 0); assert.ok(!('answer' in sent) && !('explanation' in sent)); assert.ok((sent.parts || []).every((p) => !('answer' in p))); }
});

test('DTM variants are a separate mock; a rejected question disappears', () => {
  assert.ok(listMockVariants('matematika-dtm').some((v) => v.id === '8001710'));
  assert.deepEqual(mockVariantQuestions('8001710', 'matematika'), []);
  assert.ok(mockVariantQuestions('8001710', 'matematika-dtm').length > 30);
  setAdminDecisions([{ question_id: 'MS-MATH-1-1', status: 'rejected' }]);
  try { assert.equal(mockVariantQuestions('1').length, 44); } finally { setAdminDecisions([]); }
});
