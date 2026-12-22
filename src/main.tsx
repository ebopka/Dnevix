import { StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import '@fontsource-variable/onest'
import './base.css'
import { fresh, localDiary, type Repository, type Snapshot } from './diary'
import { Auth } from './Auth'
import { Dashboard } from './Dashboard'
import { Launch } from './Launch'
import { useFeedback } from './feedback'
import './motion.css'

function App({ repo }: { repo: Repository }) {
  const [data, setData] = useState<Snapshot | null>(() => {
    try { return repo.read() } catch { return null }
  })
  const [open, setOpen] = useState(false)
  const [launching, setLaunching] = useState(() => data?.intro !== false &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useFeedback(data?.haptics !== false)
  const [toast, setToast] = useState<{ message: string; error: boolean; id: number }>()
  const timer = useRef<number>(undefined)

  function notify(message: string, error = false) {
    setToast({ message, error, id: performance.now() })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(undefined), error ? 5500 : 1900)
  }

  useLayoutEffect(() => {
    const theme = data?.theme ?? 'light'
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',
      theme === 'light' ? '#e4ecff' : '#171b3c')
  }, [data?.theme])

  useEffect(() => repo.subscribe(() => {
    try {
      const next = repo.read()
      if (next.profile?.pin.digest !== data?.profile?.pin.digest) setOpen(false)
      setData(next)
      notify('Данные обновлены в другой вкладке')
    } catch { setData(null) }
  }), [repo, data?.profile?.pin.digest])

  function commit(next: Snapshot, message?: string) {
    try {
      repo.write(next)
      setData(next)
      if (message) notify(message)
      return true
    } catch {
      notify('Не удалось сохранить. Проверьте доступ и свободное место в браузере.', true)
      return false
    }
  }

  function reset() {
    try {
      repo.clear()
      setOpen(false)
      setData(fresh())
      notify('Локальные данные удалены')
    } catch { notify('Не удалось удалить данные', true) }
  }

  if (!data) return <main className="load-error glass">
    <h1>Дневник недоступен</h1>
    <p>Не удалось прочитать данные. Проверьте разрешение на хранение данных в браузере.</p>
    <button className="btn primary" onClick={() => location.reload()}>Повторить</button>
  </main>

  const toggle = () => commit({ ...data, theme: data.theme === 'dark' ? 'light' : 'dark' })
  const profile = data.profile
  return <>
    {open && profile
      ? <Dashboard profile={profile} theme={data.theme} toggle={toggle}
          motion={{
            haptics: data.haptics !== false,
            intro: data.intro !== false,
            toggleMotion: key => commit({ ...data, [key]: data[key] === false }),
          }}
          update={(patch, message) => commit({ ...data, profile: { ...profile, ...patch } }, message)}
          lock={() => setOpen(false)} reset={reset} />
      : <Auth key={profile?.pin.digest ?? 'new'} data={data} toggle={toggle} unlock={() => setOpen(true)}
          launch={launching ? <Launch finish={setLaunching} /> : null}
          register={p => { if (commit({ ...data, profile: p }, 'Дневник создан')) setOpen(true) }} />}
    {toast && <div key={toast.id} className={`toast glass ${toast.error ? 'error' : ''}`} role={toast.error ? 'alert' : 'status'}>
      {toast.error ? <CircleAlert size={20} /> : <CheckCircle2 size={20} />}{toast.message}
    </div>}
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App repo={localDiary} /></StrictMode>)
