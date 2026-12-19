import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { ToastContext } from './contexts'

export default function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const timers = useRef(new Map())
  const sequence = useRef(0)

  const dismiss = useCallback((id) => {
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setItems((previous) => previous.filter((item) => item.id !== id))
  }, [])

  const notify = useCallback((message, tone = 'success') => {
    const id = ++sequence.current
    setItems((previous) => [...previous, { id, message, tone }])
    timers.current.set(id, window.setTimeout(() => dismiss(id), 6500))
  }, [dismiss])

  useEffect(() => {
    const pendingTimers = timers.current
    return () => pendingTimers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts" aria-label="Notifications">
        {items.map(({ id, message, tone }) => {
          const Icon = tone === 'success' ? CheckCircle2 : CircleAlert
          return (
            <div className={'toast ' + tone} key={id}>
              <Icon size={19} aria-hidden="true" />
              <span role={tone === 'success' ? 'status' : 'alert'}>{message}</span>
              <button className="icon-button" aria-label="Dismiss notification" onClick={() => dismiss(id)}><X size={16} /></button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
