import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addDays, asDate, createWeek, dateKey, emptySchedule,
  lessonsOn, setLessons, weekDays, weekStart, openWeek, moveLesson, upcomingLessons,
} from '../src/calendar.ts'

const math = {
  id: 'a', subject: 'Алгебра', start: '09:00', end: '09:45',
  room: '21', teacher: 'Иванова', notes: 'Взять тетрадь',
}
const art = { ...math, id: 'b', subject: 'Рисование', start: '08:00', end: '08:45' }

test('browsing future dates before setup leaves the first weekly copy intact', () => {
  const empty = openWeek({}, '2026-03-09', 1)
  assert.deepEqual(empty, {})
  const first = setLessons(empty, '2026-03-02', [math], 1)
  assert.deepEqual(openWeek(first, '2026-03-09', 1)['2026-03-09'], [math])
})

test('moves across weeks retain the target template and avoid identical duplicates', () => {
  const first = setLessons({}, '2026-03-02', [math], 1)
  const moved = moveLesson(first, '2026-03-02', '2026-03-10', math, 1)
  assert.deepEqual(moved['2026-03-02'], [])
  assert.deepEqual(moved['2026-03-09'], [math])
  assert.deepEqual(moved['2026-03-10'], [math])
  const nextMonday = moveLesson(first, '2026-03-02', '2026-03-09', math, 1)
  assert.deepEqual(nextMonday['2026-03-09'], [math])
})

test('upcoming lessons include lessons beyond an empty week and skip past times', () => {
  const future = setLessons({}, '2026-03-18', [math, art], 1)
  const upcoming = upcomingLessons(future, '2026-03-01', '10:02')
  assert.deepEqual(upcoming.map(row => row.lesson), [art, math])
  assert.equal(upcomingLessons(future, '2026-03-18', '09:30')[0].lesson.id, 'a')
  assert.equal(upcomingLessons(future, '2026-03-18', '09:45')[0].date, '2026-03-25')
})

test('calendar dates use local time and validate the actual day of month', () => {
  assert.equal(dateKey(new Date(2026, 0, 1, 0, 1)), '2026-01-01')
  assert.equal(dateKey(new Date(2026, 0, 1, 23, 59)), '2026-01-01')
  assert.equal(addDays('2024-03-01', -1), '2024-02-29')
  assert.throws(() => asDate('2025-02-29'), RangeError)
})

test('dates across DST transitions stay at local noon', () => {
  for (const [before, after] of [
    ['2026-03-07', '2026-03-09'],
    ['2026-10-31', '2026-11-02'],
  ]) {
    assert.equal(addDays(before, 2), after)
    assert.equal(addDays(after, -2), before)
    assert.equal(asDate(after).getHours(), 12)
  }
})

test('weeks cross year boundaries and respect the selected first weekday', () => {
  assert.deepEqual(weekDays('2027-01-03', 1), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
    '2027-01-01', '2027-01-02', '2027-01-03',
  ])
  assert.equal(weekStart('2027-01-03', 0), '2027-01-03')
  assert.equal(weekStart('2027-01-01', 0), '2026-12-27')
  assert.equal(weekStart('2026-12-28', 1), '2026-12-28')
})

test('future previews are sorted, independent and do not write dates', () => {
  const days = setLessons(emptySchedule(), '2026-12-21', [math, art], 1)
  const preview = lessonsOn(days, '2027-01-11')
  assert.deepEqual(preview, [art, math])
  preview[0].notes = 'Изменено'
  assert.deepEqual(lessonsOn(days, '2026-12-21'), [art, math])
  assert.deepEqual(lessonsOn(days, '2026-12-14'), [])
  assert.equal(Object.keys(days).length, 7)
})

test('creating or editing a week freezes all seven dates independently', () => {
  let days = setLessons(emptySchedule(), '2026-12-21', [math], 1)
  days = setLessons(days, '2026-12-22', [art], 1)
  days = createWeek(days, '2026-12-28', 1)
  assert.equal(createWeek(days, '2027-01-01', 1), days)
  assert.notEqual(days['2026-12-28'][0], days['2026-12-21'][0])
  days = setLessons(days, '2026-12-28', [], 1)
  days = setLessons(days, '2026-12-22', [math], 1)
  assert.deepEqual(lessonsOn(days, '2026-12-21'), [math])
  assert.deepEqual(lessonsOn(days, '2026-12-28'), [])
  assert.deepEqual(lessonsOn(days, '2026-12-29'), [art])
  days = setLessons(days, '2027-01-20', [math], 1)
  days = setLessons(days, '2026-12-29', [], 1)
  assert.deepEqual(lessonsOn(days, '2027-01-18'), [])
  assert.deepEqual(lessonsOn(days, '2027-01-19'), [art])
})

test('changing the first weekday retains overlapping dates and fills only gaps', () => {
  let days = setLessons(emptySchedule(), '2026-12-27', [math], 1)
  days = setLessons(days, '2026-12-21', [art], 1)
  days = createWeek(days, '2026-12-27', 0)
  assert.deepEqual(lessonsOn(days, '2026-12-27'), [math])
  assert.deepEqual(lessonsOn(days, '2026-12-28'), [art])
  days = setLessons(days, '2026-12-28', [], 0)
  days = createWeek(days, '2026-12-28', 1)
  assert.deepEqual(lessonsOn(days, '2026-12-28'), [])
  assert.deepEqual(lessonsOn(days, '2027-01-03'), [math])
})
