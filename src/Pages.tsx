import type { ReactNode } from 'react'
import {
  CalendarDays, Check, CheckCheck, ChevronLeft, ChevronRight, CircleDashed,
  ClipboardCheck, Clock3, Flag, MapPin, Plus, UserRound,
} from 'lucide-react'
import { addDays, lessonsOn, upcomingLessons, weekDays, weekStart, type Lesson } from './calendar'
import { byDeadline, filters, priorities, type Filter, type Profile, type Task } from './diary'
import { capitalize, countLabel, displayDay, format, weekRange } from './format'
import type { Editor } from './Editors'

interface PageProps {
  profile: Profile
  today: string
  time: string
  edit: (e: Editor) => void
  toggleTask: (t: Task) => void
}

function Empty({ icon, title, text, children }: {
  icon: ReactNode
  title: string
  text: string
  children?: ReactNode
}) {
  return <div className="empty">
    <div className="empty-icon">{icon}</div>
    <h3>{title}</h3><p>{text}</p>{children}
  </div>
}

function LessonRow({ lesson, date, active, edit }: {
  lesson: Lesson
  date: string
  active: boolean
  edit: PageProps['edit']
}) {
  return <button className="entry lesson" onClick={() => edit({ type: 'lesson', item: lesson, date })}>
    <span className="time"><strong>{lesson.start}</strong><span>{lesson.end}</span></span>
    <span className="entry-info">
      <span className="entry-title">{lesson.subject}</span>
      {(lesson.room || lesson.teacher) && <span className="info-line">
        {lesson.room && <span><MapPin size={14} />{lesson.room}</span>}
        {lesson.teacher && <span><UserRound size={14} />{lesson.teacher}</span>}
      </span>}
      {lesson.notes && <span className="entry-text">{lesson.notes}</span>}
      {active && <span className="now">Идёт сейчас</span>}
    </span>
    <ChevronRight className="trailing" size={17} />
  </button>
}

function TaskRow({ task, today, edit, toggleTask }: {
  task: Task
  today: string
  edit: PageProps['edit']
  toggleTask: PageProps['toggleTask']
}) {
  return <div className={`entry task ${task.done ? 'done' : ''}`}>
    <button role="checkbox" aria-checked={task.done} className="task-tick" onClick={() => toggleTask(task)}
      aria-label={`${task.subject} — ${task.text}`}>
      <span>{task.done && <Check size={16} strokeWidth={3} />}</span>
    </button>
    <button className="task-open" onClick={() => edit({ type: 'task', item: task, date: task.due })}>
      <span className="entry-info">
        <span className="entry-title">{task.subject}</span>
        <span className="entry-text">{task.text}</span>
        <span className="info-line">
          {!task.done && <span className={`priority ${task.priority}`}>
            <Flag size={13} />{priorities[task.priority]}
          </span>}
          {!task.done && task.due < today && <span className="late"><Clock3 size={13} />Просрочено</span>}
          {task.done && <span className="completed"><CheckCheck size={16} />Выполнено</span>}
        </span>
      </span>
      <ChevronRight className="trailing" size={17} />
    </button>
  </div>
}

function groupByDate<T>(items: T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const date = key(item)
    if (!groups.has(date)) groups.set(date, [])
    groups.get(date)!.push(item)
  }
  return [...groups]
}

interface HomeProps extends PageProps {
  openSchedule: () => void
  openTasks: (filter: Filter) => void
}

export function Home({ profile, today, time, edit, toggleTask, openSchedule, openTasks }: HomeProps) {
  const { tasks, schedule } = profile
  const complete = tasks.filter(t => t.done).length
  const progress = tasks.length ? Math.round(complete * 100 / tasks.length) : 0
  const overdue = byDeadline(tasks, today, 'overdue').length
  const dueToday = byDeadline(tasks, today, 'today')
  const upcoming = byDeadline(tasks, today).filter(t => t.due > today && !t.done)
  const visible = [...dueToday, ...upcoming.slice(0, Math.max(0, 4 - dueToday.length))]
  const nextLessons = upcomingLessons(schedule, today, time)
  return <>
    <section className="summary glass">
      <div className="progress">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs><linearGradient id="arc" x2="1" y2="1"><stop stopColor="#8254fa" /><stop offset="1" stopColor="#3188ff" /></linearGradient></defs>
          <circle cx="50" cy="50" r="44" stroke="var(--line)" />
          <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray={`${progress} 100`} stroke="url(#arc)" opacity={progress ? 1 : 0} />
        </svg>
        <span key={progress}>{progress}%</span>
      </div>
      <div className="stats">
        <h2>Прогресс заданий</h2>
        <p>Выполнено {complete} из {tasks.length}</p>
        {!!overdue && <button className="late" onClick={() => openTasks('overdue')}>Просрочено {overdue} <ChevronRight size={14} /></button>}
      </div>
      <div className="quick">
        <button className="btn secondary" onClick={() => edit({ type: 'lesson', date: today })}><Plus size={19} />Добавить урок</button>
        <button className="btn primary" onClick={() => edit({ type: 'task', date: today })}><Plus size={19} />Добавить задание</button>
      </div>
    </section>
    <div className="home-grid">
      <section className="panel glass">
        <header className="panel-title"><h2>Ближайшие уроки</h2>
          <button className="text-btn" aria-label="Открыть расписание" onClick={openSchedule}>Расписание<ChevronRight size={16} /></button>
        </header>
        {nextLessons.length ? groupByDate(nextLessons, row => row.date).map(([date, rows]) =>
          <div className="day-group" key={date}>
            <h3>{displayDay(date, today, true)}</h3>
            {rows.map(({ lesson }) => <LessonRow key={lesson.id} lesson={lesson} date={date}
              active={date === today && lesson.start <= time} edit={edit} />)}
          </div>)
          : <Empty icon={<CalendarDays />} title="Впереди нет уроков"
              text="Следующий урок появится здесь, когда вы добавите его в расписание." />}
      </section>
      <section className="panel glass">
        <header className="panel-title"><h2>Домашние задания</h2>
          <button className="text-btn" onClick={() => openTasks('all')}>Все<ChevronRight size={16} /></button>
        </header>
        {visible.length ? groupByDate(visible, row => row.due).map(([date, rows]) =>
          <div className="day-group" key={date}>
            <h3>{displayDay(date, today, true)}</h3>
            {rows.map(task => <TaskRow key={task.id} {...{ task, today, edit, toggleTask }} />)}
          </div>)
          : <Empty icon={<ClipboardCheck />} title="На сегодня заданий нет"
              text={overdue ? 'Остались задания с прошедшим сроком.' : 'Ближайшие задания появятся здесь.'} />}
      </section>
    </div>
  </>
}

