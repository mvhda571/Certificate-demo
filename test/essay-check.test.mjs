import assert from 'node:assert/strict'
import test from 'node:test'
import { ESSAY_CRITERIA, pointsForErrors, rubricText } from '../server/content/essayRubric.mjs'
import { checkEssay, handleEssayRequest, keepLiteralErrors, ownWords, scoreEssay } from '../server/tutor/essay.mjs'
import { handleTutorRequest } from '../server/tutor/handler.mjs'
import { loadLexicon } from '../server/tutor/knowledge.mjs'
import { setQuotaDatabase, tashkentDay } from '../server/tutor/quota.mjs'
import { ESSAY_FACTS, isEssayTopic } from '../server/tutor/prompt.mjs'
import { countWords } from '../src/utils/essay.js'
import { fakeUsageSql } from './fixtures/fakeUsageSql.mjs'

const TASK = 'Ayrim ota-onalar maktabda telefonni butunlay taqiqlash kerak deb hisoblaydi. Boshqalar esa unga qarshi. Siz qanday fikrdasiz?'
const ESSAY = `Bugun telefon hammon bahsga sabab.\n\n${'Menimcha telefon foydali vosita. '.repeat(30)}\n\nXulosa shuki, me’yor kerak.`
const level = (points) => ({ points, comment: 'izoh' })
const LEVELS = { c1: level('2'), c2: level('1.5'), c3: level('1'), c4: level('2'), c11: level('0.5') }
const reply = (content, status = 200) => new Response(JSON.stringify(status === 200 ? { choices: [{ message: { content: JSON.stringify(content) } }] } : { error: 'x' }), { status })

