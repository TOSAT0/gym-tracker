import { useEffect, useState } from 'react'
import { ClockIcon } from './icons'

/** Minutes since the workout started. */
export function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = setInterval(update, 5000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return (
    <span className="elapsed">
      <ClockIcon />
      {Math.max(0, Math.floor((now - since) / 60000))} min
    </span>
  )
}
