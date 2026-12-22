import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import type { DayKey, Lesson } from './calendar'
import { priorities, type Task } from './diary'
import { Confirm, Dialog } from './ui'
import './forms.css'

export type Editor =
  | { type: 'lesson'; date: DayKey; item?: Lesson }
  | { type: 'task'; date: DayKey; item?: Task }

interface EditorProps {
  editor: Editor
  subjects: string[]
  close: () => void
  saveLesson: (lesson: Lesson, date: DayKey) => boolean
  saveTask: (task: Task) => boolean
  remove: () => void
}

function Subject({ value, subjects }: { value?: string; subjects: string[] }) {
  return <label>Предмет
    <input name="subject" required maxLength={80} placeholder="Например, математика" defaultValue={value}
      data-focus autoComplete="off" list="subjects" />
    <datalist id="subjects">{subjects.map(s => <option key={s} value={s} />)}</datalist>
  </label>
}

export function EditorDialog({ editor, subjects, close, saveLesson, saveTask, remove }: EditorProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const lesson = editor.type === 'lesson'
  const item = editor.item
  const title = item ? (lesson ? 'Изменить урок' : 'Изменить задание')
    : (lesson ? 'Добавить урок' : 'Добавить задание')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (key: string) => String(fields.get(key) ?? '').trim()
    const subject = value('subject')
    const date = value('date')
    if (!subject) return setError('Введите название предмета')
    const id = item?.id ?? crypto.randomUUID()
    let saved: boolean
    if (lesson) {
      const start = value('start')
      const end = value('end')
      if (start >= end) return setError('Окончание урока должно быть позже начала')
      saved = saveLesson({
        id, subject, start, end, teacher: value('teacher'), room: value('room'), notes: value('notes'),
      }, date)
    } else {
      const text = value('text')
      if (!text) return setError('Введите текст задания')
      saved = saveTask({
        id, subject, text, due: date, priority: value('priority') as Task['priority'], done: fields.has('done'),
      })
    }
    if (!saved) setError('Не удалось сохранить. Проверьте место в браузере.')
  }

  return <>
    <Dialog title={title} close={close}>
      <form className="edit-form" onSubmit={submit} onChange={() => setError('')}>
        <Subject value={item?.subject} subjects={subjects} />
        {editor.type === 'lesson' ? <>
          <label>Дата урока<input type="date" required name="date" min="0001-01-01" max="9999-12-31" defaultValue={editor.date} /></label>
          <div className="two-fields">
            <label>Начало<input type="time" name="start" defaultValue={editor.item?.start ?? '09:00'} required /></label>
            <label>Окончание<input type="time" name="end" defaultValue={editor.item?.end ?? '09:45'} required /></label>
          </div>
          <div className="two-fields room-fields">
            <label>Кабинет<input name="room" maxLength={30} defaultValue={editor.item?.room} placeholder="205" /></label>
            <label>Преподаватель<input name="teacher" maxLength={100} defaultValue={editor.item?.teacher} placeholder="Фамилия И. О." /></label>
          </div>
          <label>Заметки<textarea name="notes" maxLength={2000} rows={3} defaultValue={editor.item?.notes} placeholder="Что взять на урок?" /></label>
        </> : <>
          <label>Текст задания<textarea required name="text" maxLength={4000} rows={4} defaultValue={editor.item?.text} placeholder="Что нужно сделать?" /></label>
          <div className="two-fields">
            <label>Срок выполнения<input type="date" required name="date" min="0001-01-01" max="9999-12-31" defaultValue={editor.date} /></label>
            <label>Приоритет
              <select name="priority" defaultValue={editor.item?.priority ?? 'normal'}>
                {Object.entries(priorities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </div>
          <label className="check-field"><input type="checkbox" name="done" defaultChecked={editor.item?.done} />Выполнено</label>
        </>}
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="actions">
          {item && <button type="button" aria-label={lesson ? 'Удалить урок' : 'Удалить задание'}
            className="icon-btn delete" onClick={() => setDeleting(true)}><Trash2 size={20} /></button>}
          <button className="btn secondary" type="button" onClick={close}>Отмена</button>
          <button className="btn primary" type="submit">{item ? 'Сохранить' : 'Добавить'}</button>
        </div>
      </form>
    </Dialog>
    {deleting && <Confirm title={lesson ? 'Удалить урок?' : 'Удалить задание?'}
      text={lesson ? 'Урок исчезнет только из выбранного дня. Другие созданные недели сохранятся.' : 'Восстановить задание после удаления не получится.'}
      onConfirm={remove} close={() => setDeleting(false)} />}
  </>
}