async function withGroq(replies, run) {
  const original = { fetch: globalThis.fetch, key: process.env.GROQ_API_KEY }
  const calls = []
  process.env.GROQ_API_KEY = 'test'
  globalThis.fetch = async (_, init) => { calls.push(JSON.parse(init.body)); const next = replies.shift(); if (!next) throw new Error('ortiqcha so‘rov'); return next }
  try { return await run(calls) } finally {
    globalThis.fetch = original.fetch
    if (original.key === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = original.key
  }
}

test('official table: 12 criteria, 24 points, error counts map to points', () => {
  assert.deepEqual(ESSAY_CRITERIA.map((item) => item.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  assert.ok(ESSAY_CRITERIA.every((item) => Boolean(item.kind) !== Boolean(item.levels) && (!item.levels || item.levels.length === 5)))
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 20].map(pointsForErrors), [2, 1.5, 1.5, 1, 1, 0.5, 0.5, 0, 0])
  assert.equal(scoreEssay(Object.fromEntries([1, 2, 3, 4, 11].map((id) => [`c${id}`, level('2')])), [], true).points, 24)
  assert.equal(rubricText().split('\n').length, 12)
})

test('invented quotes, no-op fixes and duplicates never reach the student', () => {
  const essay = 'Menimcha bu to‘g‘ri emas, hammon keldi.'
  const error = (kind, quote, fix) => ({ kind, quote, fix, why: 'q' })
  const kept = keepLiteralErrors([
    error('spelling', 'hammon', 'hamon'), error('spelling', 'Hammon', 'hamon'),
    error('spelling', 'yo‘q so‘z', 'x'), error('spelling', "to'g'ri", 'toʻgʻri'),
    error('spelling', 'kel', 'kell'), error('punctuation', 'Menimcha', 'Menimcha,'), error('punctuation', 'keldi', 'keldi'),
    error('unknown', 'keldi', 'ketdi'), null,
  ], essay)
  assert.deepEqual(kept.map((item) => item.quote), ['hammon', 'Menimcha'])
  // Darslikda ko'p uchraydigan to'g'ri so'z "xato" deyilsa, rad etiladi.
  assert.equal(keepLiteralErrors([error('spelling', 'keldi', 'kelddi')], essay, new Map([['keldi', 9]])).length, 0)
  assert.equal(keepLiteralErrors([error('spelling', 'hammon', 'hamon')], essay, new Map([['hamon', 9]])).length, 1)
})

test('lexicon is built from the Uzbek notes', async () => {
  const words = await loadLexicon()
  assert.ok(words.get('uchun') > 100 && words.get('kitob') > 5)
  assert.equal(words.get('hammon'), undefined)
})

test('server counts only confirmed errors and computes the total itself', async () => {
  const errors = [{ kind: 'spelling', quote: 'hammon', fix: 'hamon', why: 'bitta m' }, { kind: 'punctuation', quote: 'Menimcha', fix: 'Menimcha,', why: 'kirish so‘z' }, { kind: 'word', quote: 'foydali vosita', fix: 'qulay vosita', why: 'did' }]
  await withGroq([reply({ onTopic: true, levels: LEVELS, errors, tips: ['a', 'b', 'c', 'd'] }), reply({ onTopic: true, verdicts: [{ n: 1, real: true }, { n: 2, real: true }, { n: 3, real: false }] })], async (calls) => {
    const check = await checkEssay({ task: TASK, essay: ESSAY }, { lexicon: new Map() })
    assert.equal(calls.length, 2)
    assert.equal(calls[0].response_format.json_schema.strict, true)
    assert.deepEqual(check.errors.map((item) => item.kind), ['spelling', 'punctuation'])
    // 7 (darajalar) + 5 ta xatosiz mezon × 2 + imlo 1,5 + tinish 1,5
    assert.equal(check.points, 20)
    assert.equal(check.points, check.criteria.reduce((sum, item) => sum + item.points, 0))
    assert.equal(check.tips.length, 3)
  })
})

test('off-topic needs both checks; broken levels are an error, not a score', async () => {
  const first = { onTopic: false, levels: LEVELS, errors: [], tips: [] }
  await withGroq([reply(first), reply({ onTopic: false, verdicts: [] })], async () => {
    const check = await checkEssay({ task: TASK, essay: ESSAY }, { lexicon: new Map() })
    assert.deepEqual([check.status, check.points], ['offTopic', 2])
  })
  await withGroq([reply(first), reply({ onTopic: true, verdicts: [] })], async () => {
    assert.equal((await checkEssay({ task: TASK, essay: ESSAY }, { lexicon: new Map() })).status, 'checked')
  })
  await withGroq([reply({ onTopic: true, levels: { ...LEVELS, c1: level('3') }, errors: [], tips: [] })], async () => {
    await assert.rejects(checkEssay({ task: TASK, essay: ESSAY }, { lexicon: new Map() }), /ai_failed/)
  })
})

test('busy model: strict-schema failure is retried, verification falls back to the second model', async () => {
  const errors = [{ kind: 'spelling', quote: 'hammon', fix: 'hamon', why: '' }]
  await withGroq([reply(null, 400), reply({ onTopic: true, levels: LEVELS, errors, tips: [] }), reply(null, 429), reply({ onTopic: true, verdicts: [{ n: 1, real: true }] })], async (calls) => {
    assert.equal((await checkEssay({ task: TASK, essay: ESSAY }, { lexicon: new Map() })).errors.length, 1)
    assert.equal(calls[1].response_format.type, 'json_object')
    assert.notEqual(calls[3].model, calls[2].model)
  })
})

const request = (body = { sessionId: 's1' }) => new Request('http://localhost/api/tests/essay', { method: 'POST', headers: { origin: 'http://localhost', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
function sessionSql(essay) {
  const row = { result: { details: [{ type: 'essay', text: TASK, selected: essay }] }, essay_check: null }
  return Object.assign(async (strings, ...values) => {
    const text = strings.join('?').trim()
    if (text.startsWith('SELECT result, essay_check')) return values[0] === 's1' && values[1] === 'owner' ? [row] : []
    if (text.startsWith('UPDATE app_test_sessions SET essay_check')) row.essay_check = JSON.parse(values[0])
    return []
  }, { row })
}

test('endpoint: owner only, short and copied essays skip the AI, result is saved, failures are not charged', async () => {
  const usage = fakeUsageSql()
  setQuotaDatabase(() => usage)
  const student = { id: 'u:owner' }
  const call = async (sql, who = student, body) => { const response = await handleEssayRequest(request(body), { student: who, sql, lexicon: new Map() }); return [response.status, await response.json()] }
  assert.equal((await handleEssayRequest(new Request('http://localhost/api/tests/essay', { method: 'POST' }))).status, 403)
  await withGroq([], async () => {
    assert.equal((await call(sessionSql(ESSAY), { id: 'u:other' }))[0], 404)
    assert.equal((await call(sessionSql(ESSAY), student, { sessionId: 5 }))[0], 400)
    assert.equal((await call(sessionSql('')))[1].points, 0)
    assert.deepEqual((await call(sessionSql('Qisqa esse.')))[1], { status: 'short', points: 2, max: 24, words: 2 })
    assert.equal((await call(sessionSql(`${TASK} `.repeat(8))))[1].status, 'copied')
  })
  const key = `u:owner|${tashkentDay()}|essay`
  assert.equal(usage.rows.get(key), undefined)
  await withGroq([reply(null, 429)], async () => assert.deepEqual(await call(sessionSql(ESSAY)), [429, { error: 'ai_busy' }]))
  assert.equal(usage.rows.get(key), 0)
  const good = () => reply({ onTopic: true, levels: LEVELS, errors: [], tips: [] })
  const sql = sessionSql(ESSAY)
  await withGroq([good()], async () => {
    const [status, check] = await call(sql)
    assert.equal(status, 200)
    assert.deepEqual((await call(sql))[1], check) // ikkinchi bosishda AI chaqirilmaydi
  })
  await withGroq([good()], async () => {
    assert.equal((await call(sessionSql(ESSAY)))[0], 200)
    assert.deepEqual(await call(sessionSql(ESSAY)), [429, { error: 'essay_limit' }])
  })
})

test('word counting', () => {
  assert.equal(countWords(' Bir — ikki,\n uch . '), 3)
  assert.equal(ownWords(`${TASK} Mening fikrim boshqacha.`, TASK), 6)
})

test('tutor gets the official rubric only in essay conversations', async () => {
  assert.ok(isEssayTopic(['Essening mezonlari qanday?']) && isEssayTopic(['Как оценивается эссе?']) && isEssayTopic(['essemni tekshir']))
  assert.ok(!isEssayTopic(['essential words']) && !isEssayTopic(['IELTS essay']) && !isEssayTopic(['essay'], 'ielts'))
  assert.match(ESSAY_FACTS, /12 criteria/)
  assert.match(ESSAY_FACTS, /24 points in total/)
  setQuotaDatabase(() => fakeUsageSql())
  const ask = (content) => withGroq([new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n')], async (calls) => {
    const response = await handleTutorRequest(new Request('http://localhost/api/tutor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content }], webSearch: false }) }), { student: { id: `t:${Math.random()}` } })
    await response.text()
    return calls[0].messages.map((message) => message.content).join('\n')
  })
  assert.ok((await ask('Esse necha ball?')).includes(ESSAY_FACTS))
  const long = await ask(`Essemni tekshirib ber: ${ESSAY}`)
  assert.ok(long.includes(ESSAY_FACTS) && !long.includes('PLATFORM NOTES (konspekt) for'))
  assert.ok(!(await ask('2+2 nechchi?')).includes(ESSAY_FACTS))
})
