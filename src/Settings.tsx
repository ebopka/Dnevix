import { useState, type ChangeEvent } from 'react'
import { CalendarRange, ChevronRight, Download, KeyRound, LockKeyhole, Moon, PlayCircle, Trash2, Upload, UserRound, Vibrate } from 'lucide-react'
import type { MotionPreferences, Profile, Theme, Update } from './diary'
import { hasHaptics } from './feedback'
import { PinFlow } from './Auth'
import { Confirm, Dialog } from './ui'

interface Props {
  profile: Profile
  update: Update
  theme: Theme
  motion: MotionPreferences
  toggle: () => void
  lock: () => void
  reset: () => void
}

export function Settings({ profile, update, theme, toggle, lock, reset, motion }: Props) {
  const [modal, setModal] = useState<'name' | 'pin' | 'clear'>()
  const [name, setName] = useState(profile.name)
  const close = () => setModal(undefined)
  function exportDiary() {
    const blob = new Blob([JSON.stringify({ version: 1, profile }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'dnevix-backup.json'
    link.click()
    URL.revokeObjectURL(url)
  }
  async function importDiary(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const value = JSON.parse(await file.text())
      if (value?.version !== 1 || !value.profile?.pin?.digest || !value.profile?.schedule || !Array.isArray(value.profile.tasks)) throw new Error()
      update(value.profile, 'Дневник импортирован')
    } catch {
      window.alert('Файл Dnevix не распознан')
    } finally {
      event.target.value = ''
    }
  }
  return <>
    <section className="panel glass settings">
      <h2>Профиль</h2>
      <button className="setting" onClick={() => { setName(profile.name); setModal('name') }}>
        <UserRound size={21} />Имя<span className="setting-name">{profile.name}</span><ChevronRight size={18} />
      </button>
      <button className="setting" onClick={() => setModal('pin')}>
        <KeyRound size={21} />Изменить PIN-код<ChevronRight size={18} />
      </button>
      <button className="setting" onClick={lock}>
        <LockKeyhole size={21} />Заблокировать дневник<ChevronRight size={18} />
      </button>
    </section>
    <section className="panel glass settings">
      <h2>Интерфейс</h2>
      <button className="setting" role="switch" aria-checked={theme === 'dark'} onClick={toggle}>
        <Moon size={21} />Тёмная тема<span className="switch" />
      </button>
      <button className="setting" role="switch" aria-checked={motion.intro} onClick={() => motion.toggleMotion('intro')}>
        <PlayCircle size={21} />Заставка при запуске<span className="switch" />
      </button>
      {hasHaptics && <button className="setting" role="switch" aria-checked={motion.haptics} onClick={() => motion.toggleMotion('haptics')}>
        <Vibrate size={21} />Виброотклик<span className="switch" />
      </button>}
      <label className="setting week-setting">
        <CalendarRange size={21} />Первый день недели
        <select aria-label="Первый день недели" className="setting-select" value={profile.firstDay}
          onChange={e => update({ firstDay: e.target.value === '1' ? 1 : 0 }, 'Начало недели изменено')}>
          <option value="1">Понедельник</option><option value="0">Воскресенье</option>
        </select>
      </label>
    </section>
    <section className="panel glass settings">
      <h2>Данные</h2>
      <p>Дневник хранится в этом браузере. При очистке данных сайта записи будут удалены.</p>
      <button className="setting" onClick={exportDiary}><Download size={21} />Скачать резервную копию<ChevronRight size={18} /></button>
      <label className="setting" htmlFor="dnevix-import"><Upload size={21} />Загрузить резервную копию<ChevronRight size={18} /></label>
      <input id="dnevix-import" type="file" accept="application/json,.json" hidden onChange={importDiary} />
      <button className="setting danger" onClick={() => setModal('clear')}><Trash2 size={21} />Удалить все данные</button>
    </section>
    {modal === 'name' && <Dialog title="Изменить имя" close={close}>
      <form className="edit-form" onSubmit={e => {
        e.preventDefault()
        if (name.trim() && update({ name: name.trim() }, 'Имя изменено')) close()
      }}>
        <label>Имя<input data-focus required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></label>
        <div className="actions">
          <button className="btn secondary" type="button" onClick={close}>Отмена</button>
          <button className="btn primary" disabled={!name.trim()}>Сохранить</button>
        </div>
      </form>
    </Dialog>}
    {modal === 'pin' && <Dialog title="Изменить PIN-код" close={close}>
      <PinFlow existing={profile.pin} back={close}
        save={pin => { if (update({ pin }, 'PIN-код изменён')) close() }} />
    </Dialog>}
    {modal === 'clear' && <Confirm title="Удалить все данные?"
      text="Профиль, PIN-код, расписание, задания и настройки исчезнут из этого браузера. Вернуть их будет невозможно."
      action="Удалить всё" onConfirm={reset} close={close} />}
  </>
}
