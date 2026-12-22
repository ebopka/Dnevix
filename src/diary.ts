import type { DayKey, Schedule, WeekStart } from './calendar'
import type { PinRecord } from './pin'

export type Theme = 'light' | 'dark'
export type Priority = 'low' | 'normal' | 'high'

export interface Task {
  id: string
  subject: string
  text: string
  due: DayKey
  priority: Priority
  done: boolean
}

export interface Profile {
  name: string
  pin: PinRecord
  firstDay: WeekStart
  schedule: Schedule
  tasks: Task[]
}

export interface Snapshot {
  version: 1
  theme: Theme
  haptics?: boolean
  intro?: boolean
  profile: Profile | null
}

export interface MotionPreferences {
  haptics: boolean
  intro: boolean
  toggleMotion: (key: 'haptics' | 'intro') => void
}

export const fresh = (): Snapshot => ({ version: 1, theme: 'light', profile: null })

export interface Repository {
  read(): Snapshot
  write(data: Snapshot): void
  clear(): void
  subscribe(listener: () => void): () => void
}

const key = 'dnevix.diary'

export const localDiary: Repository = {
  read() {
    const raw = localStorage.getItem(key)
    if (!raw) return fresh()
    const data = JSON.parse(raw)
    const p = data?.profile
    if (data?.version !== 1 || !['light', 'dark'].includes(data.theme) ||
        (p !== null && (!p?.name || !p.pin?.digest || !p.schedule || !Array.isArray(p.tasks)))) {
      throw new Error('Неподдерживаемый формат данных')
    }
    return data
  },
  write(data) {
    localStorage.setItem(key, JSON.stringify(data))
  },
  clear() {
    localStorage.removeItem(key)
  },
  subscribe(listener) {
    function handleChange(event: StorageEvent) {
      if (event.key === key || event.key === null) listener()
    }
    window.addEventListener('storage', handleChange)
    return () => window.removeEventListener('storage', handleChange)
  },
}

export type Update = (changes: Partial<Profile>, message?: string) => boolean

export const priorities = { high: 'Высокий', normal: 'Обычный', low: 'Низкий' }
export const filters = {
  all: 'Все', today: 'Сегодня', overdue: 'Просроченные', done: 'Выполненные',
}
export type Filter = keyof typeof filters

export function byDeadline(tasks: Task[], today: DayKey, filter: Filter = 'all', subject = '') {
  const order = { high: 0, normal: 1, low: 2 }
  return tasks.filter(task => {
    if (subject && task.subject !== subject) return false
    switch (filter) {
      case 'today': return task.due === today
      case 'overdue': return !task.done && task.due < today
      case 'done': return task.done
      case 'all': return true
    }
  }).sort((a, b) => a.due.localeCompare(b.due) ||
    Number(a.done) - Number(b.done) || order[a.priority] - order[b.priority])
}
