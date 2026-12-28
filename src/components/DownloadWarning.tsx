import { useEffect, useState } from 'react'

export function useDownloadConfirm(warnings: string[], onBlocked?: () => void) {
  const [asked, setAsked] = useState(false)
  const key = warnings.join('|')

  useEffect(() => {
    if (!key) setAsked(false)
  }, [key])

  const show = asked && warnings.length > 0

  const guard = (download: () => void | Promise<void>) => {
    if (warnings.length > 0 && !asked) {
      try {
        onBlocked?.()
      } catch {
        // аналитика не должна мешать скачиванию
      }
      setAsked(true)
      return
    }
    void download()
  }

  const confirmAnyway = (download: () => void | Promise<void>) => {
    setAsked(false)
    void download()
  }

  return { show, guard, confirmAnyway }
}

export function DownloadWarning({
  warnings,
  busy,
  onConfirm,
  placement,
}: {
  warnings: string[]
  busy: boolean
  onConfirm: () => void
  placement: 'summary' | 'mobile'
}) {
  if (!warnings.length) return null
  return (
    <div className={`download-warning download-warning-${placement}`} role="status">
      <p>
        <strong>Не заполнены:</strong> {warnings.join(', ')}.
      </p>
      <button type="button" className="btn-secondary" onClick={onConfirm} disabled={busy}>
        {busy ? 'Собираю PDF...' : 'Всё равно скачать PDF'}
      </button>
    </div>
  )
}
