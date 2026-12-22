import assert from 'node:assert/strict'
import test from 'node:test'
import { byDeadline } from '../src/diary.ts'
import { makePin, checkPin } from '../src/pin.ts'

test('deadlines, completion, priority and subject filters are independent', () => {
  const today = '2026-12-31'
  const task = { subject: 'Алгебра', text: 'Примеры', priority: 'normal', due: today, done: false }
  const tasks = [
    { ...task, id: 1, due: '2027-01-01' },
    { ...task, id: 2, done: true },
    { ...task, id: 3, due: '2026-12-30', done: true },
    { ...task, id: 4, due: '2026-12-30' },
    { ...task, id: 5 },
    { ...task, id: 6, subject: 'Язык', priority: 'high' },
  ]
  const ids = (filter, subject) => byDeadline(tasks, today, filter, subject).map(t => t.id)
  assert.deepEqual(ids('all'), [4, 3, 6, 5, 2, 1])
  assert.deepEqual(ids('today'), [6, 5, 2])
  assert.deepEqual(ids('today', 'Алгебра'), [5, 2])
  assert.deepEqual(ids('overdue'), [4])
  assert.deepEqual(ids('done'), [3, 2])
  assert.deepEqual(tasks.map(t => t.id), [1, 2, 3, 4, 5, 6])
})

test('PIN verification preserves leading zeroes, survives JSON and uses independent salts', async () => {
  const first = await makePin('0123')
  const second = await makePin('0123')
  assert.notEqual(first.salt, second.salt)
  assert.notEqual(first.digest, second.digest)
  assert.equal(await checkPin('0123', JSON.parse(JSON.stringify(first))), true)
  assert.equal(await checkPin('1234', first), false)
  assert.equal(await checkPin('123', first), false)
})
