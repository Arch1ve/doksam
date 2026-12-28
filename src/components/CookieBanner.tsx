import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { track } from '../analytics'
import { rememberCookieOk, shouldShowCookieBanner } from '../lib/cookieConsent'

/**
 * Небольшая плашка о cookies внизу экрана.
 * Рендерится только в браузере после монтирования, поэтому не попадает
 * в пререндер и не вызывает расхождений при гидратации.
 */
export function CookieBanner() {
  const [visible, setVisible] = useState(false)
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    if (shouldShowCookieBanner()) setVisible(true)
  }, [])

  // Пока плашка видна, страница получает нижний отступ её высоты,
  // чтобы плашка не закрывала содержимое в конце страницы.
  useEffect(() => {
    const root = document.documentElement
    if (!visible || !node) {
      root.classList.remove('has-cookie-banner')
      root.style.removeProperty('--cookie-banner-h')
      return
    }
    const update = () => {
      const h = Math.ceil(node.getBoundingClientRect().height)
      root.style.setProperty('--cookie-banner-h', `${h}px`)
    }
    update()
    root.classList.add('has-cookie-banner')
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
    observer?.observe(node)
    window.addEventListener('resize', update)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', update)
      root.classList.remove('has-cookie-banner')
      root.style.removeProperty('--cookie-banner-h')
    }
  }, [visible, node, pathname])

  if (!visible) return null

  const accept = () => {
    rememberCookieOk()
    setVisible(false)
    track('cookie-ok')
  }

  return (
    <div
      ref={setNode}
      className="cookie-banner no-print"
      role="region"
      aria-label="Уведомление о cookies"
    >
      <p className="cookie-banner-text">
        Мы используем cookies и Яндекс Метрику, чтобы понимать, как улучшить сайт. Данные из форм не собираются.
        Подробнее — в <Link to="/privacy/">политике конфиденциальности</Link>.
      </p>
      <button type="button" className="cookie-banner-btn" onClick={accept}>
        Понятно
      </button>
    </div>
  )
}
