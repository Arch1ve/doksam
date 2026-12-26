import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

declare global {
  interface Window {
    goatcounter?: {
      count?: (vars?: { path?: string; title?: string; referrer?: string; event?: boolean }) => void
    }
  }
}

function sendPageview(path: string) {
  if (window.goatcounter?.count) {
    window.goatcounter.count({ path })
    return
  }
  // Скрипт GoatCounter грузится асинхронно: если переход случился раньше,
  // отправим просмотр, когда скрипт загрузится.
  const script = document.querySelector<HTMLScriptElement>('script[data-goatcounter]')
  script?.addEventListener(
    'load',
    () => {
      window.goatcounter?.count?.({ path })
    },
    { once: true },
  )
}

/**
 * GoatCounter сам считает первый просмотр при загрузке страницы.
 * Этот хук досчитывает только клиентские переходы между страницами SPA.
 */
export function GoatCounterRouteTracker() {
  const location = useLocation()
  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    const path = location.pathname + location.search
    if (lastPath.current === null || lastPath.current === path) {
      // Первый запуск (в том числе повторный в StrictMode) уже учтён скриптом.
      lastPath.current = path
      return
    }
    lastPath.current = path
    sendPageview(path)
  }, [location.pathname, location.search])

  return null
}
