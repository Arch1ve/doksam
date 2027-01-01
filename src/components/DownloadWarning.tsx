import { useEffect, useRef, useState } from 'react'

const warningTargets: Record<string, string> = {
  'имя исполнителя': 'seller',
  'имя получателя': 'seller',
  'имя заказчика': 'client',
  'имя плательщика': 'payer',
  'сумма счёта': 'items',
  'сумма акта': 'items',
  'телефон для оплаты': 'phone',
  'предмет договора': 'subject',
  'стоимость': 'price',
  'сумма': 'amount',
}

function missingFields(key: string): HTMLElement[] {
  const form = document.querySelector('.mvp-generator .form-stack')
  if (!form || !key) return []
  const targets = key.split('|').map((warning) => warningTargets[warning])
  return Array.from(form.querySelectorAll<HTMLElement>('[data-check]')).filter((field) =>
    targets.includes(field.dataset.check || ''),
  )
}

function clearMissing(field: HTMLElement) {
  field.classList.remove('field-missing')
  field.querySelector('input, textarea')?.removeAttribute('aria-invalid')
}

export function useDownloadConfirm(warnings: string[], onBlocked?: () => void) {
  const [asked, setAsked] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const key = warnings.join('|')
  const latestKey = useRef(key)
  latestKey.current = key

  useEffect(() => {
    if (!key) setAsked(false)
  }, [key])

  const show = asked && warnings.length > 0

  useEffect(() => {
    if (!show) return
    const update = () => {
      const fields = missingFields(key)
      document.querySelectorAll<HTMLElement>('.mvp-generator .field-missing').forEach((field) => {
        if (!fields.includes(field)) clearMissing(field)
      })
      fields.forEach((field) => {
        if (!field.classList.contains('field-missing')) field.classList.add('field-missing')
        const input = field.querySelector('input, textarea')
        if (input && input.getAttribute('aria-invalid') !== 'true') input.setAttribute('aria-invalid', 'true')
      })
    }
    update()
    const observer = new MutationObserver(update)
    const root = document.querySelector('.mvp-generator')
    if (root) {
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-check'],
      })
    }
    return () => {
      observer.disconnect()
      document.querySelectorAll<HTMLElement>('.mvp-generator .field-missing').forEach(clearMissing)
    }
  }, [show, key])

  useEffect(() => {
    if (!show) return
    const floating = document.querySelector<HTMLElement>('.download-warning-mobile')
    const summary = document.querySelector<HTMLElement>('.summary-card .download-warning')
    if (!floating || !summary) return
    const update = () => {
      const rect = summary.getBoundingClientRect()
      const top = document.querySelector('.site-header-wrap')?.getBoundingClientRect().bottom || 0
      const desktop = window.matchMedia('(min-width: 1025px)').matches
      floating.classList.toggle(
        'download-warning-floating',
        desktop && (rect.top < top - 1 || rect.bottom > window.innerHeight),
      )
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      floating.classList.remove('download-warning-floating')
    }
  }, [show])

  useEffect(() => {
    if (!attempt) return
    let frame = 0
    let nextFrame = 0
    frame = requestAnimationFrame(() => {
      const current = latestKey.current
      const targets = current ? current.split('|').map((warning) => warningTargets[warning]) : []
      const form = document.querySelector('.mvp-generator .form-stack')
      form?.querySelectorAll<HTMLElement>('[data-hidden-check]').forEach((saved) => {
        if (targets.includes(saved.dataset.hiddenCheck || '')) {
          saved.closest('.mvp-step')?.querySelector<HTMLButtonElement>('.mvp-step-action button')?.click()
        }
      })
      nextFrame = requestAnimationFrame(() => {
        const fields = missingFields(latestKey.current)
        fields.forEach((field) => {
          let parent = field.parentElement
          while (parent) {
            if (parent instanceof HTMLDetailsElement && !parent.open) parent.open = true
            parent = parent.parentElement
          }
        })
        const first = fields[0]
        if (!first) return
        const header = document.querySelector('.site-header-wrap')
        const topGap = (header?.getBoundingClientRect().height || 0) + 20
        const mobileWarning = document.querySelector('.download-warning-mobile')
        const warningRect = mobileWarning?.getBoundingClientRect()
        const cookieRect = document.querySelector('.cookie-banner')?.getBoundingClientRect()
        let bottom = window.innerHeight - 16
        if (warningRect?.height) bottom = Math.min(bottom, warningRect.top - 12)
        if (cookieRect?.height) bottom = Math.min(bottom, cookieRect.top - 12)
        const rect = first.getBoundingClientRect()
        if (rect.top < topGap || rect.bottom > bottom) {
          window.scrollTo(0, Math.max(0, window.scrollY + rect.top - topGap))
        }
        const touch = window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(max-width: 1024px)').matches
        if (!touch) {
          const input = first.querySelector<HTMLElement>('input, textarea') || first
          input.focus({ preventScroll: true })
        }
      })
    })
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(nextFrame)
    }
  }, [attempt])

  const guard = (download: () => void | Promise<void>) => {
    if (warnings.length > 0 && !asked) {
      try {
        onBlocked?.()
      } catch {
        // аналитика не должна мешать скачиванию
      }
      setAsked(true)
      setAttempt((value) => value + 1)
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
