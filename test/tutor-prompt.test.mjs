import assert from 'node:assert/strict'
import test from 'node:test'
import { TUTOR_SYSTEM_PROMPT, WEB_SEARCH_UNAVAILABLE, verifiedExamFacts } from '../server/tutor/prompt.mjs'
import { MOCK_FORMATS } from '../server/content/examFormats.mjs'

test('tutor states only verified exam facts and says "Bilmayman" otherwise', () => {
  const facts = verifiedExamFacts(MOCK_FORMATS)
  assert.match(facts, /Matematika: 45 questions, 150 minutes/)
  assert.match(facts, /Tarix: 45 questions, 90 minutes/)
  assert.match(facts, /Rasch/)
  assert.match(TUTOR_SYSTEM_PROMPT, /VERIFIED EXAM FACTS/)
  assert.match(TUTOR_SYSTEM_PROMPT, /Bilmayman/)
  // Internet bo'lmasa ham joriy faktlarni "o'z bilimidan" to'qimasin.
  assert.doesNotMatch(WEB_SEARCH_UNAVAILABLE, /Answer from your own knowledge/)
  assert.match(WEB_SEARCH_UNAVAILABLE, /Bilmayman/)
})
