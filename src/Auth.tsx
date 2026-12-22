import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, LockKeyhole, UserRound } from 'lucide-react'
import { PinEntry } from './PinEntry'
import { checkPin, makePin, type PinRecord } from './pin'
import { emptySchedule } from './calendar'
import type { Profile, Snapshot } from './diary'
import { Brand, ThemeButton } from './ui'
import './auth.css'
import diaryArt from './assets/diary.webp'

type Step = 'login' | 'current' | 'create' | 'confirm'
const titles = {
  login: 'Введите PIN-код', current: 'Текущий PIN-код',
  create: 'Создайте PIN-код', confirm: 'Повторите PIN-код',
}

function Steps({ step }: { step: number }) {
  return <div className="steps" role="img" aria-label={`Шаг ${step} из 3`}>
    {[1, 2, 3].map(n => <span key={n} className={step === n ? 'active' : ''} />)}
  </div>
}

export function PinFlow({ existing, onLogin, save, back }: {
  existing?: PinRecord
  onLogin?: () => void
  save: (pin: PinRecord) => void
  back: () => void
}) {
  const [step, setStep] = useState<Step>(onLogin ? 'login' : existing ? 'current' : 'create')
  const [firstPin, setFirstPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  function move(next: Step) {
    setError('')
    setStep(next)
  }
  async function submit(pin: string) {
    setBusy(true)
    try {
      if (step === 'login' || step === 'current') {
        if (existing && await checkPin(pin, existing)) {
          if (!active.current) return
          if (onLogin) onLogin()
          else move('create')
        } else setError('Неверный PIN-код. Попробуйте снова')
      } else if (step === 'create') {
        setFirstPin(pin)
        move('confirm')
      } else if (firstPin !== pin) {
        setError('PIN-коды не совпадают. Повторите ввод')
      } else {
        const record = await makePin(pin)
        if (active.current) save(record)
      }
    } catch {
      setError('Не удалось проверить PIN. Нужен HTTPS или localhost')
    } finally {
      setBusy(false)
    }
  }
  const title = existing && step === 'create' ? 'Новый PIN-код' : titles[step]
  return <div className="pin-flow">
    {!existing && <button className="icon-btn back" aria-label="Назад" disabled={busy}
      onClick={() => step === 'confirm' ? move('create') : back()}><ArrowLeft size={21} /></button>}
    <h2 key={title}>{title}</h2>
    <PinEntry key={step} label={title} onComplete={submit} busy={busy} error={error} />
    {!existing && <Steps step={step === 'create' ? 2 : 3} />}
    {existing && step === 'confirm' && <button disabled={busy} className="text-btn"
      onClick={() => move('create')}>Ввести другой PIN-код</button>}
  </div>
}

export function Auth({ data, toggle, unlock, register, launch }: {
  launch: ReactNode
  data: Snapshot
  toggle: () => void
  unlock: () => void
  register: (profile: Profile) => void
}) {
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const welcome = !data.profile && !creating

  return <div className="auth">
    <header className="auth-header">
      {launch ?? <Brand />}
      <div className="auth-switch" hidden={!!launch}><ThemeButton theme={data.theme} toggle={toggle} /></div>
    </header>
    {!launch && <main className="auth-main">
      {welcome ? <section key="name" className="auth-card glass welcome">
        <img className="diary-art" src={diaryArt} width="512" height="512" alt="" />
        <h1>Добро пожаловать!</h1>
        <p>Как к вам обращаться?</p>
        <form onSubmit={e => {
          e.preventDefault()
          if (!name.trim()) {
            setInvalid(true)
            e.currentTarget.querySelector('input')?.focus()
          } else setCreating(true)
        }}>
          <label className="name-field">
            <UserRound size={21} />
            <input type="text" placeholder="Ваше имя" aria-label="Ваше имя"
              maxLength={40} value={name} autoComplete="given-name" autoCapitalize="words"
              aria-invalid={invalid} onChange={e => { setName(e.target.value); setInvalid(false) }} />
          </label>
          {invalid && <span role="alert" className="name-error">Введите ваше имя</span>}
          <button className="btn primary">Продолжить <ArrowRight size={20} /></button>
        </form>
        <Steps step={1} />
      </section> : <section key="pin" className="auth-card glass pin-card">
        <PinFlow existing={data.profile?.pin} onLogin={data.profile ? unlock : undefined}
          back={() => setCreating(false)}
          save={pin => register({ name: name.trim(), pin, firstDay: 1, schedule: emptySchedule(), tasks: [] })} />
      </section>}
      <p className="local-note"><LockKeyhole size={15} />Данные хранятся только на этом устройстве</p>
    </main>}
  </div>
}
