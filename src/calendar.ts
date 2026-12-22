/** Calendar dates are local YYYY-MM-DD keys, never UTC timestamps. */
export type DayKey = string
export type WeekStart = 1 | 0

export interface Lesson {
  id: string
  subject: string
  start: string
  end: string
  room: string
  teacher: string
  notes: string
}

/** An empty array is a saved day off. An absent date can inherit lessons. */
export type Schedule = Partial<Record<DayKey, Lesson[]>>

export function dateKey(d = new Date()): DayKey {
  const year = String(d.getFullYear()).padStart(4, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function asDate(key: DayKey): Date {
  // Local noon avoids midnight daylight-saving transitions.
  const d = new Date(`${key}T12:00:00`)
  if (Number.isNaN(d.getTime()) || dateKey(d) !== key) {
    throw new RangeError(`Некорректная дата: ${key}`)
  }
  return d
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = asDate(key)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}

export function weekStart(key: DayKey, first: WeekStart): DayKey {
  const offset = (asDate(key).getDay() - first + 7) % 7
  return addDays(key, -offset)
}

export function weekDays(key: DayKey, first: WeekStart): DayKey[] {
  const start = weekStart(key, first)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function emptySchedule(): Schedule {
  return {}
}

function copyLessons(lessons: Lesson[]): Lesson[] {
  return lessons
    .map(lesson => ({ ...lesson }))
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))
}

/** Preview an uncreated day without writing anything to the diary. */
export function lessonsOn(schedule: Schedule, key: DayKey): Lesson[] {
  const saved = schedule[key] ?? schedule[addDays(key, -7)]
  if (saved) return copyLessons(saved)

  // Skipped weeks inherit the latest saved instance of this weekday.
  // Indexing by real dates also preserves lessons when week boundaries change.
  const weekday = asDate(key).getDay()
  let previous: DayKey | undefined
  for (const day of Object.keys(schedule)) {
    if (day >= key || (previous && day <= previous)) continue
    if (asDate(day).getDay() === weekday) previous = day
  }
  return copyLessons((previous && schedule[previous]) || [])
}

export function createWeek(schedule: Schedule, key: DayKey, first: WeekStart): Schedule {
  const missing = weekDays(key, first).filter(day => !schedule[day])
  if (!missing.length) return schedule

  const next = { ...schedule }
  for (const day of missing) next[day] = lessonsOn(schedule, day)
  return next
}

export function setLessons(
  schedule: Schedule,
  key: DayKey,
  lessons: Lesson[],
  first: WeekStart,
): Schedule {
  const week = createWeek(schedule, key, first)
  return { ...week, [key]: copyLessons(lessons) }
}

/** Browsing blank dates before the first lesson must not freeze an empty template. */
export function openWeek(schedule: Schedule, key: DayKey, first: WeekStart): Schedule {
  return Object.values(schedule).some(day => day?.length)
    ? createWeek(schedule, key, first) : schedule
}

export function moveLesson(
  schedule: Schedule, source: DayKey, target: DayKey, lesson: Lesson, first: WeekStart,
): Schedule {
  // Freeze both dates before editing either. An inherited copy has the same ID.
  const snapshot = createWeek(createWeek(schedule, source, first), target, first)
  const remaining = lessonsOn(snapshot, source).filter(item => item.id !== lesson.id)
  const destination = lessonsOn(snapshot, target)
  const duplicate = destination.find(item => item.id === lesson.id)
  const sameSlot = duplicate && duplicate.subject === lesson.subject &&
    duplicate.start === lesson.start && duplicate.end === lesson.end
  const moved = duplicate && !sameSlot ? { ...lesson, id: crypto.randomUUID() } : lesson
  return {
    ...snapshot,
    [source]: remaining,
    [target]: copyLessons([...destination.filter(item => item.id !== moved.id), moved]),
  }
}

export function upcomingLessons(schedule: Schedule, today: DayKey, time: string, limit = 4) {
  const rows: { date: DayKey; lesson: Lesson }[] = []
  const last = addDays(today, 7)
  const days = Array.from({ length: 8 }, (_, i) => addDays(today, i))
  // An empty week can be followed by a separately populated week further ahead.
  const later = Object.keys(schedule).filter(day => day > last && schedule[day]?.length).sort()
  for (const date of [...days, ...later]) {
    for (const lesson of lessonsOn(schedule, date)) {
      if (date === today && lesson.end <= time) continue
      rows.push({ date, lesson })
      if (rows.length >= limit) return rows
    }
  }
  return rows
}
