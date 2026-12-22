import { useEffect, useState, type CSSProperties } from 'react'
import {
  CalendarDays, House, ListChecks, LockKeyhole, Plus, Settings2,
} from 'lucide-react'
import { dateKey, lessonsOn, moveLesson, openWeek, setLessons, type DayKey, type Lesson } from './calendar'
import type { Filter, MotionPreferences, Profile, Task, Theme, Update } from './diary'
import { capitalize, clockTime, displayDay } from './format'
import { EditorDialog, type Editor } from './Editors'
import { Brand, ThemeButton } from './ui'
import { Settings } from './Settings'
import { Home, Timetable, Homework } from './Pages'
import './dashboard.css'

const nav = [
  { id: 'home', name: 'Главная', Icon: House },
  { id: 'schedule', name: 'Расписание', Icon: CalendarDays },
  { id: 'tasks', name: 'Задания', Icon: ListChecks },
  { id: 'settings', name: 'Настройки', Icon: Settings2 },
] as const

type Page = typeof nav[number]['id']
interface Props {
  profile: Profile
  update: Update
  theme: Theme
  motion: MotionPreferences
  toggle: () => void
  lock: () => void
  reset: () => void
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    function refresh() { setNow(new Date()) }
    const timer = window.setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return { today: dateKey(now), time: clockTime(now) }
}

export function Dashboard({ profile, update, theme, toggle, lock, reset, motion }: Props) {
  const { today, time } = useClock()
  const [page, setPage] = useState<Page>('home')
  const [selected, setSelected] = useState(today)
  const [filter, setFilter] = useState<Filter>('all')
  const [subject, setSubject] = useState('')
  const [editor, setEditor] = useState<Editor>()
  const { tasks, schedule, firstDay, name } = profile

  function selectDay(day: DayKey) {
    const next = openWeek(schedule, day, firstDay)
    if (next !== schedule) update({ schedule: next })
    setSelected(day)
  }
  function navigate(target: Page, taskFilter: Filter = 'all') {
    if (target === 'schedule') selectDay(today)
    if (target === 'tasks') {
      setFilter(taskFilter)
      setSubject('')
    }
    setPage(target)
    window.scrollTo(0, 0)
  }
  function saveLesson(lesson: Lesson, date: DayKey) {
    if (editor?.type !== 'lesson') return false
    const list = lessonsOn(schedule, date).filter(l => l.id !== lesson.id)
    const next = editor.item && editor.date !== date
      ? moveLesson(schedule, editor.date, date, lesson, firstDay)
      : setLessons(schedule, date, [...list, lesson], firstDay)
    if (!update({ schedule: next }, editor.item ? 'Урок изменён' : 'Урок добавлен')) return false
    setSelected(date)
    setEditor(undefined)
    return true
  }
  function saveTask(task: Task) {
    const next = editor?.item ? tasks.map(t => t.id === task.id ? task : t) : [...tasks, task]
    if (!update({ tasks: next }, editor?.item ? 'Задание изменено' : 'Задание добавлено')) return false
    if (page === 'tasks') {
      setFilter('all')
      setSubject('')
    }
    setEditor(undefined)
    return true
  }
  function remove() {
    if (!editor?.item) return
    const id = editor.item.id
    if (editor.type === 'lesson') {
      const list = lessonsOn(schedule, editor.date).filter(l => l.id !== id)
      if (!update({ schedule: setLessons(schedule, editor.date, list, firstDay) }, 'Урок удалён')) return
    } else {
      const next = tasks.filter(t => t.id !== id)
      if (!update({ tasks: next }, 'Задание удалено')) return
      if (!next.some(t => t.subject === subject)) setSubject('')
    }
    setEditor(undefined)
  }
  function toggleTask(task: Task) {
    update({ tasks: tasks.map(t => t.id === task.id ? { ...t, done: !t.done } : t) },
      task.done ? 'Задание возвращено в работу' : 'Задание выполнено')
  }

  const title = {
    home: `Привет, ${name}!`, schedule: 'Расписание', tasks: 'Домашние задания', settings: 'Настройки',
  }[page]
  const common = { today, time, profile, edit: setEditor, toggleTask }
  const subjectNames = tasks.map(t => t.subject)
  return <div className="dashboard">
    <aside className="sidebar glass">
      <Brand />
      <nav aria-label="Разделы дневника"
        style={{ '--nav-index': nav.findIndex(item => item.id === page) } as CSSProperties}>
        {nav.map(({ id, name, Icon }) =>
          <button key={id} onClick={() => navigate(id)} aria-current={page === id ? 'page' : undefined}>
            <Icon size={22} strokeWidth={1.85} />{name}
          </button>)}
      </nav>
      <div className="user-box">
        <button className="user-link" onClick={() => navigate('settings')}>
          <span className="avatar">{capitalize(name)[0]}</span>
          <span>{name}</span>
        </button>
        <button className="icon-btn" title="Заблокировать" aria-label="Заблокировать" onClick={lock}><LockKeyhole size={18} /></button>
      </div>
    </aside>
    <main className="workspace">
      <header className="page-header">
        <div key={page}>
          {page === 'home' && <p>{displayDay(today, today)}</p>}
          <h1>{title}</h1>
        </div>
        <div className="header-tools">
          {(page === 'schedule' || page === 'tasks') &&
            <button className="btn primary" aria-label={page === 'schedule' ? 'Добавить урок' : 'Добавить задание'}
              onClick={() => setEditor(page === 'schedule' ? { type: 'lesson', date: selected } : { type: 'task', date: today })}>
              <Plus size={21} /><span>Добавить {page === 'schedule' ? 'урок' : 'задание'}</span>
            </button>}
          <ThemeButton theme={theme} toggle={toggle} />
        </div>
      </header>
      <div className="page" key={page}>
        {page === 'home' && <Home {...common} openSchedule={() => navigate('schedule')}
          openTasks={filter => navigate('tasks', filter)} />}
        {page === 'schedule' && <Timetable {...common} selected={selected} selectDay={selectDay} />}
        {page === 'tasks' && <Homework {...common} filter={filter} setFilter={setFilter}
          subject={subject} setSubject={setSubject} subjects={[...new Set(subjectNames)].sort()} />}
        {page === 'settings' && <Settings {...{ profile, update, theme, toggle, lock, reset, motion }} />}
      </div>
    </main>
    {editor && <EditorDialog editor={editor} close={() => setEditor(undefined)} remove={remove}
      saveLesson={saveLesson} saveTask={saveTask}
      subjects={[...new Set([...subjectNames, ...Object.values(schedule).flatMap(day => day?.map(l => l.subject) ?? [])])].sort()} />}
  </div>
}
