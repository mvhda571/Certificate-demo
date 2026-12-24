import assert from 'node:assert/strict'
import test from 'node:test'
import { setQuotaDatabase, getQuota, reserveQuestion, getAccountQuotas, tashkentDay } from '../server/tutor/quota.mjs'
import { fakeUsageSql } from './fixtures/fakeUsageSql.mjs'

test('tutor daily limit is stored in the database and shared by every server instance', async () => {
  const previous = process.env.TUTOR_DAILY_LIMIT
  process.env.TUTOR_DAILY_LIMIT = '2'
  const sql = fakeUsageSql()
  setQuotaDatabase(() => sql)
  try {
    const student = { id: 'u:quota-db-test', kind: 'account', email: 's@example.com' }
    assert.equal((await getQuota(student)).remaining, 2)
    const first = await reserveQuestion(student)
    assert.equal(first.allowed, true)
    assert.equal(first.quota.remaining, 1)
    assert.equal(sql.rows.get(`u:quota-db-test|${tashkentDay()}|tutor`), 1)
    assert.equal((await reserveQuestion(student)).allowed, true)
    const blocked = await reserveQuestion(student)
    assert.equal(blocked.allowed, false)
    assert.equal(blocked.quota.remaining, 0)
    assert.equal('storage' in blocked.quota, false)
    await first.release()
    await first.release()
    assert.equal((await getQuota(student)).remaining, 1)
    const [row] = await getAccountQuotas([{ id: 'quota-db-test', email: 's@example.com' }])
    assert.deepEqual([row.available, row.used, row.remaining], [true, 1, 1])
  } finally {
    if (previous === undefined) delete process.env.TUTOR_DAILY_LIMIT
    else process.env.TUTOR_DAILY_LIMIT = previous
  }
})

test('quota fails closed when the database is unavailable', async () => {
  setQuotaDatabase(() => { throw new Error('db down') })
  await assert.rejects(reserveQuestion({ id: 'u:x', kind: 'account', email: 'x@example.com' }))
  const [row] = await getAccountQuotas([{ id: 'x', email: 'x@example.com' }])
  assert.equal(row.available, false)
})
