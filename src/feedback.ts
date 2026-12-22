import { useEffect } from 'react'

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const touch = window.matchMedia('(any-pointer: coarse)')
export const hasHaptics = typeof navigator.vibrate === 'function' && touch.matches

const pulses = { tap: 7, select: 11, complete: [10, 46, 14], error: [16, 48, 16] }
type Feedback = keyof typeof pulses

function pulse(enabled: boolean, type: Feedback) {
  if (!enabled || !hasHaptics) return
  // Some browsers expose the API but deny it in embedded pages.
  try { navigator.vibrate(pulses[type]) } catch { /* Keep visual feedback. */ }
}

function controlFor(event: Event) {
  if (!(event.target instanceof Element)) return null
  const control = event.target.closest<HTMLElement>('button, label[for], .check-field')
  if (control?.matches(':disabled, [aria-disabled=true]')) return null
  return control
}

function bounce(control: HTMLElement) {
  if (motion.matches || !control.animate) return
  const large = control.clientWidth > 230
  const round = control.matches('.icon-btn,.pin-digit,.pin-backspace,.task-tick')
  control.animate([
    { scale: large ? '.99' : round ? '.89' : '.955' },
    { scale: large ? '1.004' : round ? '1.06' : '1.018', offset: .53 },
    { scale: '1' },
  ], { duration: 260, easing: 'cubic-bezier(.18,.75,.32,1)' })
}

// Bind once per preference change. This also covers buttons in native dialogs.
export function useFeedback(enabled: boolean) {
  useEffect(() => {
    function down(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || motion.matches) return
      const target = controlFor(event)
      if (!target) return
      const box = target.getBoundingClientRect()
      target.style.setProperty('--press-x', event.clientX - box.left + 'px')
      target.style.setProperty('--press-y', event.clientY - box.top + 'px')
    }
    function click(event: MouseEvent) {
      const target = controlFor(event)
      if (!target || event.target instanceof HTMLInputElement) return
      bounce(target)
      if ('pointerType' in event && event.pointerType === 'mouse') return
      if (target.matches('.task-tick[aria-checked=false]')) pulse(enabled, 'complete')
      else if (target.matches('nav button, [aria-pressed], [role=switch], .primary, .destructive')) pulse(enabled, 'select')
      else pulse(enabled, 'tap')
    }
    function change(event: Event) {
      if (event.target instanceof HTMLSelectElement ||
          (event.target instanceof HTMLInputElement && ['date','time','checkbox','file'].includes(event.target.type))) {
        pulse(enabled, 'select')
      }
    }
    function invalid(event: Event) {
      if (event.target instanceof HTMLElement) {
        pulse(enabled, 'error')
        bounce(event.target)
      }
    }

    document.addEventListener('pointerdown', down, true)
    document.addEventListener('click', click, true)
    document.addEventListener('change', change, true)
    document.addEventListener('invalid', invalid, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('change', change, true)
      document.removeEventListener('invalid', invalid, true)
    }
  }, [enabled])
}
