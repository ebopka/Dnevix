import { addDays, asDate, type DayKey } from './calendar'

export function format(key: DayKey, options: Intl.DateTimeFormatOptions) {
  return asDate(key).toLocaleDateString('ru-RU', options)
}

export function capitalize(s: string) {
  return s[0].toUpperCase() + s.slice(1)
}

export function displayDay(date: DayKey, today: DayKey, relative = false) {
  const day = asDate(date)
  let prefix = capitalize(format(date, { weekday: 'long' }))
  if (relative) {
    if (date === today) prefix = 'Сегодня'
    if (date === addDays(today, 1)) prefix = 'Завтра'
    if (date === addDays(today, -1)) prefix = 'Вчера'
  }
  const year = day.getFullYear()
  return `${prefix}, ${format(date, { day: 'numeric', month: 'long' })}${year === asDate(today).getFullYear() ? '' : ' ' + year}`
}

export function weekRange(start: DayKey, end: DayKey) {
  const a = asDate(start)
  const b = asDate(end)
  const date = (key: string) => format(key, { day: 'numeric', month: 'long' })
  const from = a.getMonth() === b.getMonth() ? a.getDate() : date(start)
  const year = a.getFullYear() === b.getFullYear() ? '' : ' ' + a.getFullYear()
  return `${from}${year} – ${date(end)} ${b.getFullYear()}`
}

export function clockTime(date: Date) {
  return [date.getHours(), date.getMinutes()].map(n => String(n).padStart(2, '0')).join(':')
}

export function countLabel(count: number, one: string, few: string, many: string) {
  const n = count % 100
  if (n >= 11 && n <= 14) return many
  if (n % 10 === 1) return one
  return [2, 3, 4].includes(n % 10) ? few : many
}
