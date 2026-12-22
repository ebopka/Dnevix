import { useId, useRef, useState } from 'react'
import { Delete } from 'lucide-react'
import './pin.css'

interface PinEntryProps {
  onComplete: (pin: string) => void
  busy: boolean
  error?: string
  label: string
}

export function PinEntry({ onComplete, busy, error, label }: PinEntryProps) {
  const [digits, setDigits] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const message = !busy && digits.length === 0 ? error : undefined

  function enter(next: string) {
    if (busy || !/^\d{0,4}$/.test(next)) return
    if (next.length === 4) {
      setDigits('')
      onComplete(next)
    } else {
      setDigits(next)
    }
  }

  return (
    <div
      className="pin-entry"
      aria-busy={busy}
      onPaste={event => {
        event.preventDefault()
        const pasted = event.clipboardData.getData('text').trim()
        if (/^\d{1,4}$/.test(pasted)) enter(pasted.length === 4 ? pasted : digits + pasted)
      }}
      onKeyDown={event => {
        if (event.target === input.current || event.altKey || event.metaKey || event.ctrlKey) return
        if (event.key === 'Backspace' || /^\d$/.test(event.key)) {
          event.preventDefault()
          enter(event.key === 'Backspace' ? digits.slice(0, -1) : digits + event.key)
        }
      }}
    >
      <div className="pin-indicator" data-error={!!message}>
        <input
          ref={input}
          type="password"
          autoComplete="off"
          inputMode="none"
          maxLength={4}
          autoFocus
          data-focus
          aria-label={label}
          aria-describedby={errorId}
          aria-invalid={!!message}
          value={digits}
          readOnly={busy}
          onChange={event => enter(event.currentTarget.value)}
        />
        {[0, 1, 2, 3].map(index => (
          <span key={index} aria-hidden="true" data-filled={busy || index < digits.length} />
        ))}
      </div>
      <div id={errorId} role="alert" className="pin-message">{message}</div>
      <span className="pin-progress" role="status">
        {busy ? 'Проверяем PIN-код' : `Введено цифр — ${digits.length} из 4`}
      </span>
      <div className="pin-keys" role="group" aria-label="Цифровая клавиатура">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(number => (
          <button
            type="button"
            key={number}
            className="pin-digit"
            aria-disabled={busy}
            onClick={() => enter(digits + number)}
          >
            {number}
          </button>
        ))}
        <button
          type="button"
          className="pin-backspace"
          aria-label="Стереть последнюю цифру"
          aria-disabled={busy || !digits.length}
          onClick={() => enter(digits.slice(0, -1))}
        >
          <Delete aria-hidden="true" size={25} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  )
}
