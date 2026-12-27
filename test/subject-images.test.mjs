import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { subjects } from '../src/data/curriculum.js'

test('landingdagi har faol fanning rasmi va uch tilda izohi bor', () => {
  const ids = subjects.filter(subject => subject.active).map(subject => subject.id)
  assert.ok(ids.length >= 6)
  for (const id of ids) assert.match(readFileSync(new URL(`../src/assets/subjects/${id}.svg`, import.meta.url), 'utf8'), /^<svg /, id)
  for (const lang of ['uz', 'ru', 'en']) {
    const { alt } = JSON.parse(readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url), 'utf8')).landing.subjects
    for (const id of ids) assert.ok(alt[id], `${lang}: ${id}`)
  }
})
