import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = suffix => JSON.parse(readFileSync(new URL(`../src/data/historyPdfNotes${suffix}.json`, import.meta.url), 'utf8'))[5]

test('5-sinf tarixi tarjimalari asl matnga dars, fakt va savollar soni bo‘yicha mos', () => {
  const shape = item => [item.facts.length, item.quickQuestions.length, Object.keys(item.teacherAdvice).sort().join()]
  for (const suffix of ['.ru', '.en']) {
    const translated = load(suffix)
    assert.deepEqual(translated.map(shape), load('').map(shape))
    for (const item of translated) {
      for (const text of [item.title, item.summary, ...item.facts, ...item.quickQuestions, ...Object.values(item.teacherAdvice)]) assert.ok(text.trim())
    }
  }
})
