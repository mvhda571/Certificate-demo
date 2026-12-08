import assert from 'node:assert/strict'
import test from 'node:test'

test('quota keeps working with a visible memory fallback when Upstash fails', async () => {
  const previousFetch = globalThis.fetch
  const previousUrl = process.env.UPSTASH_REDIS_REST_URL
  const previousToken = process.env.UPSTASH_REDIS_REST_TOKEN
  process.env.UPSTASH_REDIS_REST_URL = 'https://quota-test.invalid'
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token'
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'simulated outage' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  })

  try {
    const { getQuota, reserveQuestion } = await import('../server/tutor/quota.mjs?fallback-test')
    const student = { id: 'quota-fallback-test', kind: 'account', email: 'student@example.com' }
    const initial = await getQuota(student)
    assert.equal(initial.storage, 'memory-fallback')

    const reservation = await reserveQuestion(student)
    assert.equal(reservation.allowed, true)
    assert.equal(reservation.quota.storage, 'memory-fallback')
    assert.equal(reservation.quota.remaining, initial.remaining - 1)

    await reservation.release()
    assert.equal((await getQuota(student)).remaining, initial.remaining)
  } finally {
    globalThis.fetch = previousFetch
    if (previousUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL
    else process.env.UPSTASH_REDIS_REST_URL = previousUrl
    if (previousToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN
    else process.env.UPSTASH_REDIS_REST_TOKEN = previousToken
  }
})