interface TimetableProps extends PageProps {
  selected: string
  selectDay: (date: string) => void
}

export function Timetable({ profile, selected, selectDay, today, time, edit }: TimetableProps) {
  const { firstDay, schedule } = profile
  const days = weekDays(selected, firstDay)
  const current = weekStart(today, firstDay) === days[0]
  const list = lessonsOn(schedule, selected)
  return <>
    <section className="week glass" aria-label="Выбор дня">
      <header className="week-header">
        <h2 key={days[0]} aria-live="polite">{weekRange(days[0], days[6])}</h2>
        <div className="week-controls">
          <button className="icon-btn" aria-label="Предыдущая неделя" onClick={() => selectDay(addDays(selected, -7))}><ChevronLeft size={21} /></button>
          <button className="text-btn" onClick={() => selectDay(today)} aria-label="Текущая неделя">Сегодня</button>
          <button className="icon-btn" aria-label="Следующая неделя" onClick={() => selectDay(addDays(selected, 7))}><ChevronRight size={21} /></button>
        </div>
      </header>
      <div className="week-grid" key={days[0]}>
        {days.map(day => {
          const count = lessonsOn(schedule, day).length
          const info = count ? `${count} ${countLabel(count, 'урок', 'урока', 'уроков')}` : 'Нет уроков'
          return <button key={day} onClick={() => selectDay(day)} aria-current={day === today ? 'date' : undefined}
            aria-pressed={selected === day} aria-label={`${displayDay(day, today)}, ${info}`}>
            <span>{capitalize(format(day, { weekday: 'short' }))}</span>
            <strong>{format(day, { day: 'numeric' })}</strong>
            <span className="day-info">{info}</span>
            <span className={count ? 'day-dot filled' : 'day-dot'} />
          </button>
        })}
      </div>
    </section>
    <section className="panel glass lesson-list" key={selected}>
      <header className="panel-title">
        <h2>{displayDay(selected, today)}</h2>
        {current && selected === today && <span className="today-tag">Сегодня</span>}
      </header>
      {list.length ? list.map(lesson =>
        <LessonRow key={lesson.id} lesson={lesson} date={selected}
          active={selected === today && lesson.start <= time && time < lesson.end} edit={edit} />)
        : <Empty icon={<CalendarDays />} title="На этот день уроков нет"
            text="При переходе на следующую неделю расписание скопируется автоматически.">
            <button className="text-btn" onClick={() => edit({ type: 'lesson', date: selected })}><Plus size={18} />Добавить первый урок</button>
          </Empty>}
    </section>
  </>
}

interface HomeworkProps extends PageProps {
  filter: Filter
  setFilter: (f: Filter) => void
  subject: string
  setSubject: (s: string) => void
  subjects: string[]
}

export function Homework({ profile, today, edit, toggleTask, filter, setFilter, subject, setSubject, subjects }: HomeworkProps) {
  const tasks = byDeadline(profile.tasks, today, filter, subject)
  const titles = { all: 'Заданий пока нет', today: 'На сегодня заданий нет', overdue: 'Просроченных заданий нет', done: 'Выполненных заданий пока нет' }
  return <>
    <div className="filters glass">
      <div className="segments" role="group" aria-label="Фильтр заданий">
        {(Object.keys(filters) as Filter[]).map(id =>
          <button key={id} aria-pressed={id === filter} onClick={() => setFilter(id)}>{filters[id]}</button>)}
      </div>
      <select className="subject-select" aria-label="Фильтр по предмету" value={subject} onChange={e => setSubject(e.target.value)}>
        <option value="">Все предметы</option>
        {subjects.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </div>
    {tasks.length ? groupByDate(tasks, t => t.due).map(([date, list]) =>
      <section key={date} className="panel glass task-list">
        <header className="panel-title">
          <h2>{displayDay(date, today, true)}</h2>
          <span className="today-tag">{list.length}</span>
        </header>
        {list.map(task => <TaskRow key={task.id} {...{ task, today, edit, toggleTask }} />)}
      </section>) : <section className="panel glass">
        <Empty icon={<CircleDashed />} title={titles[filter]}
          text={filter === 'all' && !subject ? 'Добавьте задание и выберите срок выполнения.' : 'Попробуйте выбрать другой фильтр.'}>
          {filter !== 'all' || subject ? <button className="text-btn" onClick={() => { setSubject(''); setFilter('all') }}>Сбросить фильтры</button>
            : <button className="text-btn" onClick={() => edit({ type: 'task', date: today })}><Plus size={18} />Добавить первое задание</button>}
        </Empty>
      </section>}
  </>
}
