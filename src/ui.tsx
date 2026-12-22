import { useEffect, useRef, type ReactNode } from 'react'
import { Moon, Sun, X } from 'lucide-react'
import type { Theme } from './diary'
import logo from './assets/dnevix.svg'

export function Brand() {
  return <div className="brand"><img src={logo} alt="" />Dnevix</div>
}

export function ThemeButton({ theme, toggle }: { theme: Theme; toggle: () => void }) {
  const label = theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'
  return <button className="icon-btn glass theme-btn" onClick={toggle} aria-label={label} title={label}>
    {theme === 'light' ? <Moon /> : <Sun />}
  </button>
}

export function Dialog({ title, close, children }: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialog-body">
      <header className="dialog-header">
        <h2>{title}</h2>
        <button className="icon-btn close" aria-label="Закрыть" onClick={close}><X size={20} /></button>
      </header>
      {children}
    </div>
  </dialog>
}

export function Confirm({ title, text, action = 'Удалить', onConfirm, close }: {
  title: string
  text: string
  action?: string
  onConfirm: () => void
  close: () => void
}) {
  return <Dialog title={title} close={close}>
    <p className="confirm-text">{text}</p>
    <div className="actions">
      <button className="btn secondary" data-focus onClick={close}>Отмена</button>
      <button className="btn destructive" onClick={onConfirm}>{action}</button>
    </div>
  </Dialog>
}
